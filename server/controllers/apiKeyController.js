const ApiKey = require('../models/ApiKey');
const { logAudit } = require('../middleware/audit');
const crypto = require('crypto');

exports.getAll = async (req, res, next) => {
  try {
    const keys = await ApiKey.find();
    res.json({ success: true, count: keys.length, data: keys });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, scopes = ['read'] } = req.body;
    const rawSecret = 'dph_' + crypto.randomBytes(24).toString('hex');
    const keyPrefix = rawSecret.substring(0, 10) + '...';
    const hashedKey = crypto.createHash('sha256').update(rawSecret).digest('hex');

    const key = await ApiKey.create({
      name,
      keyPrefix,
      hashedKey,
      scopes,
      status: 'active',
      createdBy: req.user ? req.user.username : 'admin'
    });

    await logAudit(req, 'GENERATE_API_KEY', 'ApiKey', key._id, 'SUCCESS', { name });

    res.status(201).json({
      success: true,
      data: key,
      secretKey: rawSecret,
      warning: 'Copy your secret key now. You will not be able to see it again.'
    });
  } catch (err) {
    next(err);
  }
};

exports.revoke = async (req, res, next) => {
  try {
    const key = await ApiKey.findByIdAndUpdate(req.params.id, { status: 'revoked' });
    await logAudit(req, 'REVOKE_API_KEY', 'ApiKey', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'API key revoked', data: key });
  } catch (err) {
    next(err);
  }
};
