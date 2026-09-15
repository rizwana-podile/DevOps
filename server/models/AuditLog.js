const createModel = require('./modelHelper');

const schemaDef = {
      user: { type: String, required: true },
      action: { type: String, required: true },
      resource: { type: String, required: true },
      resourceId: { type: String, default: '' },
      ipAddress: { type: String, default: '127.0.0.1' },
      userAgent: { type: String, default: 'DevOpsHub Web Client' },
      status: { type: String, enum: ['SUCCESS', 'FAILED', 'DENIED'], default: 'SUCCESS' },
      details: { type: Object, default: {} },
      timestamp: { type: Date, default: Date.now }
    };

const AuditLog = createModel('AuditLog', schemaDef);
module.exports = AuditLog;
