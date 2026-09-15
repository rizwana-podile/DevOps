const Repository = require('../models/Repository');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const items = await Repository.find();
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Repository.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Repository not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const item = await Repository.create(req.body);
    await logAudit(req, 'CREATE_REPOSITORY', 'Repository', item._id, 'SUCCESS');
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const item = await Repository.findByIdAndUpdate(req.params.id, req.body);
    if (!item) return res.status(404).json({ success: false, message: 'Repository not found' });
    await logAudit(req, 'UPDATE_REPOSITORY', 'Repository', req.params.id, 'SUCCESS');
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await Repository.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Repository not found' });
    await logAudit(req, 'DELETE_REPOSITORY', 'Repository', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Repository deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.addPullRequest = async (req, res, next) => {
  try {
    const item = await Repository.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Repository not found' });
    const prs = item.pullRequests || [];
    const nextNum = prs.length > 0 ? Math.max(...prs.map(p => p.number || 100)) + 1 : 101;
    const newPr = {
      number: nextNum,
      title: req.body.title || 'chore: automated pull request',
      author: req.body.author || req.user?.email || 'developer@devopshub.io',
      status: req.body.status || 'open',
      sourceBranch: req.body.sourceBranch || 'feature/new-enhancement',
      targetBranch: req.body.targetBranch || item.defaultBranch || 'main',
      createdAt: new Date(),
      additions: req.body.additions || Math.floor(Math.random() * 200) + 10,
      deletions: req.body.deletions || Math.floor(Math.random() * 50) + 2,
      checksPassed: 12
    };
    prs.unshift(newPr);
    await Repository.findByIdAndUpdate(req.params.id, { pullRequests: prs });
    await logAudit(req, 'CREATE_PULL_REQUEST', 'Repository', req.params.id, 'SUCCESS');
    res.status(201).json({ success: true, data: newPr });
  } catch (err) {
    next(err);
  }
};

