const createModel = require('./modelHelper');

const schemaDef = {
      user: { type: String, default: 'all' },
      title: { type: String, required: true },
      message: { type: String, required: true },
      type: { type: String, enum: ['pipeline', 'deployment', 'alert', 'incident', 'system', 'approval'], default: 'system' },
      isRead: { type: Boolean, default: false },
      link: { type: String, default: '' },
      createdAt: { type: Date, default: Date.now }
    };

const Notification = createModel('Notification', schemaDef);
module.exports = Notification;
