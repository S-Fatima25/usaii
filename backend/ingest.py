"""Program ingestion pipeline.

Sources: Reddit .json API, RSS feeds, Brave Search API (optional).
LLM: Gemini 2.5 Flash Lite for classification, extraction, deduplication.
"""

import json
import os
import re
import html as html_mod
import xml.etree.ElementTree as ET
from datetime import datetime

import httpx
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from google import genai
from google.genai import types

from db import insert_program, find_duplicate, get_all_programs
from models import IngestResponse, IngestResult, ProgramRecord

load_dotenv()

# ── Source config ────────────────────────────────────────────

REDDIT_SUBREDDITS = ["humanitarian", "foodaid", "worldnews", "Kenya", "Uganda", "Tanzania", "Ethiopia", "Somalia"]

RSS_FEEDS = [
    "https://www.wfp.org/news/feed",
    "https://www.unicef.org/kenya/press-releases/feed",
    "https://reliefweb.int/updates/rss.xml?search=food+relief+east+africa",
    "https://www.fao.org/africa/news/rss.xml",
]


def _str(val, default=""):
    """Coerce LLM-returned null/None to empty string for DB insert."""
    return str(val) if val else default


def _client():
    return genai.Client(api_key=os.getenv("GEMINI_API_KEY", ""))


async def _llm_retry(model: str, contents: str, config: types.GenerateContentConfig, max_retries: int = 3) -> str:
    """Call Gemini with exponential backoff on 503/overload errors."""
    import asyncio as _aio
    client = _client()
    for attempt in range(max_retries):
        try:
            resp = client.models.generate_content(
                model=model, contents=contents, config=config,
            )
            return resp.text
        except Exception as e:
            msg = str(e)
            if "503" in msg or "UNAVAILABLE" in msg or "overload" in msg.lower():
                wait = 2 ** attempt
                print(f"  LLM overload, retrying in {wait}s (attempt {attempt + 1}/{max_retries})")
                await _aio.sleep(wait)
                continue
            raise
    raise Exception(f"LLM unavailable after {max_retries} retries")


# ── LLM prompts ──────────────────────────────────────────────

CLASSIFY_EXTRACT_PROMPT = """Analyze this text from a website or social media post.

If it describes a SPECIFIC food relief program or food distribution initiative, extract structured information. If it's just general news, opinion, fundraising, job postings, or political statements about food, return is_program: false.

A food relief PROGRAM has: a specific name or identifiable initiative, an organization that runs it, who can benefit, and how to access it.

Return JSON:
{
  "is_program": true/false,
  "reason": "one short sentence",
  "name": "Program name (null if not a program)",
  "organization": "Organization name (null if not a program)",
  "description": "Brief 2-3 sentence description (null if not a program)",
  "location": "Where it operates — country, region, district (null if not a program)",
  "eligibility": "Who is eligible (null if not a program)",
  "how_to_access": "How to register or access (null if not a program)",
  "contact": "Phone, email, website (null if not a program)",
  "expiration": "End date or 'ongoing' (null if not a program)"
}"""


DEDUPE_PROMPT = """Compare these two food relief programs. Are they describing the SAME program?

Consider:
- Same program name (or very similar names)
- Same organization
- Same location/area served
- Same description of what is provided

Return JSON: {"is_duplicate": true/false, "confidence": 0-100, "reason": "one short sentence"}"""


# ── Search & fetch ──────────────────────────────────────────

async def fetch_url(url: str, timeout: int = 15) -> str:
    """Fetch a URL and return its text content."""
    try:
        async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
            headers = {
                "User-Agent": "ReliefRadar/1.0 (food relief program aggregator; not scraping; indexing public aid info)"
            }
            resp = await client.get(url, headers=headers)
            resp.raise_for_status()
            # Extract text from HTML
            soup = BeautifulSoup(resp.text, "html.parser")
            for tag in soup(["script", "style", "nav", "footer", "header"]):
                tag.decompose()
            text = soup.get_text(separator="\n", strip=True)
            # Trim to ~4000 chars (enough for LLM, stays under token limit)
            return text[:4000]
    except Exception as e:
        print(f"  fetch error {url}: {e}")
        return ""


async def search_reddit() -> list[str]:
    """Search Reddit via free .json API for food relief posts. Returns text snippets.
    
    ponytail: Reddit JSON API rate-limits server-side requests aggressively.
    When it fails (which is often), we silently continue — RSS + Brave cover us.
    """
    results = []
    keyword = "food relief OR food distribution OR food aid OR msaada wa chakula"
    agent = "python:reliefradar:v0.1 (by /u/reliefradar_bot)"
    async with httpx.AsyncClient(timeout=15) as client:
        for sub in REDDIT_SUBREDDITS[:2]:  # ponytail: only 2 subs to reduce rate-limit hits
            try:
                url = f"https://www.reddit.com/r/{sub}/search.json?q={keyword}&sort=new&limit=3&t=month&raw_json=1"
                resp = await client.get(url, headers={"User-Agent": agent})
                if resp.status_code != 200 or "application/json" not in resp.headers.get("content-type", ""):
                    continue
                try:
                    data = resp.json()
                except Exception:
                    continue
                for post in data.get("data", {}).get("children", []):
                    pdata = post["data"]
                    text = f"{pdata.get('title', '')}\n{pdata.get('selftext', '')}"
                    if len(text) > 100:
                        results.append(text[:3000])
            except Exception:
                pass  # ponytail: Reddit is unreliable from server IPs, RSS/Brave cover us
    return results


async def search_rss() -> list[str]:
    """Fetch RSS feeds and return text per entry."""
    results = []
    async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
        for feed_url in RSS_FEEDS[:2]:
            try:
                resp = await client.get(feed_url)
                # Strip undefined HTML entities + control chars before XML parse
                clean = re.sub(r"&[a-zA-Z]+;", lambda m: html_mod.unescape(m.group(0)), resp.text)
                clean = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", clean)  # strip invalid XML chars
                root = ET.fromstring(clean)
                for item in root.iter("item"):
                    title = item.findtext("title", "")
                    desc = item.findtext("description", "")
                    text = f"{title}\n{desc}"
                    clean = re.sub(r"<[^>]+>", "", text)[:3000]
                    if len(clean) > 100:
                        results.append(clean)
            except Exception as e:
                print(f"  RSS {feed_url} error: {e}")
    return results


async def search_brave(keywords: list[str]) -> list[str]:
    """Brave Search API — returns text snippets (not URLs)."""
    api_key = os.getenv("BRAVE_API_KEY", "")
    if not api_key:
        return []

    results = []
    query = " OR ".join(keywords) + " East Africa"
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            resp = await client.get(
                "https://api.search.brave.com/res/v1/web/search",
                params={"q": query, "count": 5},
                headers={
                    "Accept": "application/json",
                    "Accept-Encoding": "gzip",
                    "X-Subscription-Token": api_key,
                },
            )
            data = resp.json()
            for item in data.get("web", {}).get("results", []):
                snippet = item.get("description", "")
                title = item.get("title", "")
                text = f"{title}\n{snippet}"
                if len(text) > 100:
                    results.append(text[:3000])
        except Exception as e:
            print(f"  Brave search error: {e}")
    return results


# ── LLM pipeline steps ───────────────────────────────────────

async def classify_and_extract(text: str) -> dict:
    """Single LLM call: if program, extract fields. Returns dict with is_program + fields."""
    try:
        resp_text = await _llm_retry(
            model="gemini-2.5-flash-lite",
            contents=f"{CLASSIFY_EXTRACT_PROMPT}\n\nTEXT:\n{text[:4000]}",
            config=types.GenerateContentConfig(
                temperature=0.1,
                max_output_tokens=512,
                response_mime_type="application/json",
            ),
        )
        return json.loads(resp_text)
    except Exception as e:
        print(f"  classify+extract error: {e}")
        return {"is_program": False, "reason": str(e)}


async def check_duplicate(new_prog: dict, existing: list[dict]) -> int | None:
    """Check if new_prog duplicates any existing program.
    
    ponytail: fast path — exact name+org match via SQL string compare.
    Only calls LLM when names are close but not exact.
    Returns existing program id, or None.
    """
    name = (new_prog.get("name") or "").strip().lower()
    org = (new_prog.get("organization") or "").strip().lower()

    for ep in existing:
        ename = (ep["name"] or "").strip().lower()
        eorg = (ep["organization"] or "").strip().lower()
        # Exact match — no LLM needed
        if name == ename and org == eorg:
            return ep["id"]
        # Close match — ask LLM
        if (name and ename and (name in ename or ename in name)) or (org and eorg and (org in eorg or eorg in org)):
            try:
                text = (
                    f"Program A:\nName: {ep['name']}\nOrg: {ep['organization']}\n"
                    f"Desc: {ep['description']}\nLoc: {ep.get('location', '')}\n\n"
                    f"Program B:\nName: {new_prog.get('name')}\nOrg: {new_prog.get('organization')}\n"
                    f"Desc: {new_prog.get('description')}\nLoc: {new_prog.get('location', '')}"
                )
                resp_text = await _llm_retry(
                    model="gemini-2.5-flash-lite",
                    contents=f"{DEDUPE_PROMPT}\n\n{text}",
                    config=types.GenerateContentConfig(
                        temperature=0.0,
                        max_output_tokens=128,
                        response_mime_type="application/json",
                    ),
                )
                data = json.loads(resp_text)
                if data.get("is_duplicate") and data.get("confidence", 0) >= 70:
                    return ep["id"]
            except Exception as e:
                print(f"  dedupe error: {e}")

    return None


# ── Main pipeline ────────────────────────────────────────────

async def run_ingestion() -> IngestResult:
    """Run the full ingestion pipeline. Called by the cron scheduler."""
    result = IngestResult()

    # 1. Gather candidates from all sources
    import asyncio
    tasks = [
        search_reddit(),
        search_rss(),
        search_brave(["food relief", "food distribution", "food aid", "school feeding"]),
    ]
    gathered = await asyncio.gather(*tasks, return_exceptions=True)

    candidates: list[str] = []
    for g in gathered:
        if isinstance(g, list):
            candidates.extend(g)

    print(f"Ingestion: gathered {len(candidates)} candidates")
    result.candidates_found = len(candidates)

    # 2. Process each candidate
    existing = await get_all_programs()
    seen = set()

    for text in candidates:
        detail = IngestResponse()
        try:
            data = await classify_and_extract(text)
            if not data.get("is_program"):
                continue

            if not data.get("name"):
                detail.error = "extraction failed — no name"
                result.errors += 1
                result.details.append(detail)
                continue

            # 3. Deduplicate
            dup_id = await check_duplicate(data, existing)
            if dup_id:
                detail.duplicate_of = dup_id
                result.duplicates += 1
                result.details.append(detail)
                continue

            # 4. Insert
            row = {
                "name": _str(data.get("name")),
                "organization": _str(data.get("organization")),
                "description": _str(data.get("description")),
                "how_to_access": _str(data.get("how_to_access")),
                "contact": _str(data.get("contact")),
                "location": _str(data.get("location")),
                "eligibility": _str(data.get("eligibility")),
                "expiration": _str(data.get("expiration")),
                "source_url": "",
                "source_platform": "aggregated",
            }
            pid = await insert_program(row)
            row["id"] = pid
            detail.extracted = ProgramRecord(**row)
            result.new_programs += 1
            seen.add(f"{row['name']}|{row['organization']}")
            result.details.append(detail)

        except Exception as e:
            detail.error = str(e)[:200]
            result.errors += 1
            result.details.append(detail)

    print(f"Ingestion done: {result.new_programs} new, {result.duplicates} dupes, {result.errors} errors")
    return result


# ── Streaming pipeline (for live dashboard) ──────────────────

import asyncio as _asyncio


async def run_ingestion_stream():
    """Yields SSE events for each step of the pipeline."""

    def emit(event: str, data: dict) -> str:
        return f"event: {event}\ndata: {json.dumps(data, default=str)}\n\n"

    yield emit("status", {"msg": "Gathering candidates from sources..."})

    # 1. Gather
    tasks = [
        search_reddit(),
        search_rss(),
        search_brave(["food relief", "food distribution", "food aid", "school feeding"]),
    ]
    gathered = await _asyncio.gather(*tasks, return_exceptions=True)

    candidates: list[str] = []
    sources = 0
    for g in gathered:
        if isinstance(g, list):
            candidates.extend(g)
            sources += 1

    yield emit("status", {"msg": f"Found {len(candidates)} candidates from {sources} sources"})
    await _asyncio.sleep(0.3)  # small pause for visual effect

    # 2. Process each candidate
    existing = await get_all_programs()
    seen = set()
    stats = {"new": 0, "dupes": 0, "errors": 0, "skipped": 0}

    for i, text in enumerate(candidates):
        snippet = text[:120].replace("\n", " ") + "..."
        yield emit("candidate", {"idx": i + 1, "total": len(candidates), "snippet": snippet})

        try:
            data = await classify_and_extract(text)

            if not data.get("is_program"):
                stats["skipped"] += 1
                yield emit("skip", {"reason": data.get("reason", "not a program")})
                continue

            yield emit("classify", {"is_program": True, "name": data.get("name", ""), "organization": data.get("organization", ""), "location": data.get("location", "")})

            if not data.get("name"):
                stats["errors"] += 1
                yield emit("error", {"msg": "Extraction failed — no name found"})
                continue

            # Deduplicate
            dup_id = await check_duplicate(data, existing)
            if dup_id:
                stats["dupes"] += 1
                yield emit("duplicate", {"program_name": data["name"], "existing_id": dup_id})
                continue

            # Insert
            row = {
                "name": _str(data.get("name")),
                "organization": _str(data.get("organization")),
                "description": _str(data.get("description")),
                "how_to_access": _str(data.get("how_to_access")),
                "contact": _str(data.get("contact")),
                "location": _str(data.get("location")),
                "eligibility": _str(data.get("eligibility")),
                "expiration": _str(data.get("expiration")),
                "source_url": "",
                "source_platform": "aggregated",
            }
            pid = await insert_program(row)
            stats["new"] += 1
            seen.add(f"{row['name']}|{row['organization']}")
            yield emit("insert", {"id": pid, "name": row["name"], "organization": row["organization"]})

        except Exception as e:
            stats["errors"] += 1
            yield emit("error", {"msg": str(e)[:200]})

    yield emit("done", stats)


async def ingest_single(text: str, source_url: str = "", source_platform: str = "manual") -> IngestResponse:
    """Process a single manual program submission."""
    detail = IngestResponse()

    data = await classify_and_extract(text)
    if not data.get("is_program"):
        detail.error = f"not a program: {data.get('reason', '')}"
        return detail

    if not data.get("name"):
        detail.error = "extraction failed — no name"
        return detail

    # Deduplicate
    existing = await get_all_programs()
    dup_id = await check_duplicate(data, existing)
    if dup_id:
        detail.duplicate_of = dup_id
        return detail

    row = {
        "name": _str(data.get("name")),
        "organization": _str(data.get("organization")),
        "description": _str(data.get("description")),
        "how_to_access": _str(data.get("how_to_access")),
        "contact": _str(data.get("contact")),
        "location": _str(data.get("location")),
        "eligibility": _str(data.get("eligibility")),
        "expiration": _str(data.get("expiration")),
        "source_url": source_url,
        "source_platform": source_platform,
    }
    pid = await insert_program(row)
    row["id"] = pid
    detail.extracted = ProgramRecord(**row)
    return detail
