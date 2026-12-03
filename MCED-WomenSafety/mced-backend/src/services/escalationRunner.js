const twilio = require('twilio');
const Contact = require('../models/Contact');
const EmergencyEvent = require('../models/EmergencyEvent');
const EmergencyResponse = require('../models/EmergencyResponse');
const EscalationLog = require('../models/EscalationLog');

const CONTACT_TIMEOUT_MS = 30000;
const POLL_INTERVAL_MS = 5000;
const activeRunners = new Set();

function getTwilioClient() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token || !process.env.TWILIO_PHONE_NUMBER) return null;
  return twilio(sid, token);
}

function formatPhone(rawPhone) {
  const cleaned = String(rawPhone || '').replace(/[\s\-()]/g, '');
  if (!cleaned) return null;
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.length === 10) return `+91${cleaned}`;
  return `+${cleaned}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function logAction(userId, eventId, contactId, action, reason, stage = 1) {
  await EscalationLog.create({
    user: userId,
    eventId,
    contactId: contactId || undefined,
    stage,
    action,
    reason,
  });
}

async function startEscalationForEvent(eventId, userId) {
  const key = String(eventId);
  if (activeRunners.has(key)) return;
  activeRunners.add(key);

  try {
    const event = await EmergencyEvent.findOne({ _id: eventId, user: userId });
    if (!event) return;

    const status = event.details?.escalationStatus || 'ACTIVE';
    if (['RESPONDING', 'RESOLVED', 'CANCELLED'].includes(status)) return;

    const contacts = await Contact.find({ user: userId }).sort({ createdAt: 1 });
    if (contacts.length === 0) {
      await logAction(userId, eventId, null, 'UNRESOLVED', 'No emergency contacts configured', 0);
      return;
    }

    const client = getTwilioClient();
    const lat = event.location?.latitude ?? event.details?.latitude;
    const lng = event.location?.longitude ?? event.details?.longitude;
    const mapsUrl =
      event.details?.mapsUrl ||
      (lat != null && lng != null ? `https://maps.google.com/?q=${lat},${lng}` : 'Location unavailable');

    // Step 1: Send real SMS to all emergency contacts
    for (const c of contacts) {
      const toNumber = formatPhone(c.phone);
      const smsBody = `EMERGENCY SOS ALERT (SafeHer)! Sudden fall/impact detected. Live location: ${mapsUrl}`;

      if (!client || !toNumber) {
        await logAction(
          userId,
          eventId,
          c._id,
          'SMS_SKIPPED',
          `Twilio not configured or invalid phone for ${c.name} (${c.phone})`,
          1
        );
        continue;
      }

      try {
        const msg = await client.messages.create({
          body: smsBody,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: toNumber,
        });
        console.log(`[SMS SENT] To ${c.name} (${toNumber}) | SID: ${msg.sid}`);
        await logAction(
          userId,
          eventId,
          c._id,
          'SMS_SENT',
          `Real SMS delivered to ${c.name} (${toNumber}) | Twilio SID: ${msg.sid}`,
          1
        );
      } catch (smsErr) {
        console.error(`[SMS FAILED] To ${c.name} (${toNumber}):`, smsErr.message);
        await logAction(
          userId,
          eventId,
          c._id,
          'SMS_FAILED',
          `Failed to send SMS to ${c.name} (${toNumber}): ${smsErr.message}`,
          1
        );
      }
    }

    // Step 2: Escalate one contact at a time for 30 seconds
    for (let i = 0; i < contacts.length; i += 1) {
      const contact = contacts[i];
      const freshEvent = await EmergencyEvent.findById(eventId);
      const currentStatus = freshEvent?.details?.escalationStatus || 'ACTIVE';
      if (!freshEvent || ['RESPONDING', 'RESOLVED', 'CANCELLED'].includes(currentStatus)) {
        return;
      }

      await EmergencyEvent.findByIdAndUpdate(eventId, {
        $set: {
          'details.escalationStage': i + 1,
          'details.currentContactId': String(contact._id),
        },
      });

      await logAction(
        userId,
        eventId,
        contact._id,
        'CALL_ATTEMPT',
        `Escalation stage ${i + 1}: awaiting response from ${contact.name} (30s window)`,
        i + 1
      );

      let responded = false;
      let waited = 0;
      while (waited < CONTACT_TIMEOUT_MS) {
        await sleep(POLL_INTERVAL_MS);
        waited += POLL_INTERVAL_MS;

        const latestEvent = await EmergencyEvent.findById(eventId);
        const latestStatus = latestEvent?.details?.escalationStatus || 'ACTIVE';
        if (['RESPONDING', 'RESOLVED', 'CANCELLED'].includes(latestStatus)) {
          return;
        }

        const responseDoc = await EmergencyResponse.findOne({
          eventId,
          contactId: contact._id,
        });
        if (
          responseDoc &&
          ['RESPONDING', 'DECLINED', 'HELP_CONFIRMED'].includes(responseDoc.responseStatus)
        ) {
          responded = true;
          break;
        }
      }

      if (!responded) {
        await logAction(
          userId,
          eventId,
          contact._id,
          'ESCALATED',
          `No response from ${contact.name} within 30s; moving to next contact`,
          i + 1
        );
      }
    }

    const finalEvent = await EmergencyEvent.findById(eventId);
    if (finalEvent && (finalEvent.details?.escalationStatus || 'ACTIVE') === 'ACTIVE') {
      await EmergencyEvent.findByIdAndUpdate(eventId, {
        $set: { 'details.escalationStatus': 'UNRESOLVED' },
      });
      await logAction(
        userId,
        eventId,
        null,
        'UNRESOLVED',
        'All contacts checked with no response; marked UNRESOLVED',
        contacts.length
      );
    }
  } finally {
    activeRunners.delete(key);
  }
}

async function processDueScheduledTasks() {
  const now = new Date();
  const dueTasks = await EscalationLog.find({
    action: 'SCHEDULED',
    taskStatus: 'PENDING',
    scheduledFor: { $lte: now },
  }).limit(20);

  for (const task of dueTasks) {
    task.taskStatus = 'COMPLETED';
    await task.save();
    startEscalationForEvent(task.eventId, task.user);
  }
}

function startSchedulerWorker() {
  setInterval(() => {
    processDueScheduledTasks().catch((err) => {
      console.error('Scheduled escalation worker error:', err.message);
    });
  }, 10000);
}

module.exports = {
  startEscalationForEvent,
  startSchedulerWorker,
};