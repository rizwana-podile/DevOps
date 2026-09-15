const AuditLog = require('../models/AuditLog');

const logAudit = async (req, action, resource, resourceId = '', status = 'SUCCESS', details = {}) => {
  try {
    const user = req && req.user ? req.user.username : 'system';
    const ipAddress = (req && req.headers && req.headers['x-forwarded-for']) || (req && req.socket && req.socket.remoteAddress) || '127.0.0.1';
    const userAgent = (req && req.headers && req.headers['user-agent']) || 'DevOpsHub';
    
    await AuditLog.create({
      user,
      action,
      resource,
      resourceId: String(resourceId),
      ipAddress: String(ipAddress),
      userAgent: String(userAgent),
      status,
      details,
      timestamp: new Date()
    });
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
};

module.exports = { logAudit };
