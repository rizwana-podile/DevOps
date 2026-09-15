const MetricsSimulator = require('../engines/metricsSimulator');
const Log = require('../models/Log');

exports.getMetrics = (req, res) => {
  const metrics = MetricsSimulator.getLiveMetrics();
  res.json({ success: true, data: metrics });
};

exports.getLogs = async (req, res, next) => {
  try {
    const { level, service, search } = req.query;
    let logs = await Log.find();
    if (level) logs = logs.filter(l => l.level === level);
    if (service) logs = logs.filter(l => l.service === service);
    if (search) {
      const q = search.toLowerCase();
      logs = logs.filter(l => l.message && l.message.toLowerCase().includes(q));
    }
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    next(err);
  }
};

exports.createLog = async (req, res, next) => {
  try {
    const log = await Log.create(req.body);
    res.status(201).json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
};
