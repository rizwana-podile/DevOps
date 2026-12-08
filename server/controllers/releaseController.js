const Release = require('../models/Release');
const { logAudit } = require('../middleware/audit');

const RELEASE_FIELDS = ['version', 'name', 'description', 'projectId', 'environment', 'changelog', 'artifacts'];
const NON_APPROVABLE_STATES = new Set(['APPROVED', 'DEPLOYED', 'CANCELLED']);

function pickReleaseFields(source) {
  const out = {};
  if (!source || typeof source !== 'object') return out;
  for (const field of RELEASE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      out[field] = typeof source[field] === 'string' ? source[field].trim() : source[field];
    }
  }
  return out;
}

exports.getAll = async (req, res, next) => {
  try {
    const items = await Release.find();
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const payload = pickReleaseFields(req.body);
    if (!payload.version) {
      return res.status(400).json({ success: false, message: 'Release version is required' });
    }
    const rel = await Release.create(payload);
    await logAudit(req, 'CREATE_RELEASE', 'Release', rel._id, 'SUCCESS', { version: rel.version });
    res.status(201).json({ success: true, data: rel });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const payload = pickReleaseFields(req.body);
    if (Object.prototype.hasOwnProperty.call(payload, 'version') && !payload.version) {
      return res.status(400).json({ success: false, message: 'Release version cannot be empty' });
    }
    const rel = await Release.findByIdAndUpdate(req.params.id, payload, { new: true });
    if (!rel) return res.status(404).json({ success: false, message: 'Release not found' });
    await logAudit(req, 'UPDATE_RELEASE', 'Release', req.params.id, 'SUCCESS');
    res.json({ success: true, data: rel });
  } catch (err) {
    next(err);
  }
};

exports.approve = async (req, res, next) => {
  try {
    const existing = await Release.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Release not found' });
    if (NON_APPROVABLE_STATES.has(String(existing.status || '').toUpperCase())) {
      return res.status(409).json({
        success: false,
        message: `Cannot approve release in status '${existing.status}'`
      });
    }

    const rel = await Release.findByIdAndUpdate(
      req.params.id,
      { status: 'APPROVED', approvedBy: req.user ? req.user.username : 'Release Manager' },
      { new: true }
    );
    await logAudit(req, 'APPROVE_RELEASE', 'Release', req.params.id, 'SUCCESS');
    res.json({ success: true, data: rel });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const deleted = await Release.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Release not found' });
    await logAudit(req, 'DELETE_RELEASE', 'Release', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Release deleted' });
  } catch (err) {
    next(err);
  }
};

exports._helpers = { pickReleaseFields, NON_APPROVABLE_STATES };
