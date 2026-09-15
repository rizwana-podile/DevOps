const AuditLog = require('../models/AuditLog');

exports.getAll = async (req, res, next) => {
  try {
    const logs = await AuditLog.find();
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    next(err);
  }
};
