const Role = require('../models/Role');
const { logAudit } = require('../middleware/audit');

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
    const item = await Role.create(req.body);
    await logAudit(req, 'CREATE_ROLE', 'Role', item._id, 'SUCCESS');
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const item = await Role.findByIdAndUpdate(req.params.id, req.body);
    if (!item) return res.status(404).json({ success: false, message: 'Role not found' });
    await logAudit(req, 'UPDATE_ROLE', 'Role', req.params.id, 'SUCCESS');
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await Role.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Role not found' });
    await logAudit(req, 'DELETE_ROLE', 'Role', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Role deleted successfully' });
  } catch (err) {
    next(err);
  }
};
