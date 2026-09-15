const Deployment = require('../models/Deployment');
const PipelineRun = require('../models/PipelineRun');
const Server = require('../models/Server');
const Incident = require('../models/Incident');

exports.getReport = async (req, res, next) => {
  try {
    const deployments = await Deployment.find();
    const runs = await PipelineRun.find();
    const servers = await Server.find();
    const incidents = await Incident.find();

    const report = {
      generatedAt: new Date(),
      metrics: {
        totalDeployments: deployments.length,
        successfulDeployments: deployments.filter(d => d.status === 'successful').length,
        deploymentSuccessRate: deployments.length ? Math.round((deployments.filter(d => d.status === 'successful').length / deployments.length) * 100) : 100,
        totalPipelineRuns: runs.length,
        pipelinePassRate: runs.length ? Math.round((runs.filter(r => r.status === 'success').length / runs.length) * 100) : 100,
        onlineServers: servers.filter(s => s.status === 'ONLINE').length,
        totalServers: servers.length,
        openIncidents: incidents.filter(i => i.status !== 'CLOSED' && i.status !== 'RESOLVED').length
      },
      recentDeployments: deployments.slice(-5),
      recentRuns: runs.slice(-5)
    };

    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};
