const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/apiKeyController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.post('/', ctrl.create);
router.post('/:id/revoke', ctrl.revoke);

module.exports = router;
