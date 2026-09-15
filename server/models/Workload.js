const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      cluster: { type: String, default: 'prod-cluster-01' },
      namespace: { type: String, default: 'production' },
      type: { type: String, enum: ['Deployment', 'Pod', 'Service', 'ConfigMap', 'Secret', 'DaemonSet'], default: 'Deployment' },
      replicas: { type: Number, default: 3 },
      availableReplicas: { type: Number, default: 3 },
      image: { type: String, default: 'devopshub/api:v1.2.0' },
      status: { type: String, enum: ['RUNNING', 'PENDING', 'CRASH_LOOP', 'SCALING'], default: 'RUNNING' },
      cpuRequest: { type: String, default: '500m' },
      memoryRequest: { type: String, default: '512Mi' },
      events: [{
        type: { type: String },
        reason: { type: String },
        message: { type: String },
        timestamp: { type: Date, default: Date.now }
      }],
      logs: [{ type: String }]
    };

const Workload = createModel('Workload', schemaDef);
module.exports = Workload;
