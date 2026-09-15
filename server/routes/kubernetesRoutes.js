const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/kubernetesController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/clusters', ctrl.getClusters);
router.post('/clusters', ctrl.createCluster);
router.delete('/clusters/:id', ctrl.removeCluster);

router.get('/workloads', ctrl.getWorkloads);
router.post('/workloads', ctrl.createWorkload);
router.delete('/workloads/:id', ctrl.removeWorkload);
router.post('/workloads/:id/scale', ctrl.scaleWorkload);
router.post('/workloads/:id/restart', ctrl.restartWorkload);

module.exports = router;
