const createModel = require('./modelHelper');

const schemaDef = {
      hostname: { type: String, required: true, unique: true },
      ipAddress: { type: String, required: true },
      os: { type: String, default: 'Ubuntu 22.04 LTS' },
      environment: { type: String, default: 'Production' },
      region: { type: String, default: 'us-east-1' },
      status: { type: String, enum: ['ONLINE', 'OFFLINE', 'WARNING', 'MAINTENANCE'], default: 'ONLINE' },
      cpuCores: { type: Number, default: 8 },
      memoryGB: { type: Number, default: 32 },
      storageGB: { type: Number, default: 500 },
      cpuUsage: { type: Number, default: 25 },
      memoryUsage: { type: Number, default: 45 },
      diskUsage: { type: Number, default: 38 },
      uptimeHours: { type: Number, default: 480 },
      lastHeartbeat: { type: Date, default: Date.now },
      agentVersion: { type: String, default: 'agy-node-v2.4.1' },
      tags: [{ type: String }]
    };

const Server = createModel('Server', schemaDef);
module.exports = Server;
