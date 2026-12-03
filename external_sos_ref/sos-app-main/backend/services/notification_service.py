import os
TWILIO_SID = os.getenv("TWILIO_SID", "")
TWILIO_TOKEN = os.getenv("TWILIO_TOKEN", "")
TWILIO_PHONE = os.getenv("TWILIO_PHONE", "")

def make_call(phone: str, message: str) -> bool:
    print(f"[CALL] Calling {phone}")
    if not TWILIO_SID:
        print("[CALL] SIMULATED - ringing 30 sec, no answer")
        return False
    try:
        from twilio.rest import Client
        client = Client(TWILIO_SID, TWILIO_TOKEN)
        call = client.calls.create(to=phone, from_=TWILIO_PHONE, twiml=f'<Response><Say>{message}</Say></Response>')
        return True
    except Exception as e:
        print(f"[CALL] Failed: {e}"); return False

def send_sms(phone: str, message: str) -> bool:
    print(f"[SMS] To {phone}: {message}")
    if not TWILIO_SID:
        print("[SMS] SIMULATED - sent"); return True
    try:
        from twilio.rest import Client
        client = Client(TWILIO_SID, TWILIO_TOKEN)
        client.messages.create(to=phone, from_=TWILIO_PHONE, body=message)
        return True
    except Exception as e:
        print(f"[SMS] Failed: {e}"); return False

def build_msg(event):
    lat = getattr(event, "latitude"); lon = getattr(event, "longitude")
    return f"🚨 EMERGENCY ALERT! Your contact needs help! Type: {getattr(event,'event_type')}. Location: https://maps.google.com/?q={lat},{lon} . Open dashboard to Respond."