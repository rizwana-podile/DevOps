const MetricsSimulator = require('../engines/metricsSimulator');
const Log = require('../models/Log');

const ALLOWED_LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'];

exports.getMetrics = (req, res) => {
  const metrics = MetricsSimulator.getLiveMetrics();
  res.json({ success: true, data: metrics });
};

exports.getLogs = async (req, res, next) => {
  try {
    const query = req.query || {};
    let levelFilter = null;
    if (typeof query.level === 'string' && query.level.trim()) {
      levelFilter = query.level.trim().toUpperCase();
      if (!ALLOWED_LEVELS.includes(levelFilter)) {
        return res.status(400).json({ success: false, message: 'Invalid log level filter' });
      }
    }

    let logs = await Log.find();
    if (!Array.isArray(logs)) logs = [];

    if (levelFilter) {
      logs = logs.filter(l => String(l?.level || '').toUpperCase() === levelFilter);
    }
    if (typeof query.service === 'string' && query.service.trim()) {
      const service = query.service.trim().toLowerCase();
      logs = logs.filter(l => String(l?.service || '').toLowerCase() === service);
    }
    if (typeof query.search === 'string' && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      logs = logs.filter(l => typeof l?.message === 'string' && l.message.toLowerCase().includes(q));
    }

    const parsedLimit = Number(query.limit);
    const limit = Number.isInteger(parsedLimit) && parsedLimit >= 1 ? Math.min(parsedLimit, 500) : 100;
    const total = logs.length;
    const data = logs.slice(0, limit);

    res.json({ success: true, count: data.length, total, data });
  } catch (err) {
    next(err);
  }
};

exports.createLog = async (req, res, next) => {
  try {
    const { level, service, message, metadata } = req.body || {};
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Log message is required' });
    }
    const normalizedLevel = typeof level === 'string' ? level.trim().toUpperCase() : 'INFO';
    if (!ALLOWED_LEVELS.includes(normalizedLevel)) {
      return res.status(400).json({ success: false, message: 'Invalid log level' });
    }
    const payload = {
      level: normalizedLevel,
      service: typeof service === 'string' && service.trim() ? service.trim() : 'system',
      message: message.trim()
    };
    if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
      payload.metadata = metadata;
    }

    const log = await Log.create(payload);
    res.status(201).json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
};
