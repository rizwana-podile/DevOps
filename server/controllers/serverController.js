const Server = require('../models/Server');
const InfraEngine = require('../engines/infraEngine');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const servers = await Server.find();
    res.json({ success: true, count: servers.length, data: servers });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const server = await Server.create(req.body);
    await logAudit(req, 'CREATE_SERVER', 'Server', server._id, 'SUCCESS', { hostname: server.hostname });
    res.status(201).json({ success: true, data: server });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const server = await Server.findByIdAndUpdate(req.params.id, req.body);
    if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
    await logAudit(req, 'UPDATE_SERVER', 'Server', req.params.id, 'SUCCESS');
    res.json({ success: true, data: server });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const server = await Server.findByIdAndDelete(req.params.id);
    if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
    await logAudit(req, 'DELETE_SERVER', 'Server', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Server deleted' });
  } catch (err) {
    next(err);
  }
};

exports.start = async (req, res, next) => {
  try {
    const server = await InfraEngine.startServer(req.params.id);
    if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
    await logAudit(req, 'START_SERVER', 'Server', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Server started', data: server });
  } catch (err) {
    next(err);
  }
};

exports.stop = async (req, res, next) => {
  try {
    const server = await InfraEngine.stopServer(req.params.id);
    if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
    await logAudit(req, 'STOP_SERVER', 'Server', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Server stopped', data: server });
  } catch (err) {
    next(err);
  }
};

exports.restart = async (req, res, next) => {
  try {
    const server = await InfraEngine.restartServer(req.params.id);
    if (!server) return res.status(404).json({ success: false, message: 'Server not found' });
    await logAudit(req, 'RESTART_SERVER', 'Server', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Server reboot initiated', data: server });
  } catch (err) {
    next(err);
  }
};
