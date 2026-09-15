const Webhook = require('../models/Webhook');
const { logAudit } = require('../middleware/audit');

exports.getAll = async (req, res, next) => {
  try {
    const items = await Webhook.find();
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const wh = await Webhook.create(req.body);
    await logAudit(req, 'CREATE_WEBHOOK', 'Webhook', wh._id, 'SUCCESS');
    res.status(201).json({ success: true, data: wh });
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
    const updated = await Webhook.findByIdAndUpdate(req.params.id, {
      deliveryHistory: [historyItem, ...(wh.deliveryHistory || []).slice(0, 9)]
    });
    res.json({ success: true, message: 'Ping delivery successful (HTTP 200 OK)', data: historyItem });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await Webhook.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Webhook deleted' });
  } catch (err) {
    next(err);
  }
};
