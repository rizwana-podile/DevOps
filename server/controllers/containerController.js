const Container = require('../models/Container');
const InfraEngine = require('../engines/infraEngine');
const { logAudit } = require('../middleware/audit');

const pickContainerFields = (body = {}) => {
  const allowed = ['name', 'image', 'tag', 'serverId', 'ports', 'env', 'environment', 'cpuLimit', 'memoryLimitMB', 'restartPolicy'];
  const payload = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      payload[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  }
  return payload;
};

exports.getAll = async (req, res, next) => {
  try {
    const containers = await Container.find();
    res.json({ success: true, count: containers.length, data: containers });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const payload = pickContainerFields(req.body);
    if (!payload.name) {
      return res.status(400).json({ success: false, message: 'Container name is required' });
    }
    if (!payload.image) {
      return res.status(400).json({ success: false, message: 'Container image is required' });
    }
    const container = await Container.create({ ...payload, status: 'STOPPED' });
    await logAudit(req, 'CREATE_CONTAINER', 'Container', container._id, 'SUCCESS', { name: container.name });
    res.status(201).json({ success: true, data: container });
  } catch (err) {
    next(err);
  }
};

exports.start = async (req, res, next) => {
  try {
    const c = await InfraEngine.startContainer(req.params.id);
    if (!c) return res.status(404).json({ success: false, message: 'Container not found' });
    await logAudit(req, 'START_CONTAINER', 'Container', req.params.id, 'SUCCESS');
    res.json({ success: true, data: c });
  } catch (err) {
    next(err);
  }
};

exports.stop = async (req, res, next) => {
  try {
    const c = await InfraEngine.stopContainer(req.params.id);
    if (!c) return res.status(404).json({ success: false, message: 'Container not found' });
    await logAudit(req, 'STOP_CONTAINER', 'Container', req.params.id, 'SUCCESS');
    res.json({ success: true, data: c });
  } catch (err) {
    next(err);
  }
};

exports.restart = async (req, res, next) => {
  try {
    const c = await InfraEngine.restartContainer(req.params.id);
    if (!c) return res.status(404).json({ success: false, message: 'Container not found' });
    await logAudit(req, 'RESTART_CONTAINER', 'Container', req.params.id, 'SUCCESS');
    res.json({ success: true, data: c });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const c = await Container.findByIdAndDelete(req.params.id);
    if (!c) return res.status(404).json({ success: false, message: 'Container not found' });
    await logAudit(req, 'DELETE_CONTAINER', 'Container', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Container removed' });
  } catch (err) {
    next(err);
  }
};
