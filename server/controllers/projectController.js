const Project = require('../models/Project');
const { logAudit } = require('../middleware/audit');

const PROJECT_FIELDS = ['name', 'slug', 'description', 'environment', 'owner', 'status', 'tags', 'repositoryUrl'];

function pickProjectFields(source) {
  const out = {};
  if (!source || typeof source !== 'object') return out;
  for (const field of PROJECT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      out[field] = typeof source[field] === 'string' ? source[field].trim() : source[field];
    }
  }
  return out;
}

exports.getAll = async (req, res, next) => {
  try {
    const items = await Project.find();
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Project.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Project not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const payload = pickProjectFields(req.body);
    if (!payload.name) {
      return res.status(400).json({ success: false, message: 'Project name is required' });
    }
    const item = await Project.create(payload);
    await logAudit(req, 'CREATE_PROJECT', 'Project', item._id, 'SUCCESS');
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const payload = pickProjectFields(req.body);
    if (Object.prototype.hasOwnProperty.call(payload, 'name') && !payload.name) {
      return res.status(400).json({ success: false, message: 'Project name cannot be empty' });
    }
    const item = await Project.findByIdAndUpdate(req.params.id, payload, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'Project not found' });
    await logAudit(req, 'UPDATE_PROJECT', 'Project', req.params.id, 'SUCCESS');
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await Project.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Project not found' });
    await logAudit(req, 'DELETE_PROJECT', 'Project', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Project deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports._helpers = { pickProjectFields };
