const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/alertController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getIncidents);
router.post('/', ctrl.createIncident);
router.put('/:id', ctrl.updateIncident);
router.post('/:id/comments', ctrl.addIncidentComment);

module.exports = router;
