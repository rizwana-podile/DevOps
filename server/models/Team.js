const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true, unique: true },
      description: { type: String, default: '' },
      lead: { type: String, default: '' },
      department: { type: String, default: 'DevOps & Cloud' },
      members: [{ type: String }],
      projects: [{ type: String }]
    };

const Team = createModel('Team', schemaDef);
module.exports = Team;
