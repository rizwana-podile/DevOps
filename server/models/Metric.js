const createModel = require('./modelHelper');

const schemaDef = {
      entityType: { type: String, required: true },
      entityId: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
      cpu: { type: Number, default: 0 },
      memory: { type: Number, default: 0 },
      disk: { type: Number, default: 0 },
      networkIn: { type: Number, default: 0 },
      networkOut: { type: Number, default: 0 },
      requestCount: { type: Number, default: 0 },
      errorRate: { type: Number, default: 0 },
      responseTime: { type: Number, default: 0 }
    };

const Metric = createModel('Metric', schemaDef);
module.exports = Metric;
