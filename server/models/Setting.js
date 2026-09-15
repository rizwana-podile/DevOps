const createModel = require('./modelHelper');

const schemaDef = {
      key: { type: String, required: true, unique: true },
      value: { type: Object, required: true },
      category: { type: String, enum: ['general', 'security', 'notifications', 'integrations', 'pipeline_defaults', 'appearance'], default: 'general' },
      description: { type: String, default: '' },
      updatedBy: { type: String, default: 'admin' }
    };

const Setting = createModel('Setting', schemaDef);
module.exports = Setting;
