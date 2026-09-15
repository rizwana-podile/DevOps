const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      environment: { type: String, default: 'Production' },
      category: { type: String, enum: ['API_KEY', 'DATABASE_URL', 'CERTIFICATE', 'OAUTH_TOKEN', 'SSH_KEY'], default: 'API_KEY' },
      maskedValue: { type: String, required: true },
      encryptedValue: { type: String, required: true },
      description: { type: String, default: '' },
      isRotated: { type: Boolean, default: false },
      lastRotatedAt: { type: Date, default: Date.now },
      expiresAt: { type: Date },
      updatedBy: { type: String, default: 'admin' }
    };

const Secret = createModel('Secret', schemaDef);
module.exports = Secret;
