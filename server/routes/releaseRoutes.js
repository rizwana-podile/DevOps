const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/releaseController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.post('/:id/approve', ctrl.approve);

module.exports = router;
