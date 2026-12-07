const Pipeline = require('../models/Pipeline');
const PipelineRun = require('../models/PipelineRun');
const PipelineEngine = require('../engines/pipelineEngine');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const pipelines = await Pipeline.find();
    res.json({ success: true, count: pipelines.length, data: pipelines });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const pipeline = await Pipeline.findById(req.params.id);
    if (!pipeline) return res.status(404).json({ success: false, message: 'Pipeline not found' });
    res.json({ success: true, data: pipeline });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Pipeline name is required' });
    }
    const pipeline = await Pipeline.create({ ...req.body, name: name.trim() });
    await logAudit(req, 'CREATE_PIPELINE', 'Pipeline', pipeline._id, 'SUCCESS', { name: pipeline.name });
    res.status(201).json({ success: true, data: pipeline });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const pipeline = await Pipeline.findByIdAndUpdate(req.params.id, req.body);
    if (!pipeline) return res.status(404).json({ success: false, message: 'Pipeline not found' });
    await logAudit(req, 'UPDATE_PIPELINE', 'Pipeline', req.params.id, 'SUCCESS');
    res.json({ success: true, data: pipeline });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const pipeline = await Pipeline.findByIdAndDelete(req.params.id);
    if (!pipeline) return res.status(404).json({ success: false, message: 'Pipeline not found' });
    await logAudit(req, 'DELETE_PIPELINE', 'Pipeline', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Pipeline deleted' });
  } catch (err) {
    next(err);
  }
};

exports.duplicate = async (req, res, next) => {
  try {
    const source = await Pipeline.findById(req.params.id);
    if (!source) return res.status(404).json({ success: false, message: 'Pipeline not found' });

    const copy = { ...source };
    delete copy._id;
    copy.name = (source.name || 'Pipeline') + ' (Copy)';
    copy.totalRuns = 0;
    copy.lastRunAt = null;
    copy.lastStatus = 'pending';

    const newPipeline = await Pipeline.create(copy);
    await logAudit(req, 'DUPLICATE_PIPELINE', 'Pipeline', newPipeline._id, 'SUCCESS');
    res.status(201).json({ success: true, data: newPipeline });
  } catch (err) {
    next(err);
  }
};

exports.run = async (req, res, next) => {
  try {
    const { branch } = req.body;
    const author = req.user ? req.user.username : 'DevOps Admin';
    const pipelineRun = await PipelineEngine.run(req.params.id, 'manual', branch, author);
    await logAudit(req, 'TRIGGER_PIPELINE_RUN', 'Pipeline', req.params.id, 'SUCCESS', { runId: pipelineRun._id });
    res.json({ success: true, message: 'Pipeline run triggered successfully', data: pipelineRun });
  } catch (err) {
    next(err);
  }
};

exports.stop = async (req, res, next) => {
  try {
    const run = await PipelineEngine.cancel(req.params.runId);
    await logAudit(req, 'CANCEL_PIPELINE_RUN', 'PipelineRun', req.params.runId, 'SUCCESS');
    res.json({ success: true, message: 'Pipeline run cancelled', data: run });
  } catch (err) {
    next(err);
  }
};

exports.retry = async (req, res, next) => {
  try {
    const run = await PipelineRun.findById(req.params.runId);
    if (!run) return res.status(404).json({ success: false, message: 'Run not found' });
    const newRun = await PipelineEngine.run(run.pipelineId, 'retry', run.branch, req.user ? req.user.username : 'DevOps Admin');
    await logAudit(req, 'RETRY_PIPELINE_RUN', 'PipelineRun', newRun._id, 'SUCCESS');
    res.json({ success: true, message: 'Pipeline run retried', data: newRun });
  } catch (err) {
    next(err);
  }
};

exports.getRuns = async (req, res, next) => {
  try {
    const filter = req.params.id ? { pipelineId: req.params.id } : {};
    const runs = await PipelineRun.find(filter);
    res.json({ success: true, count: runs.length, data: runs });
  } catch (err) {
    next(err);
  }
};

exports.getRunDetails = async (req, res, next) => {
  try {
    const run = await PipelineRun.findById(req.params.runId);
    if (!run) return res.status(404).json({ success: false, message: 'Run not found' });
    res.json({ success: true, data: run });
  } catch (err) {
    next(err);
  }
};
