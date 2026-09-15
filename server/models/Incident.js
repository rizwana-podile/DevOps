const createModel = require('./modelHelper');

const schemaDef = {
      incidentNumber: { type: String, required: true, unique: true },
      title: { type: String, required: true },
      description: { type: String, default: '' },
      severity: { type: String, enum: ['SEV1-CRITICAL', 'SEV2-HIGH', 'SEV3-MEDIUM', 'SEV4-LOW'], default: 'SEV2-HIGH' },
      status: { type: String, enum: ['OPEN', 'INVESTIGATING', 'MITIGATING', 'RESOLVED', 'CLOSED'], default: 'OPEN' },
      assignee: { type: String, default: 'DevOps On-Call' },
      reporter: { type: String, default: 'Monitoring Bot' },
      affectedService: { type: String, default: 'Production API Gateway' },
      timeline: [{
        time: { type: Date, default: Date.now },
        title: { type: String },
        description: { type: String },
        user: { type: String }
      }],
      comments: [{
        user: { type: String },
        text: { type: String },
        createdAt: { type: Date, default: Date.now }
      }],
      resolvedAt: { type: Date }
    };

const Incident = createModel('Incident', schemaDef);
module.exports = Incident;
