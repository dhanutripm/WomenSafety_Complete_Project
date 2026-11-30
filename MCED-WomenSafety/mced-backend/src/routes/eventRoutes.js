const router = require('express').Router();
const auth = require('../middleware/auth');
const c = require('../controllers/eventController');

router.use(auth);
router.get('/events', c.getEvents);
router.post('/sos', c.createSOS);
router.post('/mced/event', c.createMCED);

module.exports = router;