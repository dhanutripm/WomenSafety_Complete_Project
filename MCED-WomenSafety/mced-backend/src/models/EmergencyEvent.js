const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['SOS', 'MCED'], required: true },
  message: String,
  location: {
    latitude: Number,
    longitude: Number
  },
  details: mongoose.Schema.Types.Mixed
}, { timestamps: true });
module.exports = mongoose.model('EmergencyEvent', schema);
