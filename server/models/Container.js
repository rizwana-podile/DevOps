const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      image: { type: String, required: true },
      tag: { type: String, default: 'latest' },
      server: { type: String, required: true },
      environment: { type: String, default: 'Production' },
      status: { type: String, enum: ['RUNNING', 'STOPPED', 'RESTARTING', 'EXITED'], default: 'RUNNING' },
      ports: [{ type: String }],
      cpuPercent: { type: Number, default: 5.2 },
      memoryUsageMB: { type: Number, default: 256 },
      memoryLimitMB: { type: Number, default: 1024 },
      command: { type: String, default: 'npm start' },
      restartPolicy: { type: String, default: 'unless-stopped' },
      startedAt: { type: Date, default: Date.now },
      logs: [{ type: String }]
    };

const Container = createModel('Container', schemaDef);
module.exports = Container;
