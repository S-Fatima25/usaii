"""Async SQLite database — programs and sessions."""

import aiosqlite
from pathlib import Path

DB_PATH = Path(__file__).parent / "reliefradar.db"


async def get_db() -> aiosqlite.Connection:
    db = await aiosqlite.connect(str(DB_PATH))
    db.row_factory = aiosqlite.Row
    return db


async def init_db() -> None:
    """Create tables if they don't exist."""
    db = await get_db()
    await db.executescript("""
        CREATE TABLE IF NOT EXISTS programs (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT NOT NULL,
            organization TEXT NOT NULL DEFAULT '',
            description TEXT NOT NULL DEFAULT '',
            how_to_access TEXT NOT NULL DEFAULT '',
            contact     TEXT NOT NULL DEFAULT '',
            location    TEXT NOT NULL DEFAULT '',
            eligibility TEXT NOT NULL DEFAULT '',
            expiration  TEXT NOT NULL DEFAULT '',
            source_url  TEXT NOT NULL DEFAULT '',
            source_platform TEXT NOT NULL DEFAULT '',
            ingested_at TEXT NOT NULL DEFAULT (datetime('now')),
            last_verified TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS sessions (
            id          TEXT PRIMARY KEY,
            answers     TEXT NOT NULL DEFAULT '{}',
            question_idx INTEGER NOT NULL DEFAULT 0,
            language    TEXT NOT NULL DEFAULT 'en',
            created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );
    """)
    await db.commit()
    await db.close()


# ── Program queries ──────────────────────────────────────────

async def insert_program(p: dict) -> int:
    """Insert a program dict, return its new id."""
    db = await get_db()
    cursor = await db.execute(
        """INSERT INTO programs (name, organization, description, how_to_access,
           contact, location, eligibility, expiration, source_url, source_platform)
           VALUES (:name, :organization, :description, :how_to_access,
           :contact, :location, :eligibility, :expiration, :source_url, :source_platform)""",
        p,
    )
    await db.commit()
    row_id = cursor.lastrowid
    await db.close()
    return row_id


async def get_all_programs() -> list[dict]:
    db = await get_db()
    cursor = await db.execute(
        "SELECT * FROM programs ORDER BY ingested_at DESC"
    )
    rows = await cursor.fetchall()
    await db.close()
    return [dict(r) for r in rows]


async def get_program_by_id(pid: int) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM programs WHERE id = ?", (pid,))
    row = await cursor.fetchone()
    await db.close()
    return dict(row) if row else None


async def find_duplicate(name: str, org: str) -> dict | None:
    """Simple lookup: matching name + org."""
    db = await get_db()
    cursor = await db.execute(
        "SELECT * FROM programs WHERE name = ? AND organization = ?",
        (name.strip(), org.strip()),
    )
    row = await cursor.fetchone()
    await db.close()
    return dict(row) if row else None


async def program_count() -> int:
    db = await get_db()
    cursor = await db.execute("SELECT COUNT(*) as c FROM programs")
    row = await cursor.fetchone()
    await db.close()
    return row["c"] if row else 0


# ── Session queries ──────────────────────────────────────────

async def create_session(session_id: str, lang: str = "en") -> None:
    db = await get_db()
    await db.execute(
        "INSERT INTO sessions (id, language) VALUES (?, ?)",
        (session_id, lang),
    )
    await db.commit()
    await db.close()


async def get_session(session_id: str) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM sessions WHERE id = ?", (session_id,))
    row = await cursor.fetchone()
    await db.close()
    return dict(row) if row else None


async def update_session(session_id: str, answers: dict, q_idx: int) -> None:
    import json
    db = await get_db()
    await db.execute(
        "UPDATE sessions SET answers = ?, question_idx = ? WHERE id = ?",
        (json.dumps(answers), q_idx, session_id),
    )
    await db.commit()
    await db.close()


async def cleanup_sessions() -> None:
    """Remove sessions older than 1 hour."""
    db = await get_db()
    await db.execute(
        "DELETE FROM sessions WHERE created_at < datetime('now', '-1 hour')"
    )
    await db.commit()
    await db.close()
