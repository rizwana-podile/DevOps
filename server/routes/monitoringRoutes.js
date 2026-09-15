const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/monitoringController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/metrics', ctrl.getMetrics);
router.get('/logs', ctrl.getLogs);
router.post('/logs', ctrl.createLog);

module.exports = router;
