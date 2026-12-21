const Role = require('../models/Role');
const { logAudit } = require('../middleware/audit');

const PROTECTED_ROLES = ['SUPER ADMIN', 'ADMIN'];
const pickRoleFields = (body = {}) => {
  const allowed = ['name', 'description', 'permissions'];
  const payload = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      payload[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  }
  return payload;
};

exports.getAll = async (req, res, next) => {
  try {
    const items = await Role.find();
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Role.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Role not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const payload = pickRoleFields(req.body);
    if (!payload.name) {
      return res.status(400).json({ success: false, message: 'Role name is required' });
    }
    if (payload.permissions !== undefined && !Array.isArray(payload.permissions)) {
      return res.status(400).json({ success: false, message: 'Permissions must be an array' });
    }
    const item = await Role.create(payload);
    await logAudit(req, 'CREATE_ROLE', 'Role', item._id, 'SUCCESS');
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const payload = pickRoleFields(req.body);
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid role fields provided' });
    }
    if (payload.permissions !== undefined && !Array.isArray(payload.permissions)) {
      return res.status(400).json({ success: false, message: 'Permissions must be an array' });
    }
    const item = await Role.findByIdAndUpdate(req.params.id, payload);
    if (!item) return res.status(404).json({ success: false, message: 'Role not found' });
    await logAudit(req, 'UPDATE_ROLE', 'Role', req.params.id, 'SUCCESS');
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const existing = await Role.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Role not found' });
    if (PROTECTED_ROLES.includes(String(existing.name || '').toUpperCase())) {
      return res.status(403).json({ success: false, message: 'Protected system role cannot be deleted' });
    }
    await Role.findByIdAndDelete(req.params.id);
    await logAudit(req, 'DELETE_ROLE', 'Role', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Role deleted successfully' });
  } catch (err) {
    next(err);
  }
};
