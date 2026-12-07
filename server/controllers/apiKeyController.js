const ApiKey = require('../models/ApiKey');
const { logAudit } = require('../middleware/audit');
const crypto = require('crypto');

const sanitizeApiKey = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete plain.hashedKey;
  return plain;
};

exports.getAll = async (req, res, next) => {
  try {
    const keys = await ApiKey.find();
    const safeKeys = keys.map(sanitizeApiKey);
    res.json({ success: true, count: safeKeys.length, data: safeKeys });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, scopes = ['read'] } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'API key name is required' });
    }
    if (!Array.isArray(scopes) || scopes.length === 0 || scopes.some((s) => typeof s !== 'string' || !s.trim())) {
      return res.status(400).json({ success: false, message: 'scopes must be a non-empty array of strings' });
    }
    const trimmedName = name.trim();
    const normalizedScopes = scopes.map((s) => s.trim());
    const rawSecret = 'dph_' + crypto.randomBytes(24).toString('hex');
    const keyPrefix = rawSecret.substring(0, 10) + '...';
    const hashedKey = crypto.createHash('sha256').update(rawSecret).digest('hex');

    const key = await ApiKey.create({
      name: trimmedName,
      keyPrefix,
      hashedKey,
      scopes: normalizedScopes,
      status: 'active',
      createdBy: req.user ? req.user.username : 'admin'
    });

    await logAudit(req, 'GENERATE_API_KEY', 'ApiKey', key._id, 'SUCCESS', { name: trimmedName });

    res.status(201).json({
      success: true,
      data: sanitizeApiKey(key),
      secretKey: rawSecret,
      warning: 'Copy your secret key now. You will not be able to see it again.'
    });
  } catch (err) {
    next(err);
  }
};

exports.revoke = async (req, res, next) => {
  try {
    const key = await ApiKey.findByIdAndUpdate(req.params.id, { status: 'revoked' }, { new: true });
    if (!key) {
      return res.status(404).json({ success: false, message: 'API key not found' });
    }
    await logAudit(req, 'REVOKE_API_KEY', 'ApiKey', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'API key revoked', data: sanitizeApiKey(key) });
  } catch (err) {
    next(err);
  }
};
