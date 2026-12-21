const Repository = require('../models/Repository');
const { logAudit } = require('../middleware/audit');

const ALLOWED_PR_STATUSES = ['open', 'merged', 'closed', 'draft'];
const pickRepoFields = (body = {}) => {
  const allowed = ['name', 'url', 'provider', 'defaultBranch', 'visibility', 'projectId', 'description', 'language'];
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
    const payload = pickRepoFields(req.body);
    if (!payload.name) {
      return res.status(400).json({ success: false, message: 'Repository name is required' });
    }
    const item = await Repository.create(payload);
    await logAudit(req, 'CREATE_REPOSITORY', 'Repository', item._id, 'SUCCESS');
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const payload = pickRepoFields(req.body);
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid repository fields provided' });
    }
    const item = await Repository.findByIdAndUpdate(req.params.id, payload);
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
    const body = req.body || {};
    if (typeof body.title !== 'string' || !body.title.trim()) {
      return res.status(400).json({ success: false, message: 'Pull request title is required' });
    }
    const status = body.status !== undefined ? String(body.status).trim().toLowerCase() : 'open';
    if (!ALLOWED_PR_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid pull request status' });
    }
    const additions = body.additions === undefined ? 0 : Number(body.additions);
    const deletions = body.deletions === undefined ? 0 : Number(body.deletions);
    const checksPassed = body.checksPassed === undefined ? 0 : Number(body.checksPassed);
    if (!Number.isInteger(additions) || additions < 0 || !Number.isInteger(deletions) || deletions < 0 || !Number.isInteger(checksPassed) || checksPassed < 0) {
      return res.status(400).json({ success: false, message: 'additions, deletions, and checksPassed must be non-negative integers' });
    }

    const item = await Repository.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Repository not found' });
    const prs = Array.isArray(item.pullRequests) ? [...item.pullRequests] : [];
    const nextNum = prs.length > 0 ? Math.max(...prs.map(p => Number(p.number) || 100)) + 1 : 101;
    const newPr = {
      number: nextNum,
      title: body.title.trim(),
      author: typeof body.author === 'string' && body.author.trim() ? body.author.trim() : (req.user?.email || 'developer@devopshub.io'),
      status,
      sourceBranch: typeof body.sourceBranch === 'string' && body.sourceBranch.trim() ? body.sourceBranch.trim() : 'feature/new-enhancement',
      targetBranch: typeof body.targetBranch === 'string' && body.targetBranch.trim() ? body.targetBranch.trim() : (item.defaultBranch || 'main'),
      createdAt: new Date(),
      additions,
      deletions,
      checksPassed
    };
    prs.unshift(newPr);
    await Repository.findByIdAndUpdate(req.params.id, { pullRequests: prs });
    await logAudit(req, 'CREATE_PULL_REQUEST', 'Repository', req.params.id, 'SUCCESS');
    res.status(201).json({ success: true, data: newPr });
  } catch (err) {
    next(err);
  }
};
