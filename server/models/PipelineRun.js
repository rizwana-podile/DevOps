const createModel = require('./modelHelper');

const schemaDef = {
      pipelineId: { type: String, required: true },
      pipelineName: { type: String, required: true },
      projectName: { type: String, required: true },
      runNumber: { type: Number, required: true },
      trigger: { type: String, default: 'manual' },
      branch: { type: String, default: 'main' },
      commitHash: { type: String },
      commitMessage: { type: String },
      author: { type: String },
      status: { type: String, enum: ['pending', 'running', 'success', 'failed', 'cancelled'], default: 'pending' },
      stages: [{
        id: { type: String },
        name: { type: String },
        status: { type: String, enum: ['pending', 'running', 'success', 'failed', 'cancelled'], default: 'pending' },
        durationSeconds: { type: Number, default: 0 },
        logs: [{ type: String }],
        startedAt: { type: Date },
        finishedAt: { type: Date }
      }],
      artifacts: [{
        name: { type: String },
        sizeBytes: { type: Number },
        downloadUrl: { type: String }
      }],
      durationSeconds: { type: Number, default: 0 },
      startedAt: { type: Date, default: Date.now },
      finishedAt: { type: Date }
    };

const PipelineRun = createModel('PipelineRun', schemaDef);
module.exports = PipelineRun;
