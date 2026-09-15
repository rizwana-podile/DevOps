const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/buildController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/:id/cancel', ctrl.cancel);
router.post('/:id/retry', ctrl.retry);
router.get('/:id/artifacts', ctrl.downloadArtifact);

module.exports = router;
