const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const contactRoutes = require('./routes/contactRoutes');
const eventRoutes = require('./routes/eventRoutes');
const escalationRoutes = require('./routes/escalationRoutes');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.get('/', (req, res) => res.json({ message: 'MCED WomenSafety API is running' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api', eventRoutes);
app.use('/api', escalationRoutes);
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});
module.exports = app;