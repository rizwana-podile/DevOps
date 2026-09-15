const createModel = require('./modelHelper');

const schemaDef = {
      name: { type: String, required: true },
      provider: { type: String, enum: ['github', 'gitlab', 'bitbucket'], default: 'github' },
      url: { type: String, required: true },
      defaultBranch: { type: String, default: 'main' },
      visibility: { type: String, enum: ['public', 'private', 'internal'], default: 'private' },
      owner: { type: String, required: true },
      branches: [{ type: String }],
      commits: [{
        hash: { type: String },
        message: { type: String },
        author: { type: String },
        timestamp: { type: Date, default: Date.now },
        branch: { type: String }
      }],
      pullRequests: [{
        number: { type: Number },
        title: { type: String },
        author: { type: String },
        status: { type: String, enum: ['open', 'merged', 'closed'], default: 'open' },
        sourceBranch: { type: String },
        targetBranch: { type: String },
        createdAt: { type: Date, default: Date.now }
      }],
      isConnected: { type: Boolean, default: true },
      lastBuildStatus: { type: String, default: 'success' },
      lastDeployment: { type: Date, default: Date.now }
    };

const Repository = createModel('Repository', schemaDef);
module.exports = Repository;
