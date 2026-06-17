"""Shared data models — mirror frontend types in src/types/index.ts."""

from pydantic import BaseModel
from typing import Optional


# ── Program ──────────────────────────────────────────────────

class EligibleProgram(BaseModel):
    name: str
    organization: str
    description: str
    how_to_access: str
    contact: str = ""


class ProgramRecord(EligibleProgram):
    """Stored in the database with ingestion metadata."""
    id: Optional[int] = None
    location: str = ""
    eligibility: str = ""
    expiration: str = ""
    source_url: str = ""
    source_platform: str = ""  # "reddit", "rss", "web", "manual"
    ingested_at: str = ""      # ISO timestamp
    last_verified: str = ""


# ── User intake ──────────────────────────────────────────────

class MatchRequest(BaseModel):
    answers: dict[str, str]    # { question_id: answer_value }


class MatchResponse(BaseModel):
    programs: list[EligibleProgram]
    fallback: bool = False  # true when LLM failed and rule-based fallback was used


# ── Ingestion ─────────────────────────────────────────────────

class IngestRequest(BaseModel):
    """Manual program submission or raw text to parse."""
    text: str
    source_url: str = ""
    source_platform: str = "manual"


class IngestResponse(BaseModel):
    extracted: Optional[ProgramRecord] = None
    duplicate_of: Optional[int] = None  # id of existing program
    error: str = ""


class IngestResult(BaseModel):
    """Result of a full ingestion pipeline run."""
    candidates_found: int = 0
    new_programs: int = 0
    duplicates: int = 0
    errors: int = 0
    details: list[IngestResponse] = []
