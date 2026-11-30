const EmergencyEvent = require('../models/EmergencyEvent');

exports.createSOS = async (req, res) => {
  const { message, location, ...rest } = req.body || {};
  const event = await EmergencyEvent.create({
    user: req.user._id,
    type: 'SOS',
    message: message || 'Emergency SOS alert',
    location: location || undefined,
    details: Object.keys(rest).length > 0 ? rest : undefined
  });
  res.status(201).json({
    message: 'SOS event recorded.',
    eventId: event._id,
    event
  });
};

exports.createMCED = async (req, res) => {
  const event = await EmergencyEvent.create({
    user: req.user._id,
    type: 'MCED',
    message: req.body?.message || 'MCED prototype event',
    location: req.body?.location || undefined,
    details: req.body
  });
  res.status(201).json({ message: 'MCED event recorded', eventId: event._id, event });
};

exports.getEvents = async (req, res) => {
  const events = await EmergencyEvent.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ events });
};