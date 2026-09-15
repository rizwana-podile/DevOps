const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/serverController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getAll);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.post('/:id/start', ctrl.start);
router.post('/:id/stop', ctrl.stop);
router.post('/:id/restart', ctrl.restart);

module.exports = router;
