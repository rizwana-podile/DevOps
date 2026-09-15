const Team = require('../models/Team');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const items = await Team.find();
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Team.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Team not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const item = await Team.create(req.body);
    await logAudit(req, 'CREATE_TEAM', 'Team', item._id, 'SUCCESS');
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const item = await Team.findByIdAndUpdate(req.params.id, req.body);
    if (!item) return res.status(404).json({ success: false, message: 'Team not found' });
    await logAudit(req, 'UPDATE_TEAM', 'Team', req.params.id, 'SUCCESS');
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await Team.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Team not found' });
    await logAudit(req, 'DELETE_TEAM', 'Team', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Team deleted successfully' });
  } catch (err) {
    next(err);
  }
};
