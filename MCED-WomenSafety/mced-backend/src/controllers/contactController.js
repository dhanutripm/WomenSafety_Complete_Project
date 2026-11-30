const Contact = require('../models/Contact');
exports.list = async (req, res) => {
  const contacts = await Contact.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ contacts });
};
exports.create = async (req, res) => {
  const { name, phone } = req.body;
  if (!name || !phone) return res.status(400).json({ message: 'Name and phone are required' });
  const contact = await Contact.create({ user: req.user._id, name, phone });
  res.status(201).json({ message: 'Contact added', contact });
};
exports.update = async (req, res) => {
  const contact = await Contact.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, req.body, { new: true, runValidators: true });
  if (!contact) return res.status(404).json({ message: 'Contact not found' });
  res.json({ message: 'Contact updated', contact });
};
exports.remove = async (req, res) => {
  const contact = await Contact.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!contact) return res.status(404).json({ message: 'Contact not found' });
  res.json({ message: 'Contact deleted' });
};
