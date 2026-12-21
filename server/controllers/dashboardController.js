const User = require('../models/User');
const Project = require('../models/Project');
const Repository = require('../models/Repository');
const Pipeline = require('../models/Pipeline');
const PipelineRun = require('../models/PipelineRun');
const Build = require('../models/Build');
const Deployment = require('../models/Deployment');
const Server = require('../models/Server');
const Container = require('../models/Container');
const Cluster = require('../models/Cluster');
const Workload = require('../models/Workload');
const Alert = require('../models/Alert');
const Incident = require('../models/Incident');
const Release = require('../models/Release');
const MetricsSimulator = require('../engines/metricsSimulator');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const role = (req.query && typeof req.query.role === 'string' && req.query.role.trim())
      ? req.query.role.trim()
      : (req.user ? req.user.role : 'SUPER ADMIN');

    const [
      users, projects, repos, pipelines, runs, builds, deployments,
      servers, containers, clusters, workloads, alerts, incidents, releases
    ] = await Promise.all([
      User.find(), Project.find(), Repository.find(), Pipeline.find(),
      PipelineRun.find(), Build.find(), Deployment.find(), Server.find(),
      Container.find(), Cluster.find(), Workload.find(), Alert.find(),
      Incident.find(), Release.find()
    ]);

    const metrics = MetricsSimulator.getLiveMetrics();
    const successfulBuilds = builds.filter(b => b.status === 'success').length;
    const failedBuilds = builds.filter(b => b.status === 'failed').length;
    const completedBuilds = successfulBuilds + failedBuilds;
    const qualityScore = completedBuilds > 0
      ? Math.round((successfulBuilds / completedBuilds) * 1000) / 10
      : 0;

    // 1. Super Admin Dashboard stats
    const superAdminData = {
      totalUsers: users.length,
      activeUsers: users.filter(u => u.status === 'active').length,
      projectsCount: projects.length,
      reposCount: repos.length,
      pipelinesCount: pipelines.length,
      successfulBuilds,
      failedBuilds,
      activeDeployments: deployments.filter(d => d.status === 'running').length,
      serversTotal: servers.length,
      serversOnline: servers.filter(s => s.status === 'ONLINE').length,
      containersTotal: containers.length,
      containersRunning: containers.filter(c => c.status === 'RUNNING').length,
      clustersCount: clusters.length,
      workloadsCount: workloads.length,
      criticalAlerts: alerts.filter(a => a.severity === 'CRITICAL' && a.status === 'ACTIVE').length,
      openIncidents: incidents.filter(i => i.status !== 'CLOSED' && i.status !== 'RESOLVED').length,
      metrics
    };

    // 2. DevOps Engineer Dashboard stats
    const devopsEngineerData = {
      runningPipelines: runs.filter(r => r.status === 'running').length,
      recentBuilds: builds.slice(-6),
      deploymentSuccessCount: deployments.filter(d => d.status === 'successful').length,
      failedDeployments: deployments.filter(d => d.status === 'failed').length,
      pendingApprovals: deployments.filter(d => d.approvalStatus === 'pending').length,
      serversHealth: servers.length > 0
        ? Math.round((servers.filter(s => s.status === 'ONLINE').length / servers.length) * 100)
        : 0,
      activeAlertsCount: alerts.filter(a => a.status === 'ACTIVE').length,
      metrics
    };

    // 3. Developer Dashboard stats
    const developerData = {
      assignedProjects: projects.slice(0, 4),
      repositories: repos,
      recentCommits: repos.flatMap(r => (Array.isArray(r?.commits) ? r.commits : []).map(c => ({ ...c, repoName: r.name }))).slice(0, 8),
      recentPullRequests: repos.flatMap(r => (Array.isArray(r?.pullRequests) ? r.pullRequests : []).map(pr => ({ ...pr, repoName: r.name }))).slice(0, 6),
      buildHistory: builds.slice(-5),
      qualityScore
    };

    // 4. Release / Operations Dashboard stats
    const releaseOpsData = {
      activeReleases: releases,
      productionDeployments: deployments.filter(d => d.environment === 'Production'),
      pendingApprovals: deployments.filter(d => d.approvalStatus === 'pending'),
      successRate: deployments.length > 0
        ? Math.round((deployments.filter(d => d.status === 'successful').length / deployments.length) * 100)
        : 0,
      rollbacksCount: deployments.filter(d => d.rollbackFrom || d.status === 'rolled_back').length,
      incidents: incidents.filter(i => i.status !== 'CLOSED')
    };

    res.json({
      success: true,
      role,
      data: {
        superAdmin: superAdminData,
        devopsEngineer: devopsEngineerData,
        developer: developerData,
        releaseOps: releaseOpsData
      }
    });
  } catch (err) {
    next(err);
  }
};
