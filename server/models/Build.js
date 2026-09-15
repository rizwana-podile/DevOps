const createModel = require('./modelHelper');

const schemaDef = {
      buildNumber: { type: String, required: true, unique: true },
      pipelineId: { type: String, required: true },
      pipelineName: { type: String, required: true },
      projectName: { type: String, required: true },
      branch: { type: String, default: 'main' },
      commitHash: { type: String },
      commitMessage: { type: String },
      author: { type: String },
      status: { type: String, enum: ['running', 'success', 'failed', 'cancelled'], default: 'running' },
      durationSeconds: { type: Number, default: 0 },
      artifacts: [{
        name: { type: String },
        size: { type: String },
        type: { type: String }
      }],
      testSummary: {
        total: { type: Number, default: 0 },
        passed: { type: Number, default: 0 },
        failed: { type: Number, default: 0 },
        skipped: { type: Number, default: 0 },
        coveragePercent: { type: Number, default: 0 }
      },
      logs: [{ type: String }],
      startedAt: { type: Date, default: Date.now },
      finishedAt: { type: Date }
    };

const Build = createModel('Build', schemaDef);
module.exports = Build;
