const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Log = require('../../models/Log');
const controller = require('../../controllers/monitoringController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('monitoringController log guards', () => {
  it('rejects invalid level filters and non-string search safely', async () => {
    const bad = makeRes();
    await controller.getLogs({ query: { level: 'TRACE' } }, bad, (e) => { throw e; });
    assert.equal(bad.statusCode, 400);

    Log.find = async () => [{ level: 'ERROR', service: 'api', message: 'timeout' }];
    const ok = makeRes();
    await controller.getLogs({ query: { level: 'error', search: ['not-string'] } }, ok, (e) => { throw e; });
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.body.count, 1);
  });

  it('validates createLog message and level and allowlists fields', async () => {
    const bad = makeRes();
    await controller.createLog({ body: { level: 'INFO' } }, bad, (e) => { throw e; });
    assert.equal(bad.statusCode, 400);

    let saved;
    Log.create = async (p) => { saved = p; return p; };
    const ok = makeRes();
    await controller.createLog({ body: { level: 'warn', service: 'auth', message: 'slow query', extra: 'x' } }, ok, (e) => { throw e; });
    assert.equal(ok.statusCode, 201);
    assert.equal(saved.level, 'WARN');
    assert.equal(saved.extra, undefined);
  });
});
