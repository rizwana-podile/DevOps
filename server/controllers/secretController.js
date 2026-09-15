const Secret = require('../models/Secret');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const secrets = await Secret.find();
    const safe = secrets.map(s => {
      const copy = { ...s };
      delete copy.encryptedValue;
      return copy;
    });
    res.json({ success: true, count: safe.length, data: safe });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, value, category, environment, description } = req.body;
    const masked = '••••••••••••••••' + (value ? value.slice(-4) : 'xxxx');
    const secret = await Secret.create({
      name,
      environment,
      category,
      maskedValue: masked,
      encryptedValue: 'ENC_' + Buffer.from(value || '').toString('base64'),
      description,
      updatedBy: req.user ? req.user.username : 'admin'
    });
    await logAudit(req, 'CREATE_SECRET', 'Secret', secret._id, 'SUCCESS', { name });
    const copy = { ...secret };
    delete copy.encryptedValue;
    res.status(201).json({ success: true, data: copy });
  } catch (err) {
    next(err);
  }
};

exports.rotate = async (req, res, next) => {
  try {
    const { value } = req.body;
    const masked = '••••••••••••••••' + (value ? value.slice(-4) : 'rot9');
    const secret = await Secret.findByIdAndUpdate(req.params.id, {
      maskedValue: masked,
      encryptedValue: 'ENC_' + Buffer.from(value || 'newSecretVal').toString('base64'),
      isRotated: true,
      lastRotatedAt: new Date()
    });
    await logAudit(req, 'ROTATE_SECRET', 'Secret', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Secret rotated successfully', data: secret });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await Secret.findByIdAndDelete(req.params.id);
    await logAudit(req, 'DELETE_SECRET', 'Secret', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Secret deleted' });
  } catch (err) {
    next(err);
  }
};
