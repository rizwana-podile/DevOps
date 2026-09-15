const Environment = require('../models/Environment');
const { logAudit } = require('../middleware/audit');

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
    const env = await Environment.create(req.body);
    await logAudit(req, 'CREATE_ENVIRONMENT', 'Environment', env._id, 'SUCCESS', { name: env.name });
    res.status(201).json({ success: true, data: env });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const env = await Environment.findByIdAndUpdate(req.params.id, req.body);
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
    const updated = await Environment.findByIdAndUpdate(req.params.id, { isEnabled: !env.isEnabled });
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
