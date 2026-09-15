const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/auditController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);

module.exports = router;
