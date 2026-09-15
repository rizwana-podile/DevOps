const Alert = require('../models/Alert');
const AlertRule = require('../models/AlertRule');
const Incident = require('../models/Incident');
const { logAudit } = require('../middleware/audit');

exports.getAlerts = async (req, res, next) => {
  try {
    const alerts = await Alert.find();
    res.json({ success: true, count: alerts.length, data: alerts });
  } catch (err) {
    next(err);
  }
};

exports.acknowledgeAlert = async (req, res, next) => {
  try {
    const author = req.user ? req.user.username : 'DevOps Engineer';
    const alert = await Alert.findByIdAndUpdate(req.params.id, {
      status: 'ACKNOWLEDGED',
      acknowledgedAt: new Date(),
      acknowledgedBy: author
    });
    await logAudit(req, 'ACKNOWLEDGE_ALERT', 'Alert', req.params.id, 'SUCCESS');
    res.json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
};

exports.resolveAlert = async (req, res, next) => {
  try {
    const author = req.user ? req.user.username : 'DevOps Engineer';
    const alert = await Alert.findByIdAndUpdate(req.params.id, {
      status: 'RESOLVED',
      resolvedAt: new Date(),
      resolvedBy: author
    });
    await logAudit(req, 'RESOLVE_ALERT', 'Alert', req.params.id, 'SUCCESS');
    res.json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
};

exports.getRules = async (req, res, next) => {
  try {
    const rules = await AlertRule.find();
    res.json({ success: true, count: rules.length, data: rules });
  } catch (err) {
    next(err);
  }
};

exports.createRule = async (req, res, next) => {
  try {
    const rule = await AlertRule.create(req.body);
    await logAudit(req, 'CREATE_ALERT_RULE', 'AlertRule', rule._id, 'SUCCESS');
    res.status(201).json({ success: true, data: rule });
  } catch (err) {
    next(err);
  }
};

exports.toggleRule = async (req, res, next) => {
  try {
    const rule = await AlertRule.findById(req.params.id);
    if (!rule) return res.status(404).json({ success: false, message: 'Rule not found' });
    const updated = await AlertRule.findByIdAndUpdate(req.params.id, { isEnabled: !rule.isEnabled });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.removeRule = async (req, res, next) => {
  try {
    await AlertRule.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Rule deleted' });
  } catch (err) {
    next(err);
  }
};

// Incidents
exports.getIncidents = async (req, res, next) => {
  try {
    const incidents = await Incident.find();
    res.json({ success: true, count: incidents.length, data: incidents });
  } catch (err) {
    next(err);
  }
};

exports.createIncident = async (req, res, next) => {
  try {
    const num = 'INC-' + Math.floor(1000 + Math.random() * 9000);
    const incident = await Incident.create({
      incidentNumber: num,
      timeline: [{ time: new Date(), title: 'Incident Created', description: req.body.title, user: req.user ? req.user.username : 'Monitoring Bot' }],
      ...req.body
    });
    await logAudit(req, 'CREATE_INCIDENT', 'Incident', incident._id, 'SUCCESS');
    res.status(201).json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
};

exports.updateIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndUpdate(req.params.id, req.body);
    if (!incident) return res.status(404).json({ success: false, message: 'Incident not found' });
    await logAudit(req, 'UPDATE_INCIDENT', 'Incident', req.params.id, 'SUCCESS');
    res.json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
};

exports.addIncidentComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ success: false, message: 'Incident not found' });
    const comments = [...(incident.comments || []), { user: req.user ? req.user.username : 'DevOps Team', text, createdAt: new Date() }];
    const updated = await Incident.findByIdAndUpdate(req.params.id, { comments });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};
