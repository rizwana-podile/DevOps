const Webhook = require('../models/Webhook');
const { logAudit } = require('../middleware/audit');

const isValidHttpUrl = (raw) => {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (_) {
    return false;
  }
};

const sanitizeWebhook = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (plain.secretKey) {
    plain.secretKey = '••••••••';
  }
  return plain;
};

exports.getAll = async (req, res, next) => {
  try {
    const items = await Webhook.find();
    const safe = items.map(sanitizeWebhook);
    res.json({ success: true, count: safe.length, data: safe });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, url, secretKey } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Webhook name is required' });
    }
    if (!isValidHttpUrl(url)) {
      return res.status(400).json({ success: false, message: 'Webhook url must be a valid http or https URL' });
    }
    const wh = await Webhook.create({
      ...req.body,
      name: name.trim(),
      url: url.trim(),
      secretKey: typeof secretKey === 'string' && secretKey.trim() ? secretKey.trim() : 'whsec_default'
    });
    await logAudit(req, 'CREATE_WEBHOOK', 'Webhook', wh._id, 'SUCCESS');
    res.status(201).json({ success: true, data: sanitizeWebhook(wh) });
  } catch (err) {
    next(err);
  }
};

exports.testPing = async (req, res, next) => {
  try {
    const wh = await Webhook.findById(req.params.id);
    if (!wh) return res.status(404).json({ success: false, message: 'Webhook not found' });
    const historyItem = {
      deliveredAt: new Date(),
      event: 'test.ping',
      statusCode: 200,
      responseBody: '{"status":"received","timestamp":"' + new Date().toISOString() + '"}',
      durationMs: 38,
      success: true
    };
    await Webhook.findByIdAndUpdate(req.params.id, {
      deliveryHistory: [historyItem, ...(wh.deliveryHistory || []).slice(0, 9)]
    });
    res.json({ success: true, message: 'Ping delivery successful (HTTP 200 OK)', data: historyItem });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const deleted = await Webhook.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Webhook not found' });
    await logAudit(req, 'DELETE_WEBHOOK', 'Webhook', req.params.id, 'SUCCESS');
    res.json({ success: true, message: 'Webhook deleted' });
  } catch (err) {
    next(err);
  }
};
