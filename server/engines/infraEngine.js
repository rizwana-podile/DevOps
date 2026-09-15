const Server = require('../models/Server');
const Container = require('../models/Container');

class InfraEngine {
  static async startServer(id) {
    return await Server.findByIdAndUpdate(id, {
      status: 'ONLINE',
      lastHeartbeat: new Date()
    });
  }

  static async stopServer(id) {
    return await Server.findByIdAndUpdate(id, {
      status: 'OFFLINE',
      cpuUsage: 0,
      memoryUsage: 0
    });
  }

  static async restartServer(id) {
    await Server.findByIdAndUpdate(id, { status: 'MAINTENANCE' });
    setTimeout(async () => {
      await Server.findByIdAndUpdate(id, {
        status: 'ONLINE',
        lastHeartbeat: new Date(),
        uptimeHours: 1
      });
    }, 1500);
    return await Server.findById(id);
  }

  static async startContainer(id) {
    return await Container.findByIdAndUpdate(id, {
      status: 'RUNNING',
      startedAt: new Date()
    });
  }

  static async stopContainer(id) {
    return await Container.findByIdAndUpdate(id, {
      status: 'STOPPED',
      cpuPercent: 0,
      memoryUsageMB: 0
    });
  }

  static async restartContainer(id) {
    await Container.findByIdAndUpdate(id, { status: 'RESTARTING' });
    setTimeout(async () => {
      await Container.findByIdAndUpdate(id, {
        status: 'RUNNING',
        startedAt: new Date(),
        cpuPercent: 4.8,
        memoryUsageMB: 256
      });
    }, 1200);
    return await Container.findById(id);
  }
}

module.exports = InfraEngine;
