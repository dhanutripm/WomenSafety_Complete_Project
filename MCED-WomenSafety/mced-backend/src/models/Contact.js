const mongoose = require('mongoose');
const contactSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  isPrimary: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model('Contact', contactSchema);
