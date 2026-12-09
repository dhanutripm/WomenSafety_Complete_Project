const mongoose = require('mongoose');

const escalationLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmergencyEvent',
      required: true,
    },

    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
    },

    stage: {
      type: Number,
      default: 1,
    },

    action: {
      type: String,
      enum: [
        'SMS_SENT',
        'SMS_SKIPPED',
        'SMS_FAILED',
        'CALL_ATTEMPT',
        'ESCALATED',
        'SCHEDULED',
        'RESOLVED',
        'UNRESOLVED',
      ],
      required: true,
    },

    reason: {
      type: String,
    },

    scheduledFor: {
      type: Date,
    },

    taskStatus: {
      type: String,
      enum: ['NONE', 'PENDING', 'COMPLETED', 'CANCELLED'],
      default: 'NONE',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EscalationLog', escalationLogSchema);