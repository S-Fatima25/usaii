# SMS/WhatsApp Integration Guide

ReliefRadar now supports SMS and WhatsApp for users without web access. Users can start a benefits assessment via text messaging.

## Features

- **SMS Support**: Users text to get food relief program matching
- **WhatsApp Support**: Native WhatsApp integration for East Africa
- **Bilingual**: English and Swahili support
- **Session-based**: Maintains conversation state across messages
- **Stateful Questions**: 5-question assessment in SMS-friendly format

## Architecture

```
User SMS/WhatsApp
    ↓
Twilio (SMS/WhatsApp service)
    ↓
/api/sms/webhook (FastAPI)
    ↓
sms_handler.py (Question logic + LLM matching)
    ↓
Database (Sessions + Programs)
    ↓
Response (SMS/WhatsApp)
```

## Setup Instructions

### 1. Create Twilio Account

1. Go to [Twilio.com](https://www.twilio.com)
2. Sign up for free trial (includes $15 credit)
3. Get your:
   - **Account SID** (visible in dashboard)
   - **Auth Token** (visible in dashboard)
   - **Twilio Phone Number** (e.g., +1234567890)

### 2. Set Up WhatsApp (Optional)

For WhatsApp support:
1. In Twilio Console, go to **Messaging → WhatsApp**
2. Create a WhatsApp Sandbox (free)
3. Get your **WhatsApp number** (format: +1234567890)

### 3. Configure Environment Variables

Add to `.env`:

```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE=+1234567890         # SMS-only number
TWILIO_WHATSAPP=+1234567890      # WhatsApp sandbox number
```

### 4. Install Dependencies

```bash
cd backend
pip install -r requirements.txt  # Now includes twilio
```

### 5. Configure Twilio Webhooks

#### For SMS:
1. Go to Twilio Console → Phone Numbers
2. Select your Twilio phone
3. Set **A Message Comes In** to:
   ```
   POST https://your-domain.com/api/sms/webhook
   ```

#### For WhatsApp:
1. Go to Twilio Console → WhatsApp → Sandbox
2. Set **When a Message Comes In** to:
   ```
   POST https://your-domain.com/api/whatsapp/webhook
   ```

### 6. Test Locally (with ngrok)

For local development, use [ngrok](https://ngrok.com) to expose your server:

```bash
# Install ngrok
brew install ngrok  # macOS
# or download from https://ngrok.com/download

# Expose your local server
ngrok http 8000
# You'll get a URL like: https://xxxx-xx-xxx-xxx-xx.ngrok.io

# Update Twilio webhook URLs to:
# https://xxxx-xx-xxx-xxx-xx.ngrok.io/api/sms/webhook
# https://xxxx-xx-xxx-xxx-xx.ngrok.io/api/whatsapp/webhook
```

## Usage

### Start via SMS

User sends any message to your Twilio number:
```
User: "hi"
Bot: "👋 Welcome to ReliefRadar!
     Let's start:
     📍 Where are you located? (town, district, country)"
```

### Answer Questions

User responds with answers:
```
User: "Nairobi, Kenya"
Bot: "👥 How many people in your household?
     1. 1
     2. 2-3
     3. 4-5
     4. 6+"
```

### Get Results

After 5 questions, user receives matched programs:
```
Bot: "🎯 Programs you qualify for:

     ✓ World Food Programme
       📞 +254-XXX-XXXX
       World Food Programme

     ✓ Kenya Red Cross
       📞 +254-XXX-XXXX
       Kenya Red Cross"
```

### WhatsApp Language Control

For WhatsApp, users can prefix with language:
```
User: "/en Where is my program?"  # English
User: "/sw Wapi programu yangu?"  # Swahili
```

## API Endpoints

### POST `/api/sms/webhook`
Twilio SMS webhook (configured in Twilio console)

### POST `/api/whatsapp/webhook`
Twilio WhatsApp webhook (configured in Twilio console)

### GET `/api/sms/status`
Check if SMS/WhatsApp is configured
```json
{
  "sms_configured": true,
  "message": "SMS/WhatsApp integration ready"
}
```

## Cost Estimates

| Service | Cost | Notes |
|---------|------|-------|
| **SMS** | $0.0075 per msg | Inbound + Outbound |
| **WhatsApp** | $0.005 per msg | Inbound only; outbound varies |
| **Twilio Number** | $1-1.50/month | One-time cost |

With $15 free credit: ~2,000 SMS conversations

## Troubleshooting

### Messages not arriving
1. Check Twilio webhook URL in console
2. Verify ngrok tunnel is running (local dev)
3. Check backend logs: `journalctl -u reliefradar`

### Session not persisting
1. Verify database is running (`sqlite3 reliefradar.db`)
2. Check session table: `SELECT * FROM sessions;`

### Twilio credentials not working
1. Copy exact credentials from Twilio Console
2. Restart backend: `systemctl restart reliefradar`

## Next Steps

1. ✅ SMS backend implemented
2. ⏳ Deploy to production (AWS/Heroku)
3. ⏳ Add callback verification (Twilio security)
4. ⏳ Monitor message delivery and costs
5. ⏳ Build analytics dashboard for SMS usage

## Security Considerations

⚠️ **Important**: Before production:

1. **Validate Twilio requests** - Use Twilio middleware to verify webhook authenticity
2. **Rate limiting** - Prevent abuse (max messages per session)
3. **Data privacy** - Hash phone numbers, comply with GDPR
4. **Error handling** - Don't leak internal errors to users

## Example: Full Conversation Flow

```
1. User (WhatsApp): "Hi"
   Bot: "👋 Welcome! 📍 Where are you?"
   
2. User: "Mombasa, Kenya"
   Bot: "👥 Household size? (1/2-3/4-5/6+)"
   
3. User: "2"
   Bot: "🏠 Your situation? (displaced/unemployed/farmer/other)"
   
4. User: "farmer"
   Bot: "🍽️ Meals last week? (0-1/2/3)"
   
5. User: "2"
   Bot: "👶 Children under 5? (yes/no)"
   
6. User: "yes"
   Bot: "🎯 Programs for you:
        ✓ WFP Kenya Food Program
        📞 +254 732 123456
        
        ✓ Red Cross Food Aid
        📞 +254 733 789012"
```

---

**Questions?** Check logs or contact support@reliefradar.org
