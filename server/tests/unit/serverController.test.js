const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const Server = require('../../models/Server');
const InfraEngine = require('../../engines/infraEngine');
const audit = require('../../middleware/audit');
const controller = require('../../controllers/serverController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('serverController validation and 404 guards', () => {
  beforeEach(() => {
    audit.logAudit = async () => {};
  });

  it('requires hostname on create and strips unexpected fields', async () => {
    const bad = makeRes();
    await controller.create({ body: { region: 'us-east-1' } }, bad, (e) => { throw e; });
    assert.equal(bad.statusCode, 400);

    let created;
    Server.create = async (p) => { created = p; return { _id: 's1', ...p }; };
    const ok = makeRes();
    await controller.create({ body: { hostname: 'web-01', hacked: true, status: 'ONLINE' } }, ok, (e) => { throw e; });
    assert.equal(ok.statusCode, 201);
    assert.equal(created.hacked, undefined);
    assert.equal(created.status, 'OFFLINE');
  });

  it('returns 404 when starting, stopping, or restarting a missing server', async () => {
    InfraEngine.startServer = async () => null;
    InfraEngine.stopServer = async () => null;
    InfraEngine.restartServer = async () => null;
    for (const action of ['start', 'stop', 'restart']) {
      const res = makeRes();
      await controller[action]({ params: { id: 'missing' } }, res, (e) => { throw e; });
      assert.equal(res.statusCode, 404);
    }
  });
});
