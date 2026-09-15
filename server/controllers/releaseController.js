const Release = require('../models/Release');
const { logAudit } = require('../middleware/audit');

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
    const rel = await Release.create(req.body);
    await logAudit(req, 'CREATE_RELEASE', 'Release', rel._id, 'SUCCESS', { version: rel.version });
    res.status(201).json({ success: true, data: rel });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const rel = await Release.findByIdAndUpdate(req.params.id, req.body);
    await logAudit(req, 'UPDATE_RELEASE', 'Release', req.params.id, 'SUCCESS');
    res.json({ success: true, data: rel });
  } catch (err) {
    next(err);
  }
};

exports.approve = async (req, res, next) => {
  try {
    const rel = await Release.findByIdAndUpdate(req.params.id, { status: 'APPROVED', approvedBy: req.user ? req.user.username : 'Release Manager' });
    await logAudit(req, 'APPROVE_RELEASE', 'Release', req.params.id, 'SUCCESS');
    res.json({ success: true, data: rel });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await Release.findByIdAndDelete(req.params.id);
    await logAudit(req, 'DELETE_RELEASE', 'Release', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Release deleted' });
  } catch (err) {
    next(err);
  }
};
