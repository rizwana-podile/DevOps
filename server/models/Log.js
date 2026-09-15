const createModel = require('./modelHelper');

const schemaDef = {
      service: { type: String, required: true },
      server: { type: String, default: 'srv-prod-01' },
      level: { type: String, enum: ['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL'], default: 'INFO' },
      message: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
      metadata: { type: Object, default: {} }
    };

const Log = createModel('Log', schemaDef);
module.exports = Log;
