const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      project: { type: String, required: true },
      repository: { type: String, required: true },
      branch: { type: String, default: 'main' },
      trigger: { type: String, enum: ['manual', 'push', 'pull_request', 'schedule'], default: 'manual' },
      scheduleCron: { type: String, default: '0 0 * * *' },
      stages: [{
        id: { type: String },
        name: { type: String },
        command: { type: String },
        timeoutSeconds: { type: Number, default: 300 }
      }],
      variables: [{
        key: { type: String },
        value: { type: String },
        isSecret: { type: Boolean, default: false }
      }],
      isEnabled: { type: Boolean, default: true },
      totalRuns: { type: Number, default: 0 },
      successRate: { type: Number, default: 100 },
      lastRunAt: { type: Date },
      lastStatus: { type: String, default: 'pending' }
    };

const Pipeline = createModel('Pipeline', schemaDef);
module.exports = Pipeline;
