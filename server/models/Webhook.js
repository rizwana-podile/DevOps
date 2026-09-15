const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      url: { type: String, required: true },
      events: [{ type: String }],
      secretKey: { type: String, required: true },
      isEnabled: { type: Boolean, default: true },
      deliveryHistory: [{
        deliveredAt: { type: Date, default: Date.now },
        event: { type: String },
        statusCode: { type: Number, default: 200 },
        responseBody: { type: String, default: 'OK' },
        durationMs: { type: Number, default: 45 },
        success: { type: Boolean, default: true }
      }]
    };

const Webhook = createModel('Webhook', schemaDef);
module.exports = Webhook;
