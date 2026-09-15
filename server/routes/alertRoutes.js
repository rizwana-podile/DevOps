const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/alertController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAlerts);
router.post('/:id/ack', ctrl.acknowledgeAlert);
router.post('/:id/resolve', ctrl.resolveAlert);
router.get('/rules', ctrl.getRules);
router.post('/rules', ctrl.createRule);
router.post('/rules/:id/toggle', ctrl.toggleRule);
router.delete('/rules/:id', ctrl.removeRule);

module.exports = router;
