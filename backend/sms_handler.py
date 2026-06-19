"""SMS/WhatsApp handler for conversational benefits navigator via Twilio."""

import json
from typing import Optional
from db import get_session, update_session, create_session
from match import match_programs
from db import get_all_programs

# ── Questions for SMS/WhatsApp (simplified from web navigator) ──

QUESTIONS = [
    {
        "id": "location",
        "type": "text",
        "en": "📍 Where are you located? (town, district, country)",
        "sw": "📍 Uko wapi? (mji, wilaya, nchi)"
    },
    {
        "id": "household_size",
        "type": "choice",
        "en": "👥 How many people in your household?",
        "sw": "👥 Watu wangapi katika kaya yako?",
        "options": ["1", "2-3", "4-5", "6+"]
    },
    {
        "id": "situation",
        "type": "choice",
        "en": "🏠 What's your situation? (displaced/unemployed/farmer/other)",
        "sw": "🏠 Nini hali yako? (displaced/unemployed/farmer/other)",
        "options": ["displaced", "unemployed", "farmer", "other"]
    },
    {
        "id": "meals_per_day",
        "type": "choice",
        "en": "🍽️ Meals per day last week? (0-1/2/3)",
        "sw": "🍽️ Milo kwa siku wiki iliyopita? (0-1/2/3)",
        "options": ["0-1", "2", "3"]
    },
    {
        "id": "children_under5",
        "type": "choice",
        "en": "👶 Children under 5? (yes/no)",
        "sw": "👶 Watoto chini ya 5? (yes/no)",
        "options": ["yes", "no"]
    }
]


async def get_next_question(session_id: str, lang: str = "en"):
    """Get the next question for the user."""
    session = await get_session(session_id)
    if not session:
        return None
    
    q_idx = session.get("question_idx", 0)
    if q_idx >= len(QUESTIONS):
        return None
    
    q = QUESTIONS[q_idx]
    lang_key = "sw" if lang == "sw" else "en"
    
    if q["type"] == "choice":
        options = q.get("options", [])
        text = f"{q[lang_key]}\n" + "\n".join(f"{i+1}. {opt}" for i, opt in enumerate(options))
        return text
    else:
        return q[lang_key]


async def process_sms_answer(session_id: str, user_message: str, lang: str = "en") -> tuple[str, bool]:
    """
    Process user SMS answer and return response.
    Returns: (response_text, is_complete)
    """
    session = await get_session(session_id)
    if not session:
        # Start new session
        await create_session(session_id, lang)
        q_text = await get_next_question(session_id, lang)
        return q_text or "Error: Could not start assessment.", False
    
    q_idx = session.get("question_idx", 0)
    answers = json.loads(session.get("answers", "{}"))
    
    # Validate and store answer
    if q_idx >= len(QUESTIONS):
        # Assessment complete, compute matches
        programs = await get_all_programs()
        if programs:
            matched, fallback = await match_programs(answers, programs)
            response = "🎯 Programs you qualify for:\n\n"
            for p in matched[:3]:  # Show top 3
                response += f"✓ {p.get('name', 'Unknown')}\n"
                response += f"  📞 {p.get('contact', 'No contact info')}\n"
                response += f"  {p.get('organization', '')}\n\n"
            return response, True
        else:
            lang_key = "sw" if lang == "sw" else "en"
            msg = "আমরা কোন প্রোগ্রাম খুঁজে পাইনি। স্থানীয় এনজিও যোগাযোগ করুন।" if lang == "sw" else "No programs found. Contact your local NGO."
            return msg, True
    
    # Store the answer
    q = QUESTIONS[q_idx]
    answers[q["id"]] = user_message
    await update_session(session_id, answers, q_idx + 1)
    
    # Get next question
    next_q_text = await get_next_question(session_id, lang)
    if next_q_text is None:
        # Trigger matching
        programs = await get_all_programs()
        if programs:
            matched, fallback = await match_programs(answers, programs)
            response = "🎯 Programs you qualify for:\n\n"
            for p in matched[:3]:
                response += f"✓ {p.get('name', 'Unknown')}\n"
                response += f"  📞 {p.get('contact', 'N/A')}\n"
                response += f"  {p.get('organization', '')}\n\n"
            return response, True
        else:
            return "No programs in database. Try again later.", True
    
    return next_q_text, False


async def send_initial_message(lang: str = "en") -> str:
    """Send welcome message and first question."""
    lang_key = "sw" if lang == "sw" else "en"
    welcome = {
        "en": "👋 Welcome to ReliefRadar!\nI'll help you find food relief programs you qualify for.\n\nLet's start:\n",
        "sw": "👋 Karibu ReliefRadar!\nNitakusamehe kupata programu za misaada ya chakula.\n\nHatuanza:\n"
    }
    first_q = QUESTIONS[0]
    return welcome.get(lang_key, welcome["en"]) + first_q.get(lang_key, first_q["en"])
