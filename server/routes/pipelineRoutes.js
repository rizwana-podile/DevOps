const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/pipelineController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.post('/:id/duplicate', ctrl.duplicate);
router.post('/:id/run', ctrl.run);
router.get('/:id/runs', ctrl.getRuns);
router.get('/runs/all', ctrl.getRuns);
router.get('/runs/:runId', ctrl.getRunDetails);
router.post('/runs/:runId/stop', ctrl.stop);
router.post('/runs/:runId/retry', ctrl.retry);

module.exports = router;
