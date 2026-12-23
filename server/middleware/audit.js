const AuditLog = require('../models/AuditLog');

const SENSITIVE_KEY_PATTERN = /password|passwd|secret|token|apikey|api_key|authorization|cookie|hashedkey|encryptedvalue|privatekey/i;
const MAX_FIELD_LEN = 256;
const MAX_DEPTH = 4;

const extractClientIp = (req) => {
  const fwd = req && req.headers && req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  if (Array.isArray(fwd) && typeof fwd[0] === 'string' && fwd[0].trim()) {
    return fwd[0].split(',')[0].trim().slice(0, 64);
  }
  const sock = req && req.socket && req.socket.remoteAddress;
  return typeof sock === 'string' && sock.trim() ? sock.trim().slice(0, 64) : '127.0.0.1';
};

const redactDetails = (value, depth = 0, seen = new WeakSet()) => {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (depth >= MAX_DEPTH) return '[Truncated]';
  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => redactDetails(item, depth + 1, seen));
  }

  const out = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redactDetails(val, depth + 1, seen);
    }
  }
  return out;
};

const logAudit = async (req, action, resource, resourceId = '', status = 'SUCCESS', details = {}) => {
  try {
    const user = req && req.user && req.user.username ? String(req.user.username).slice(0, 128) : 'system';
    const ipAddress = extractClientIp(req);
    const rawAgent = req && req.headers && req.headers['user-agent'];
    const userAgent = typeof rawAgent === 'string' && rawAgent.trim() ? rawAgent.trim().slice(0, MAX_FIELD_LEN) : 'DevOpsHub';
    const safeResourceId = resourceId === null || resourceId === undefined ? '' : String(resourceId).slice(0, MAX_FIELD_LEN);
    const safeDetails = redactDetails(details && typeof details === 'object' ? details : {});

    await AuditLog.create({
      user,
      action: String(action || 'UNKNOWN').slice(0, 128),
      resource: String(resource || 'UNKNOWN').slice(0, 128),
      resourceId: safeResourceId,
      ipAddress,
      userAgent,
      status: String(status || 'SUCCESS').slice(0, 32),
      details: safeDetails,
      timestamp: new Date()
    });
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
};

module.exports = { logAudit, extractClientIp, redactDetails };
