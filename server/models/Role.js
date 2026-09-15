const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true, unique: true },
      displayName: { type: String, required: true },
      description: { type: String, default: '' },
      isSystem: { type: Boolean, default: false },
      permissions: [{ type: String }]
    };

const Role = createModel('Role', schemaDef);
module.exports = Role;
