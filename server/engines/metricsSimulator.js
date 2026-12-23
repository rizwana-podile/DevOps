const crypto = require('crypto');

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const formatUtcHHMM = (date) => {
  const h = String(date.getUTCHours()).padStart(2, '0');
  const m = String(date.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
};

const randomFraction = () => crypto.randomInt(0, 10000) / 10000;

class MetricsSimulator {
  static getLiveMetrics({ points = 13, stepMinutes = 5, now = new Date() } = {}) {
    const safePoints = Number.isInteger(points) ? clamp(points, 1, 144) : 13;
    const safeStep = Number.isFinite(stepMinutes) && stepMinutes > 0 ? clamp(stepMinutes, 1, 60) : 5;
    const baseTime = now instanceof Date && !Number.isNaN(now.getTime()) ? now.getTime() : Date.now();

    const timeLabels = [];
    const cpuSeries = [];
    const memorySeries = [];
    const networkSeries = [];
    const requestSeries = [];

    for (let i = safePoints - 1; i >= 0; i--) {
      const d = new Date(baseTime - i * safeStep * 60000);
      timeLabels.push(formatUtcHHMM(d));

      const baseCpu = clamp(35 + Math.sin(i * 0.8) * 15 + randomFraction() * 8, 0, 100);
      const baseMem = clamp(55 + Math.cos(i * 0.5) * 8 + randomFraction() * 5, 0, 100);
      const baseNet = Math.max(0, 120 + randomFraction() * 60);
      const baseReq = 1400 + crypto.randomInt(0, 400);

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
