const router = require('express').Router();
const auth = require('../middleware/auth');
const c = require('../controllers/escalationController');

router.use(auth);
router.post('/emergencies/:eventId/process-escalation', c.triggerEscalation);
router.post('/emergencies/:eventId/schedule-escalation', c.scheduleEscalation);
router.post('/emergencies/:eventId/responses', c.submitResponse);
router.get('/emergencies/:eventId/status', c.getEscalationStatus);

module.exports = router;