const Metric = require('../models/Metric');
const Alert = require('../models/Alert');
const AlertRule = require('../models/AlertRule');

class MetricsSimulator {
  static getLiveMetrics() {
    const now = new Date();
    const timeLabels = [];
    const cpuSeries = [];
    const memorySeries = [];
    const networkSeries = [];
    const requestSeries = [];

    for (let i = 12; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 5 * 60000);
      const timeStr = d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
      timeLabels.push(timeStr);

      const baseCpu = 35 + Math.sin(i * 0.8) * 15 + Math.random() * 8;
      const baseMem = 55 + Math.cos(i * 0.5) * 8 + Math.random() * 5;
      const baseNet = 120 + Math.random() * 60;
      const baseReq = 1400 + Math.floor(Math.random() * 400);

      cpuSeries.push(Math.round(baseCpu * 10) / 10);
      memorySeries.push(Math.round(baseMem * 10) / 10);
      networkSeries.push(Math.round(baseNet * 10) / 10);
      requestSeries.push(baseReq);
    }

    return {
      timestamps: timeLabels,
      cpu: cpuSeries,
      memory: memorySeries,
      network: networkSeries,
      requests: requestSeries,
      summary: {
        avgCpu: Math.round(cpuSeries.reduce((a, b) => a + b, 0) / cpuSeries.length),
        avgMem: Math.round(memorySeries.reduce((a, b) => a + b, 0) / memorySeries.length),
        peakRps: Math.max(...requestSeries),
        errorRate: 0.04
      }
    };
  }
}

module.exports = MetricsSimulator;
