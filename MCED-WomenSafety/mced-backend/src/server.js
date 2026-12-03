require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startSchedulerWorker } = require('./services/escalationRunner');

const PORT = process.env.PORT || 5000;
async function start() {
  try {
    await connectDB();
    startSchedulerWorker();
    app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
}
start();