const createModel = require('./modelHelper');

const schemaDef = {
      deploymentNumber: { type: String, required: true, unique: true },
      project: { type: String, required: true },
      environment: { type: String, required: true },
      version: { type: String, required: true },
      status: { type: String, enum: ['pending', 'approved', 'running', 'successful', 'failed', 'cancelled', 'rolled_back'], default: 'pending' },
      approvalRequired: { type: Boolean, default: false },
      approvalStatus: { type: String, enum: ['not_required', 'pending', 'approved', 'rejected'], default: 'not_required' },
      approvedBy: { type: String, default: null },
      approvalComment: { type: String, default: '' },
      rollbackFrom: { type: String, default: null },
      triggerBy: { type: String, default: 'manual' },
      steps: [{
        name: { type: String },
        status: { type: String, enum: ['pending', 'running', 'success', 'failed'], default: 'pending' },
        durationSeconds: { type: Number, default: 0 }
      }],
      logs: [{ type: String }],
      startedAt: { type: Date, default: Date.now },
      completedAt: { type: Date }
    };

const Deployment = createModel('Deployment', schemaDef);
module.exports = Deployment;
