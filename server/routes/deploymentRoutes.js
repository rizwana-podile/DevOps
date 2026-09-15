const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/deploymentController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.trigger);
router.post('/:id/approve', ctrl.approve);
router.post('/:id/reject', ctrl.reject);
router.post('/:id/rollback', ctrl.rollback);

module.exports = router;
