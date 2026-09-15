const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      key: { type: String, required: true, uppercase: true },
      description: { type: String, default: '' },
      owner: { type: String, required: true },
      team: { type: String, default: 'DevOps Core' },
      repository: { type: String, default: '' },
      status: { type: String, enum: ['active', 'archived', 'paused'], default: 'active' },
      technology: { type: String, default: 'Node.js / React / Docker' },
      environments: [{ type: String }],
      tags: [{ type: String }]
    };

const Project = createModel('Project', schemaDef);
module.exports = Project;
