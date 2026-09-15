const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      keyPrefix: { type: String, required: true },
      hashedKey: { type: String, required: true },
      scopes: [{ type: String }],
      lastUsedAt: { type: Date },
      expiresAt: { type: Date },
      status: { type: String, enum: ['active', 'revoked', 'expired'], default: 'active' },
      createdBy: { type: String, default: 'admin' }
    };

const ApiKey = createModel('ApiKey', schemaDef);
module.exports = ApiKey;
