const Deployment = require('../models/Deployment');
const DeploymentEngine = require('../engines/deploymentEngine');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const deployments = await Deployment.find();
    res.json({ success: true, count: deployments.length, data: deployments });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const dep = await Deployment.findById(req.params.id);
    if (!dep) return res.status(404).json({ success: false, message: 'Deployment not found' });
    res.json({ success: true, data: dep });
  } catch (err) {
    next(err);
  }
};

exports.trigger = async (req, res, next) => {
  try {
    const { project, environment, version } = req.body;
    if (!project || typeof project !== 'string' || !project.trim() || !environment || typeof environment !== 'string' || !environment.trim() || !version || typeof version !== 'string' || !version.trim()) {
      return res.status(400).json({ success: false, message: 'project, environment, and version are required' });
    }
    const author = req.user ? req.user.username : 'DevOps Admin';
    const dep = await DeploymentEngine.trigger({
      project: project.trim(),
      environment: environment.trim(),
      version: version.trim(),
      triggerBy: author
    });
    await logAudit(req, 'TRIGGER_DEPLOYMENT', 'Deployment', dep._id, 'SUCCESS', { project, environment, version });
    res.status(201).json({ success: true, data: dep });
  } catch (err) {
    next(err);
  }
};

exports.approve = async (req, res, next) => {
  try {
    const { comment = 'Approved for deployment' } = req.body;
    const author = req.user ? req.user.username : 'Release Manager';
    const dep = await DeploymentEngine.approve(req.params.id, author, comment);
    await logAudit(req, 'APPROVE_DEPLOYMENT', 'Deployment', req.params.id, 'SUCCESS', { comment });
    res.json({ success: true, message: 'Deployment approved and initiated', data: dep });
  } catch (err) {
    next(err);
  }
};

exports.reject = async (req, res, next) => {
  try {
    const { comment = 'Deployment rejected' } = req.body;
    const author = req.user ? req.user.username : 'Release Manager';
    const dep = await DeploymentEngine.reject(req.params.id, author, comment);
    await logAudit(req, 'REJECT_DEPLOYMENT', 'Deployment', req.params.id, 'SUCCESS', { comment });
    res.json({ success: true, message: 'Deployment rejected', data: dep });
  } catch (err) {
    next(err);
  }
};

exports.rollback = async (req, res, next) => {
  try {
    const author = req.user ? req.user.username : 'DevOps Admin';
    const dep = await DeploymentEngine.rollback(req.params.id, author);
    await logAudit(req, 'ROLLBACK_DEPLOYMENT', 'Deployment', dep._id, 'SUCCESS', { rollbackFrom: req.params.id });
    res.json({ success: true, message: 'Rollback initiated', data: dep });
  } catch (err) {
    next(err);
  }
};
