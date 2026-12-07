const Secret = require('../models/Secret');
const { logAudit } = require('../middleware/audit');

const maskSecretValue = (value) => {
  if (typeof value !== 'string' || value.length <= 8) {
    return '••••••••••••••••';
  }
  return '••••••••••••••••' + value.slice(-4);
};

const sanitizeSecret = (secretDoc) => {
  if (!secretDoc) return null;
  const plain = typeof secretDoc.toObject === 'function' ? secretDoc.toObject() : { ...secretDoc };
  delete plain.encryptedValue;
  return plain;
};

exports.getAll = async (req, res, next) => {
  try {
    const secrets = await Secret.find();
    const safe = secrets.map(sanitizeSecret);
    res.json({ success: true, count: safe.length, data: safe });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, value, category, environment, description } = req.body;
    if (!name || typeof name !== 'string' || !name.trim() || !value || typeof value !== 'string') {
      return res.status(400).json({ success: false, message: 'Secret name and non-empty string value are required' });
    }
    const trimmedName = name.trim();
    const secret = await Secret.create({
      name: trimmedName,
      environment,
      category,
      maskedValue: maskSecretValue(value),
      encryptedValue: 'ENC_' + Buffer.from(value).toString('base64'),
      description,
      updatedBy: req.user ? req.user.username : 'admin'
    });
    await logAudit(req, 'CREATE_SECRET', 'Secret', secret._id, 'SUCCESS', { name: trimmedName });
    res.status(201).json({ success: true, data: sanitizeSecret(secret) });
  } catch (err) {
    next(err);
  }
};

exports.rotate = async (req, res, next) => {
  try {
    const { value } = req.body;
    if (!value || typeof value !== 'string') {
      return res.status(400).json({ success: false, message: 'A new non-empty secret value is required for rotation' });
    }
    const secret = await Secret.findByIdAndUpdate(
      req.params.id,
      {
        maskedValue: maskSecretValue(value),
        encryptedValue: 'ENC_' + Buffer.from(value).toString('base64'),
        isRotated: true,
        lastRotatedAt: new Date()
      },
      { new: true }
    );
    if (!secret) {
      return res.status(404).json({ success: false, message: 'Secret not found' });
    }
    await logAudit(req, 'ROTATE_SECRET', 'Secret', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Secret rotated successfully', data: sanitizeSecret(secret) });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const deleted = await Secret.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Secret not found' });
    }
    await logAudit(req, 'DELETE_SECRET', 'Secret', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Secret deleted' });
  } catch (err) {
    next(err);
  }
};
