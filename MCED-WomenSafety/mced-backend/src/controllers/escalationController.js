const Contact = require('../models/Contact');
const EmergencyEvent = require('../models/EmergencyEvent');
const EmergencyResponse = require('../models/EmergencyResponse');
const EscalationLog = require('../models/EscalationLog');
const { startEscalationForEvent } = require('../services/escalationRunner');

const ALLOWED_TRANSITIONS = {
  RESPONDING: new Set(['RESPONDING', 'HELP_CONFIRMED']),
  DECLINED: new Set(['DECLINED']),
  HELP_CONFIRMED: new Set(['HELP_CONFIRMED']),
};

exports.triggerEscalation = async (req, res) => {
  const event = await EmergencyEvent.findOne({ _id: req.params.eventId, user: req.user._id });
  if (!event) return res.status(404).json({ message: 'Emergency event not found' });

  await EmergencyEvent.findByIdAndUpdate(event._id, {
    $set: { 'details.escalationStatus': 'ACTIVE', 'details.escalationStage': 1 },
  });

  startEscalationForEvent(event._id, req.user._id);
  return res.json({ message: 'Escalation started', eventId: event._id });
};

exports.scheduleEscalation = async (req, res) => {
  const delaySeconds = Number(req.body?.delaySeconds ?? 60);
  if (Number.isNaN(delaySeconds) || delaySeconds < 10 || delaySeconds > 3600) {
    return res.status(400).json({ message: 'delaySeconds must be between 10 and 3600' });
  }

  const event = await EmergencyEvent.findOne({ _id: req.params.eventId, user: req.user._id });
  if (!event) return res.status(404).json({ message: 'Emergency event not found' });

  const scheduledFor = new Date(Date.now() + delaySeconds * 1000);
  const task = await EscalationLog.create({
    user: req.user._id,
    eventId: event._id,
    action: 'SCHEDULED',
    reason: `Escalation scheduled after ${delaySeconds}s`,
    scheduledFor,
    taskStatus: 'PENDING',
  });

  return res.status(201).json({
    message: 'Escalation task scheduled',
    taskId: task._id,
    scheduledFor,
  });
};

exports.submitResponse = async (req, res) => {
  const { contactId, action, remarks = '' } = req.body || {};
  if (!['RESPONDING', 'DECLINED', 'HELP_CONFIRMED'].includes(action)) {
    return res.status(400).json({ message: 'Invalid response action' });
  }

  const event = await EmergencyEvent.findOne({ _id: req.params.eventId, user: req.user._id });
  if (!event) return res.status(404).json({ message: 'Emergency event not found' });

  const contact = await Contact.findOne({ _id: contactId, user: req.user._id });
  if (!contact) return res.status(404).json({ message: 'Emergency contact not found' });

  const existing = await EmergencyResponse.findOne({
    eventId: event._id,
    contactId: contact._id,
  });

  if (!existing && action === 'HELP_CONFIRMED') {
    return res.status(409).json({
      message: 'Contact must acknowledge (RESPONDING) before confirming help.',
    });
  }

  if (existing) {
    const allowed = ALLOWED_TRANSITIONS[existing.responseStatus] || new Set();
    if (!allowed.has(action)) {
      return res.status(409).json({
        message: `Cannot change response from ${existing.responseStatus} to ${action}`,
      });
    }
    existing.responseStatus = action;
    existing.remarks = remarks;
    await existing.save();
  } else {
    await EmergencyResponse.create({
      user: req.user._id,
      eventId: event._id,
      contactId: contact._id,
      responseStatus: action,
      remarks,
    });
  }

  if (action === 'RESPONDING' || action === 'HELP_CONFIRMED') {
    const nextStatus = action === 'HELP_CONFIRMED' ? 'RESOLVED' : 'RESPONDING';
    await EmergencyEvent.findByIdAndUpdate(event._id, {
      $set: { 'details.escalationStatus': nextStatus },
    });
  }

  const responses = await EmergencyResponse.find({ eventId: event._id }).sort({ createdAt: 1 });
  return res.json({ responses });
};

exports.getEscalationStatus = async (req, res) => {
  const event = await EmergencyEvent.findOne({ _id: req.params.eventId, user: req.user._id });
  if (!event) return res.status(404).json({ message: 'Emergency event not found' });

  const [logs, responses] = await Promise.all([
    EscalationLog.find({ eventId: event._id }).sort({ createdAt: 1 }),
    EmergencyResponse.find({ eventId: event._id }).sort({ createdAt: 1 }),
  ]);

  return res.json({
    eventId: event._id,
    escalationStatus: event.details?.escalationStatus || 'ACTIVE',
    escalationStage: event.details?.escalationStage || 0,
    logs,
    responses,
  });
};