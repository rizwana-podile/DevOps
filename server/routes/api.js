const express = require('express');
const router = express.Router();
const { isConnected, getStorageMode } = require('../config/db');

router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/teams', require('./teamRoutes'));
router.use('/roles', require('./roleRoutes'));
router.use('/projects', require('./projectRoutes'));
router.use('/repositories', require('./repositoryRoutes'));
router.use('/pipelines', require('./pipelineRoutes'));
router.use('/builds', require('./buildRoutes'));
router.use('/deployments', require('./deploymentRoutes'));
router.use('/environments', require('./environmentRoutes'));
router.use('/servers', require('./serverRoutes'));
router.use('/containers', require('./containerRoutes'));
router.use('/kubernetes', require('./kubernetesRoutes'));
router.use('/monitoring', require('./monitoringRoutes'));
router.use('/logs', require('./logRoutes'));
router.use('/alerts', require('./alertRoutes'));
router.use('/incidents', require('./incidentRoutes'));
router.use('/releases', require('./releaseRoutes'));
router.use('/secrets', require('./secretRoutes'));
router.use('/webhooks', require('./webhookRoutes'));
router.use('/api-keys', require('./apiKeyRoutes'));
router.use('/audit', require('./auditRoutes'));
router.use('/reports', require('./reportRoutes'));
router.use('/settings', require('./settingRoutes'));
router.use('/notifications', require('./notificationRoutes'));
router.use('/dashboards', require('./dashboardRoutes'));

router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'DevOpsHub Enterprise Core',
    database: isConnected() ? 'connected' : 'disconnected',
    storageMode: getStorageMode(),
    timestamp: new Date(),
    uptime: process.uptime()
  });
});

module.exports = router;
