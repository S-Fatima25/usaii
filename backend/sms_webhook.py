"""SMS/WhatsApp webhook and API endpoints for Twilio integration."""

from fastapi import Request, Form
from twilio.rest import Client
from twilio.twiml.messaging_response import MessagingResponse
import os


# ── Twilio Config ────────────────────────────────────────────

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_PHONE = os.getenv("TWILIO_PHONE", "")
TWILIO_WHATSAPP = os.getenv("TWILIO_WHATSAPP", "")

# Only initialize if credentials are provided
twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN) if TWILIO_ACCOUNT_SID else None


# ── SMS/WhatsApp Webhook ─────────────────────────────────────


async def handle_sms_webhook(request: Request):
    """
    Twilio SMS webhook.
    Receives: From, To, Body
    """
    from sms_handler import process_sms_answer, send_initial_message
    
    form_data = await request.form()
    from_number = form_data.get("From", "")
    message_body = form_data.get("Body", "").strip()
    
    # Create TwiML response
    resp = MessagingResponse()
    
    # Use phone number as session ID
    session_id = from_number.replace("+", "").replace("-", "")
    
    if message_body.lower() in ["start", "help", "hi", "hello"]:
        # Start new assessment
        msg = await send_initial_message("en")
        resp.message(msg)
    else:
        # Process answer
        response_text, is_complete = await process_sms_answer(session_id, message_body, "en")
        resp.message(response_text)
    
    return resp


async def handle_whatsapp_webhook(request: Request):
    """
    Twilio WhatsApp webhook.
    Receives: From, To, Body
    """
    from sms_handler import process_sms_answer, send_initial_message
    
    form_data = await request.form()
    from_number = form_data.get("From", "")
    message_body = form_data.get("Body", "").strip()
    
    # WhatsApp number format: whatsapp:+xxxx
    session_id = from_number.replace("whatsapp:", "").replace("+", "").replace("-", "")
    
    resp = MessagingResponse()
    
    if message_body.lower() in ["start", "help", "hi", "hello", "/start"]:
        msg = await send_initial_message("sw")  # Default Swahili for East Africa
        resp.message(msg)
    else:
        # Detect language if /en or /sw prefix
        lang = "sw"
        if message_body.startswith("/en "):
            lang = "en"
            message_body = message_body[4:]
        elif message_body.startswith("/sw "):
            lang = "sw"
            message_body = message_body[4:]
        
        response_text, is_complete = await process_sms_answer(session_id, message_body, lang)
        resp.message(response_text)
    
    return resp


# ── Manual SMS send endpoint ─────────────────────────────────


async def send_sms_notification(phone: str, message: str, is_whatsapp: bool = False) -> dict:
    """Send SMS or WhatsApp message (for admin use)."""
    if not twilio_client:
        return {"error": "Twilio not configured"}
    
    try:
        if is_whatsapp:
            msg = twilio_client.messages.create(
                from_=f"whatsapp:{TWILIO_WHATSAPP}",
                to=f"whatsapp:{phone}",
                body=message
            )
        else:
            msg = twilio_client.messages.create(
                from_=TWILIO_PHONE,
                to=phone,
                body=message
            )
        return {"status": "sent", "sid": msg.sid}
    except Exception as e:
        return {"error": str(e)}
