const Build = require('../models/Build');
const { logAudit } = require('../middleware/audit');

const TERMINAL_BUILD_STATES = new Set(['completed', 'success', 'failed', 'cancelled']);

function sanitizeArtifactFilename(buildNumber) {
  const safe = String(buildNumber || 'unknown').replace(/[^a-zA-Z0-9._-]/g, '_');
  return `artifact-${safe}.txt`;
}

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
    const existing = await Build.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Build not found' });
    }
    if (TERMINAL_BUILD_STATES.has(String(existing.status || '').toLowerCase())) {
      return res.status(409).json({
        success: false,
        message: `Cannot cancel build in terminal status '${existing.status}'`
      });
    }

    const build = await Build.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled', finishedAt: new Date() },
      { new: true }
    );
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

    const source = typeof build.toObject === 'function' ? build.toObject() : { ...build };
    delete source._id;
    delete source.createdAt;
    delete source.updatedAt;

    const retried = await Build.create({
      ...source,
      buildNumber: `${source.buildNumber || 'build'}-R`,
      status: 'running',
      startedAt: new Date(),
      finishedAt: null
    });
    await logAudit(req, 'RETRY_BUILD', 'Build', retried._id, 'SUCCESS');
    res.status(201).json({ success: true, data: retried });
  } catch (err) {
    next(err);
  }
};

exports.downloadArtifact = async (req, res, next) => {
  try {
    const build = await Build.findById(req.params.id);
    if (!build) return res.status(404).json({ success: false, message: 'Build not found' });
    const filename = sanitizeArtifactFilename(build.buildNumber);
    const content = `DevOpsHub Build Artifact Manifest\nBuild: ${build.buildNumber}\nGenerated: ${new Date().toISOString()}`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  } catch (err) {
    next(err);
  }
};

exports._helpers = { sanitizeArtifactFilename, TERMINAL_BUILD_STATES };
