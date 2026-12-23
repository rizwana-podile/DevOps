const Team = require('../models/Team');
const { logAudit } = require('../middleware/audit');

const normalizeStringArray = (value, fieldName) => {
  if (value === undefined) return { valid: true, value: undefined };
  if (!Array.isArray(value)) {
    return { valid: false, error: `${fieldName} must be an array of non-empty strings.` };
  }
  const cleaned = [];
  for (const item of value) {
    if (typeof item !== 'string' || !item.trim()) {
      return { valid: false, error: `${fieldName} entries must be non-empty strings.` };
    }
    const trimmed = item.trim().slice(0, 128);
    if (!cleaned.includes(trimmed)) cleaned.push(trimmed);
  }
  return { valid: true, value: cleaned };
};

const pickTeamPayload = (body, { requireName = false } = {}) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }
  const payload = {};
  if (body.name !== undefined || requireName) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      return { valid: false, error: 'Team name must be at least 2 characters long.' };
    }
    payload.name = body.name.trim().slice(0, 100);
  }
  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return { valid: false, error: 'description must be a string.' };
    }
    payload.description = body.description.trim().slice(0, 500);
  }
  if (body.lead !== undefined) {
    if (typeof body.lead !== 'string') {
      return { valid: false, error: 'lead must be a string.' };
    }
    payload.lead = body.lead.trim().slice(0, 128);
  }
  if (body.department !== undefined) {
    if (typeof body.department !== 'string' || !body.department.trim()) {
      return { valid: false, error: 'department must be a non-empty string.' };
    }
    payload.department = body.department.trim().slice(0, 128);
  }
  const membersCheck = normalizeStringArray(body.members, 'members');
  if (!membersCheck.valid) return membersCheck;
  if (membersCheck.value !== undefined) payload.members = membersCheck.value;

  const projectsCheck = normalizeStringArray(body.projects, 'projects');
  if (!projectsCheck.valid) return projectsCheck;
  if (projectsCheck.value !== undefined) payload.projects = projectsCheck.value;

  return { valid: true, payload };
};

exports.pickTeamPayload = pickTeamPayload;

exports.getAll = async (req, res, next) => {
  try {
    const items = await Team.find();
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Team.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Team not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const parsed = pickTeamPayload(req.body, { requireName: true });
    if (!parsed.valid) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    const item = await Team.create(parsed.payload);
    await logAudit(req, 'CREATE_TEAM', 'Team', item._id, 'SUCCESS');
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const parsed = pickTeamPayload(req.body, { requireName: false });
    if (!parsed.valid) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    if (Object.keys(parsed.payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid team fields provided for update.' });
    }
    const item = await Team.findByIdAndUpdate(req.params.id, parsed.payload);
    if (!item) return res.status(404).json({ success: false, message: 'Team not found' });
    await logAudit(req, 'UPDATE_TEAM', 'Team', req.params.id, 'SUCCESS');
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await Team.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Team not found' });
    await logAudit(req, 'DELETE_TEAM', 'Team', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Team deleted successfully' });
  } catch (err) {
    next(err);
  }
};
