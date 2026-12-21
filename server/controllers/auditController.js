const AuditLog = require('../models/AuditLog');

exports.getAll = async (req, res, next) => {
  try {
    const query = req.query || {};
    const rawPage = Number(query.page);
    const rawLimit = Number(query.limit);
    const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 200) : 50;

    let logs = await AuditLog.find();
    if (!Array.isArray(logs)) logs = [];

    if (typeof query.action === 'string' && query.action.trim()) {
      const action = query.action.trim().toUpperCase();
      logs = logs.filter(l => String(l?.action || '').toUpperCase() === action);
    }
    if (typeof query.resource === 'string' && query.resource.trim()) {
      const resource = query.resource.trim().toLowerCase();
      logs = logs.filter(l => String(l?.resource || '').toLowerCase() === resource);
    }
    if (typeof query.status === 'string' && query.status.trim()) {
      const status = query.status.trim().toUpperCase();
      logs = logs.filter(l => String(l?.status || '').toUpperCase() === status);
    }
    if (typeof query.search === 'string' && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      logs = logs.filter(l =>
        String(l?.action || '').toLowerCase().includes(q) ||
        String(l?.resource || '').toLowerCase().includes(q) ||
        String(l?.userEmail || '').toLowerCase().includes(q)
      );
    }

    const total = logs.length;
    const start = (page - 1) * limit;
    const paged = logs.slice(start, start + limit);

    res.json({
      success: true,
      count: paged.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: paged
    });
  } catch (err) {
    next(err);
  }
};
