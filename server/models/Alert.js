const createModel = require('./modelHelper');

const schemaDef = {
      ruleName: { type: String, required: true },
      title: { type: String, required: true },
      message: { type: String, required: true },
      severity: { type: String, enum: ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'MEDIUM' },
      status: { type: String, enum: ['ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'], default: 'ACTIVE' },
      targetEntity: { type: String, default: 'System' },
      triggeredAt: { type: Date, default: Date.now },
      acknowledgedAt: { type: Date },
      acknowledgedBy: { type: String },
      resolvedAt: { type: Date },
      resolvedBy: { type: String }
    };

const Alert = createModel('Alert', schemaDef);
module.exports = Alert;
