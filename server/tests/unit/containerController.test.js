const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const Container = require('../../models/Container');
const InfraEngine = require('../../engines/infraEngine');
const audit = require('../../middleware/audit');
const controller = require('../../controllers/containerController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('containerController validation and 404 guards', () => {
  beforeEach(() => {
    audit.logAudit = async () => {};
  });

  it('requires name and image on create and strips unexpected fields', async () => {
    const badRes = makeRes();
    await controller.create({ body: { name: 'api' } }, badRes, (e) => { throw e; });
    assert.equal(badRes.statusCode, 400);

    let created;
    Container.create = async (p) => { created = p; return { _id: 'c1', ...p }; };
    const okRes = makeRes();
    await controller.create({ body: { name: 'api', image: 'nginx:alpine', isAdmin: true, status: 'RUNNING' } }, okRes, (e) => { throw e; });
    assert.equal(okRes.statusCode, 201);
    assert.equal(created.isAdmin, undefined);
    assert.equal(created.status, 'STOPPED');
  });

  it('returns 404 on start/stop/restart when container does not exist', async () => {
    InfraEngine.startContainer = async () => null;
    InfraEngine.stopContainer = async () => null;
    InfraEngine.restartContainer = async () => null;
    for (const action of ['start', 'stop', 'restart']) {
      const res = makeRes();
      await controller[action]({ params: { id: 'missing' } }, res, (e) => { throw e; });
      assert.equal(res.statusCode, 404);
    }
  });
});
