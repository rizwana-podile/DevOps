const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true, unique: true },
      displayName: { type: String, required: true },
      description: { type: String, default: '' },
      isProduction: { type: Boolean, default: false },
      requiresApproval: { type: Boolean, default: false },
      approverRoles: [{ type: String }],
      isEnabled: { type: Boolean, default: true },
      healthStatus: { type: String, enum: ['healthy', 'warning', 'degraded', 'down'], default: 'healthy' },
      activeVersion: { type: String, default: 'v1.0.0' },
      serversCount: { type: Number, default: 2 },
      envVars: [{
        key: { type: String },
        value: { type: String },
        isSecret: { type: Boolean, default: false }
      }]
    };

const Environment = createModel('Environment', schemaDef);
module.exports = Environment;
