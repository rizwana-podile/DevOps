const Deployment = require('../models/Deployment');
const PipelineRun = require('../models/PipelineRun');
const Server = require('../models/Server');
const Incident = require('../models/Incident');

function computeMetrics(deployments = [], runs = [], servers = [], incidents = []) {
  const successfulDeployments = deployments.filter(d => d && d.status === 'successful').length;
  const passedRuns = runs.filter(r => r && r.status === 'success').length;
  return {
    totalDeployments: deployments.length,
    successfulDeployments,
    deploymentSuccessRate: deployments.length ? Math.round((successfulDeployments / deployments.length) * 100) : 0,
    totalPipelineRuns: runs.length,
    pipelinePassRate: runs.length ? Math.round((passedRuns / runs.length) * 100) : 0,
    onlineServers: servers.filter(s => s && s.status === 'ONLINE').length,
    totalServers: servers.length,
    openIncidents: incidents.filter(i => i && i.status !== 'CLOSED' && i.status !== 'RESOLVED').length
  };
}

exports.getReport = async (req, res, next) => {
  try {
    const [deployments, runs, servers, incidents] = await Promise.all([
      Deployment.find(),
      PipelineRun.find(),
      Server.find(),
      Incident.find()
    ]);

    const report = {
      generatedAt: new Date(),
      metrics: computeMetrics(deployments, runs, servers, incidents),
      recentDeployments: deployments.slice(-5),
      recentRuns: runs.slice(-5)
    };

    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};

exports._helpers = { computeMetrics };
