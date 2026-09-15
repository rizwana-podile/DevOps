const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true, unique: true },
      provider: { type: String, default: 'AWS EKS' },
      region: { type: String, default: 'us-east-1' },
      version: { type: String, default: 'v1.29.3' },
      status: { type: String, enum: ['READY', 'PROVISIONING', 'UPGRADING', 'ERROR'], default: 'READY' },
      nodesCount: { type: Number, default: 6 },
      podsCount: { type: Number, default: 42 },
      cpuCoresTotal: { type: Number, default: 48 },
      memoryGBTotal: { type: Number, default: 192 },
      endpoint: { type: String, default: 'https://k8s-prod.devopshub.internal:6443' }
    };

const Cluster = createModel('Cluster', schemaDef);
module.exports = Cluster;
