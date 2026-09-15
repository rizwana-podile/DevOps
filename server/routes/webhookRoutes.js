const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/webhookController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.post('/', ctrl.create);
router.delete('/:id', ctrl.remove);
router.post('/:id/ping', ctrl.testPing);

module.exports = router;
