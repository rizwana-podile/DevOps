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
    const updated = await Server.findByIdAndUpdate(id, { status: 'MAINTENANCE' });
    if (!updated) return null;
    const timer = setTimeout(async () => {
      try {
        await Server.findByIdAndUpdate(id, {
          status: 'ONLINE',
          lastHeartbeat: new Date(),
          uptimeHours: 1
        });
      } catch (err) {
        console.error('Server restart completion failed:', err.message);
      }
    }, 1500);
    if (typeof timer.unref === 'function') timer.unref();
    return updated;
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
    const updated = await Container.findByIdAndUpdate(id, { status: 'RESTARTING' });
    if (!updated) return null;
    const timer = setTimeout(async () => {
      try {
        await Container.findByIdAndUpdate(id, {
          status: 'RUNNING',
          startedAt: new Date(),
          cpuPercent: 4.8,
          memoryUsageMB: 256
        });
      } catch (err) {
        console.error('Container restart completion failed:', err.message);
      }
    }, 1200);
    if (typeof timer.unref === 'function') timer.unref();
    return updated;
  }
}

module.exports = InfraEngine;
