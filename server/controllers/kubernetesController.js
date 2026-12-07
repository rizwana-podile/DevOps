const Cluster = require('../models/Cluster');
const Workload = require('../models/Workload');
const KubernetesEngine = require('../engines/kubernetesEngine');
const { logAudit } = require('../middleware/audit');

exports.getClusters = async (req, res, next) => {
  try {
    const clusters = await Cluster.find();
    res.json({ success: true, count: clusters.length, data: clusters });
  } catch (err) {
    next(err);
  }
};

exports.createCluster = async (req, res, next) => {
  try {
    const cluster = await Cluster.create(req.body);
    await logAudit(req, 'CREATE_CLUSTER', 'Cluster', cluster._id, 'SUCCESS');
    res.status(201).json({ success: true, data: cluster });
  } catch (err) {
    next(err);
  }
};

exports.removeCluster = async (req, res, next) => {
  try {
    const cluster = await Cluster.findByIdAndDelete(req.params.id);
    if (!cluster) return res.status(404).json({ success: false, message: 'Cluster not found' });
    await logAudit(req, 'DELETE_CLUSTER', 'Cluster', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Cluster deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getWorkloads = async (req, res, next) => {
  try {
    const workloads = await Workload.find();
    res.json({ success: true, count: workloads.length, data: workloads });
  } catch (err) {
    next(err);
  }
};

exports.createWorkload = async (req, res, next) => {
  try {
    const workload = await Workload.create(req.body);
    await logAudit(req, 'CREATE_WORKLOAD', 'Workload', workload._id, 'SUCCESS');
    res.status(201).json({ success: true, data: workload });
  } catch (err) {
    next(err);
  }
};

exports.scaleWorkload = async (req, res, next) => {
  try {
    const { replicas } = req.body;
    const workload = await KubernetesEngine.scale(req.params.id, replicas);
    await logAudit(req, 'SCALE_WORKLOAD', 'Workload', req.params.id, 'SUCCESS', { replicas });
    res.json({ success: true, data: workload });
  } catch (err) {
    next(err);
  }
};

exports.restartWorkload = async (req, res, next) => {
  try {
    const workload = await KubernetesEngine.restart(req.params.id);
    await logAudit(req, 'RESTART_WORKLOAD', 'Workload', req.params.id, 'SUCCESS');
    res.json({ success: true, data: workload });
  } catch (err) {
    next(err);
  }
};

exports.removeWorkload = async (req, res, next) => {
  try {
    const workload = await Workload.findByIdAndDelete(req.params.id);
    if (!workload) return res.status(404).json({ success: false, message: 'Workload not found' });
    await logAudit(req, 'DELETE_WORKLOAD', 'Workload', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Workload deleted' });
  } catch (err) {
    next(err);
  }
};
