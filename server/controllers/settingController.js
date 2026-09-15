const Setting = require('../models/Setting');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const items = await Setting.find();
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Setting.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Setting not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const item = await Setting.create(req.body);
    await logAudit(req, 'CREATE_SETTING', 'Setting', item._id, 'SUCCESS');
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const item = await Setting.findByIdAndUpdate(req.params.id, req.body);
    if (!item) return res.status(404).json({ success: false, message: 'Setting not found' });
    await logAudit(req, 'UPDATE_SETTING', 'Setting', req.params.id, 'SUCCESS');
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await Setting.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Setting not found' });
    await logAudit(req, 'DELETE_SETTING', 'Setting', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Setting deleted successfully' });
  } catch (err) {
    next(err);
  }
};
