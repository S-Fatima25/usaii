"""ReliefRadar backend — FastAPI server."""

import json
import os
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from db import (
    init_db, insert_program, get_all_programs, program_count,
    create_session, get_session, update_session, cleanup_sessions,
)
from match import match_programs
from ingest import run_ingestion, ingest_single, run_ingestion_stream
from models import MatchRequest, MatchResponse, IngestRequest, IngestResponse, IngestResult
from sms_handler import process_sms_answer, send_initial_message

# ── Scheduler ────────────────────────────────────────────────

scheduler = AsyncIOScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    scheduler.add_job(cleanup_sessions, "interval", minutes=30)
    scheduler.add_job(run_ingestion, "interval", hours=4)
    scheduler.start()
    yield
    scheduler.shutdown()


# ── App ──────────────────────────────────────────────────────

app = FastAPI(
    title="ReliefRadar API",
    description="Food relief program discovery for East Africa",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routes ───────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    count = await program_count()
    return {"status": "ok", "programs_in_db": count}


# ── Match ────────────────────────────────────────────────────

@app.post("/api/match", response_model=MatchResponse)
async def match(req: MatchRequest):
    """Match user intake answers against available programs using LLM."""
    programs = await get_all_programs()
    if not programs:
        raise HTTPException(404, "No programs in database. Run /api/ingest/trigger or seed first.")

    matched, fallback = await match_programs(req.answers, programs)
    return MatchResponse(programs=matched, fallback=fallback)


# ── Session management (for chat-based intake) ──────────────

@app.post("/api/session")
async def new_session(lang: str = "en"):
    session_id = uuid.uuid4().hex[:12]
    await create_session(session_id, lang)
    return {"session_id": session_id, "language": lang}


@app.get("/api/session/{session_id}")
async def get_session_state(session_id: str):
    session = await get_session(session_id)
    if not session:
        raise HTTPException(404, "Session not found")
    return {"session_id": session["id"], "answers": json.loads(session["answers"]), "question_idx": session["question_idx"], "language": session["language"]}


@app.put("/api/session/{session_id}")
async def save_session_state(session_id: str, answers: dict[str, str], question_idx: int):
    await update_session(session_id, answers, question_idx)
    return {"status": "ok"}


# ── Program listing ──────────────────────────────────────────

@app.get("/api/programs")
async def list_programs(search: str = "", limit: int = 50):
    programs = await get_all_programs()
    if search:
        q = search.lower()
        programs = [p for p in programs if q in p["name"].lower() or q in p["organization"].lower() or q in p["location"].lower()]
    return {"count": len(programs), "programs": programs[:limit]}


# ── Ingestion ────────────────────────────────────────────────

@app.post("/api/ingest", response_model=IngestResponse)
async def ingest_manual(req: IngestRequest):
    """Submit raw text or a URL for program extraction."""
    return await ingest_single(req.text, req.source_url, req.source_platform)


@app.post("/api/ingest/trigger", response_model=IngestResult)
async def trigger_ingestion():
    """Manually trigger the full ingestion pipeline (candidates → classify → extract → dedupe → store)."""
    return await run_ingestion()


@app.post("/api/ingest/stream")
async def stream_ingestion():
    """Stream the ingestion pipeline via Server-Sent Events for live dashboard view."""
    return StreamingResponse(
        run_ingestion_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # disable nginx buffering
        },
    )


# ── Seed ─────────────────────────────────────────────────────

@app.post("/api/seed")
async def seed_database():
    """Load seed programs from seed_programs.json into the database."""
    seed_path = Path(__file__).parent / "seed_programs.json"
    if not seed_path.exists():
        raise HTTPException(404, "seed_programs.json not found")

    with open(seed_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    count = await program_count()
    if count > 0:
        return {"status": "skipped", "reason": f"Database already has {count} programs", "programs": count}

    inserted = 0
    for prog in data:
        await insert_program({
            "name": prog["name"],
            "organization": prog.get("organization", ""),
            "description": prog.get("description", ""),
            "how_to_access": prog.get("how_to_access", ""),
            "contact": prog.get("contact", ""),
            "location": prog.get("location", ""),
            "eligibility": prog.get("eligibility", ""),
            "expiration": prog.get("expiration", ""),
            "source_url": prog.get("source_url", ""),
            "source_platform": prog.get("source_platform", ""),
        })
        inserted += 1

    return {"status": "seeded", "inserted": inserted}


# ── SMS/WhatsApp ─────────────────────────────────────────────

@app.post("/api/sms/webhook")
async def sms_webhook(request: Request):
    """Twilio SMS webhook for incoming SMS messages."""
    from sms_webhook import handle_sms_webhook
    return await handle_sms_webhook(request)


@app.post("/api/whatsapp/webhook")
async def whatsapp_webhook(request: Request):
    """Twilio WhatsApp webhook for incoming messages."""
    from sms_webhook import handle_whatsapp_webhook
    return await handle_whatsapp_webhook(request)


@app.get("/api/sms/status")
async def sms_status():
    """Check SMS/WhatsApp configuration status."""
    import os
    configured = bool(os.getenv("TWILIO_ACCOUNT_SID"))
    return {
        "sms_configured": configured,
        "message": "SMS/WhatsApp integration ready" if configured else "Twilio credentials not configured"
    }


# ── Main ─────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host=host, port=port, reload=True)
