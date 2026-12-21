const Setting = require('../models/Setting');
const { logAudit } = require('../middleware/audit');

const SENSITIVE_KEY_PATTERN = /(secret|token|password|apikey|api_key|private)/i;
const redactSetting = (item) => {
  if (!item) return item;
  const obj = typeof item.toObject === 'function' ? item.toObject() : { ...item };
  if (obj.isSecret || SENSITIVE_KEY_PATTERN.test(String(obj.key || ''))) {
    obj.value = '***REDACTED***';
  }
  return obj;
};

const pickSettingFields = (body = {}) => {
  const allowed = ['key', 'value', 'category', 'description', 'isSecret'];
  const payload = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      payload[key] = typeof body[key] === 'string' && key !== 'value' ? body[key].trim() : body[key];
    }
  }
  return payload;
};

exports.getAll = async (req, res, next) => {
  try {
    const items = await Setting.find();
    const safeItems = (Array.isArray(items) ? items : []).map(redactSetting);
    res.json({ success: true, count: safeItems.length, data: safeItems });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await Setting.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Setting not found' });
    res.json({ success: true, data: redactSetting(item) });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const payload = pickSettingFields(req.body);
    if (!payload.key) {
      return res.status(400).json({ success: false, message: 'Setting key is required' });
    }
    const item = await Setting.create(payload);
    await logAudit(req, 'CREATE_SETTING', 'Setting', item._id, 'SUCCESS', { key: payload.key });
    res.status(201).json({ success: true, data: redactSetting(item) });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const payload = pickSettingFields(req.body);
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid setting fields provided' });
    }
    const item = await Setting.findByIdAndUpdate(req.params.id, payload);
    if (!item) return res.status(404).json({ success: false, message: 'Setting not found' });
    await logAudit(req, 'UPDATE_SETTING', 'Setting', req.params.id, 'SUCCESS');
    res.json({ success: true, data: redactSetting(item) });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const item = await Setting.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Setting not found' });
    await logAudit(req, 'DELETE_SETTING', 'Setting', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Setting deleted successfully' });
  } catch (err) {
    next(err);
  }
};
