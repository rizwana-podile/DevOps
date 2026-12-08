const Environment = require('../models/Environment');
const { logAudit } = require('../middleware/audit');

const ENVIRONMENT_FIELDS = ['name', 'slug', 'type', 'description', 'isEnabled', 'region', 'variables', 'projectId'];

function pickEnvironmentFields(source) {
  const out = {};
  if (!source || typeof source !== 'object') return out;
  for (const field of ENVIRONMENT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      out[field] = typeof source[field] === 'string' ? source[field].trim() : source[field];
    }
  }
  return out;
}

exports.getAll = async (req, res, next) => {
  try {
    const envs = await Environment.find();
    res.json({ success: true, count: envs.length, data: envs });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const env = await Environment.findById(req.params.id);
    if (!env) return res.status(404).json({ success: false, message: 'Environment not found' });
    res.json({ success: true, data: env });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const payload = pickEnvironmentFields(req.body);
    if (!payload.name) {
      return res.status(400).json({ success: false, message: 'Environment name is required' });
    }
    const env = await Environment.create(payload);
    await logAudit(req, 'CREATE_ENVIRONMENT', 'Environment', env._id, 'SUCCESS', { name: env.name });
    res.status(201).json({ success: true, data: env });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const payload = pickEnvironmentFields(req.body);
    if (Object.prototype.hasOwnProperty.call(payload, 'name') && !payload.name) {
      return res.status(400).json({ success: false, message: 'Environment name cannot be empty' });
    }
    const env = await Environment.findByIdAndUpdate(req.params.id, payload, { new: true });
    if (!env) return res.status(404).json({ success: false, message: 'Environment not found' });
    await logAudit(req, 'UPDATE_ENVIRONMENT', 'Environment', req.params.id, 'SUCCESS');
    res.json({ success: true, data: env });
  } catch (err) {
    next(err);
  }
};

exports.toggleEnable = async (req, res, next) => {
  try {
    const env = await Environment.findById(req.params.id);
    if (!env) return res.status(404).json({ success: false, message: 'Environment not found' });
    const updated = await Environment.findByIdAndUpdate(
      req.params.id,
      { isEnabled: !env.isEnabled },
      { new: true }
    );
    await logAudit(req, 'TOGGLE_ENVIRONMENT', 'Environment', req.params.id, 'SUCCESS', { isEnabled: !env.isEnabled });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const env = await Environment.findByIdAndDelete(req.params.id);
    if (!env) return res.status(404).json({ success: false, message: 'Environment not found' });
    await logAudit(req, 'DELETE_ENVIRONMENT', 'Environment', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Environment deleted' });
  } catch (err) {
    next(err);
  }
};

exports._helpers = { pickEnvironmentFields };
