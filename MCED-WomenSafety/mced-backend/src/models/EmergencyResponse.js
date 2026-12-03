const mongoose = require('mongoose');

const emergencyResponseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyEvent', required: true },
    contactId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact', required: true },
    responseStatus: {
      type: String,
      enum: ['RESPONDING', 'DECLINED', 'HELP_CONFIRMED'],
      required: true,
    },
    remarks: { type: String, default: '' },
  },
  { timestamps: true }
);

emergencyResponseSchema.index({ eventId: 1, contactId: 1 }, { unique: true });

module.exports = mongoose.model('EmergencyResponse', emergencyResponseSchema);