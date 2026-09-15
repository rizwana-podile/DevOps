const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      description: { type: String, default: '' },
      metricType: { type: String, default: 'CPU' },
      condition: { type: String, enum: ['GT', 'LT', 'EQ'], default: 'GT' },
      threshold: { type: Number, default: 85 },
      severity: { type: String, enum: ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'HIGH' },
      isEnabled: { type: Boolean, default: true },
      notificationChannels: [{ type: String }]
    };

const AlertRule = createModel('AlertRule', schemaDef);
module.exports = AlertRule;
