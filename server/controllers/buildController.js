const Build = require('../models/Build');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const builds = await Build.find();
    res.json({ success: true, count: builds.length, data: builds });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const build = await Build.findById(req.params.id);
    if (!build) return res.status(404).json({ success: false, message: 'Build not found' });
    res.json({ success: true, data: build });
  } catch (err) {
    next(err);
  }
};

exports.cancel = async (req, res, next) => {
  try {
    const build = await Build.findByIdAndUpdate(req.params.id, { status: 'cancelled', finishedAt: new Date() });
    await logAudit(req, 'CANCEL_BUILD', 'Build', req.params.id, 'SUCCESS');
    res.json({ success: true, data: build });
  } catch (err) {
    next(err);
  }
};

exports.retry = async (req, res, next) => {
  try {
    const build = await Build.findById(req.params.id);
    if (!build) return res.status(404).json({ success: false, message: 'Build not found' });
    const retried = await Build.create({
      ...build,
      _id: undefined,
      buildNumber: build.buildNumber + '-R',
      status: 'running',
      startedAt: new Date(),
      finishedAt: null
    });
    await logAudit(req, 'RETRY_BUILD', 'Build', retried._id, 'SUCCESS');
    res.json({ success: true, data: retried });
  } catch (err) {
    next(err);
  }
};

exports.downloadArtifact = async (req, res, next) => {
  try {
    const build = await Build.findById(req.params.id);
    if (!build) return res.status(404).json({ success: false, message: 'Build not found' });
    const content = 'DevOpsHub Build Artifact Manifest\nBuild: ' + build.buildNumber + '\nGenerated: ' + new Date().toISOString();
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="artifact-' + build.buildNumber + '.txt"');
    res.send(content);
  } catch (err) {
    next(err);
  }
};
