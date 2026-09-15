const createModel = require('./modelHelper');

const schemaDef = {
      version: { type: String, required: true, unique: true },
      name: { type: String, required: true },
      description: { type: String, default: '' },
      releaseNotes: { type: String, default: '' },
      status: { type: String, enum: ['DRAFT', 'IN_PROGRESS', 'APPROVED', 'REJECTED', 'RELEASED', 'ROLLED_BACK'], default: 'DRAFT' },
      project: { type: String, required: true },
      artifacts: [{ type: String }],
      deployedEnvironments: [{ type: String }],
      approvedBy: { type: String },
      releaseDate: { type: Date }
    };

const Release = createModel('Release', schemaDef);
module.exports = Release;
