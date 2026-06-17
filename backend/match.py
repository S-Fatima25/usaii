"""LLM-based program matching using Gemini 2.0 Flash."""

import json
import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

from models import EligibleProgram, ProgramRecord

load_dotenv()


def _client():
    return genai.Client(api_key=os.getenv("GEMINI_API_KEY", ""))


MATCH_PROMPT = """You are a food relief program eligibility matcher serving East Africa.

Given a user's profile and a list of available programs, determine which programs the user is LIKELY eligible for.

For each program, assess:
1. Location — does the program operate in the user's stated area?
2. Situation — if user says "displaced", refugee programs score higher. If "farmer", food-for-assets and livelihood-adjacent food programs score higher.
3. Food need — lower meals-per-day and lower income = stronger match.
4. Special criteria — children under 5, pregnancy, household size matching program eligibility.
5. Documents — programs usually require an ID, refugee card, or birth certificate. If the user has no documents, programs with flexible registration score higher.
6. Registration — if the user is already registered with a specific org, already-included programs from that org may still be relevant (continue eligibility) but score slightly lower than new ones.

Return a JSON array of matching programs. Each object must have:
- "program_name": exact name of the program (must match the input exactly)
- "relevance_score": integer 0-100
- "reason": one SHORT sentence explaining why (mention the key matching criterion)

Sort by relevance_score descending. Only include programs with relevance_score >= 15.
Limit to top 5 programs. If none match well, return an empty array [].

Respond ONLY with the JSON array. No markdown, no explanation."""


async def match_programs(
    answers: dict[str, str],
    programs: list[dict],
) -> tuple[list[EligibleProgram], bool]:
    """Score and filter programs against user answers using Gemini.
    
    Returns (programs, fallback) — fallback=True when LLM failed and rule-based was used.
    """

    if not programs:
        return [], False

    # Build user profile text
    profile_lines = [
        f"- Location: {answers.get('location', 'Unknown')}",
        f"- Household size: {answers.get('household_size', 'Unknown')}",
        f"- Children under 5: {answers.get('children_under5', 'No')}",
        f"- Pregnant/breastfeeding: {answers.get('pregnant', 'No')}",
        f"- Situation: {answers.get('situation', 'Unknown')}",
        f"- Meals per day: {answers.get('meals_per_day', 'Unknown')}",
        f"- Monthly income: {answers.get('income', 'Unknown')}",
        f"- Already registered: {answers.get('registered', 'No')}",
        f"- Documents: {answers.get('documents', 'Unknown')}",
    ]
    extra = answers.get("extra_info", "").strip()
    if extra:
        profile_lines.append(f"- Extra info: {extra}")

    # Build program list text
    program_lines = []
    for p in programs:
        program_lines.append(
            f'"{p["name"]}" by {p["organization"]} — {p["description"]} '
            f"[Location: {p.get('location', '')}] "
            f"[Eligibility: {p.get('eligibility', '')}] "
            f"[Access: {p.get('how_to_access', '')}]"
        )

    user_text = "\n".join(profile_lines)
    prog_text = "\n".join(f"- {pl}" for pl in program_lines)

    prompt = f"{MATCH_PROMPT}\n\nUser profile:\n{user_text}\n\nAvailable programs:\n{prog_text}"

    try:
        client = _client()
        response = client.models.generate_content(
            model="gemini-3-flash-preview",
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.2,
                max_output_tokens=1024,
                response_mime_type="application/json",
            ),
        )

        result = json.loads(response.text)

        # Map back to full program objects
        name_map = {p["name"]: p for p in programs}
        matched = []
        for item in result:
            full = name_map.get(item.get("program_name", ""))
            if full:
                # ponytail: attach the LLM reason as a suffix on the description
                desc = full["description"]
                reason = item.get("reason", "")
                if reason:
                    desc = f"{desc} ✓ {reason}"
                matched.append(
                    EligibleProgram(
                        name=full["name"],
                        organization=full["organization"],
                        description=desc,
                        how_to_access=full["how_to_access"],
                        contact=full.get("contact", ""),
                    )
                )
        return matched[:5], False

    except Exception as e:
        print(f"LLM match failed: {e}, using fallback")
        return _fallback_match(answers, programs), True


def _fallback_match(answers: dict[str, str], programs: list[dict]) -> list[EligibleProgram]:
    """Rule-based fallback if LLM fails."""
    a = answers
    scored = []
    for p in programs:
        score = 20
        desc = p["description"].lower()
        loc = p.get("location", "").lower()
        user_loc = a.get("location", "").lower()

        # Location overlap
        if user_loc and any(w in loc for w in user_loc.split()):
            score += 20

        # Food need
        if a.get("meals_per_day") in ("0-1",):
            score += 20
        if a.get("income") in ("none", "under-30"):
            score += 15

        # Special populations
        if a.get("children_under5") == "yes" and any(w in desc for w in ("child", "school", "nutrition", "under 5")):
            score += 20
        if a.get("pregnant") == "yes" and ("pregnant" in desc or "mother" in desc):
            score += 20
        if a.get("situation") == "displaced-idp" and any(w in desc for w in ("refugee", "displaced", "camp")):
            score += 20

        scored.append((p, score))

    scored.sort(key=lambda x: x[1], reverse=True)
    top = [s for s in scored if s[1] >= 30][:5]
    return [
        EligibleProgram(
            name=p["name"],
            organization=p["organization"],
            description=p["description"],
            how_to_access=p["how_to_access"],
            contact=p.get("contact", ""),
        )
        for p, _ in top
    ]
