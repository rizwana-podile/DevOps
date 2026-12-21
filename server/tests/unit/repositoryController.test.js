const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const Repository = require('../../models/Repository');
const audit = require('../../middleware/audit');
const controller = require('../../controllers/repositoryController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('repositoryController validation', () => {
  beforeEach(() => {
    audit.logAudit = async () => {};
  });

  it('defaults PR additions/deletions/checksPassed to 0 instead of random numbers', async () => {
    Repository.findById = async () => ({ _id: 'r1', defaultBranch: 'main', pullRequests: [] });
    Repository.findByIdAndUpdate = async () => ({});
    const res = makeRes();
    await controller.addPullRequest({ params: { id: 'r1' }, body: { title: 'fix: bug' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.data.additions, 0);
    assert.equal(res.body.data.deletions, 0);
    assert.equal(res.body.data.checksPassed, 0);
  });

  it('rejects invalid PR status and missing repository name', async () => {
    const r1 = makeRes();
    await controller.addPullRequest({ params: { id: 'r1' }, body: { title: 'x', status: 'bogus' } }, r1, (e) => { throw e; });
    assert.equal(r1.statusCode, 400);

    const r2 = makeRes();
    await controller.create({ body: { url: 'https://github.com/a/b' } }, r2, (e) => { throw e; });
    assert.equal(r2.statusCode, 400);
  });
});
