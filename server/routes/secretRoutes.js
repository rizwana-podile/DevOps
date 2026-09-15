const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/secretController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.post('/', ctrl.create);
router.delete('/:id', ctrl.remove);
router.post('/:id/rotate', ctrl.rotate);

module.exports = router;
