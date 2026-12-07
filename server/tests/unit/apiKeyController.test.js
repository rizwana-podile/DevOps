const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');
const apiKeyController = require('../../controllers/apiKeyController');

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

describe('apiKeyController validation, 404 guards, and hashedKey redaction', () => {
  const prevEmbedded = global.__DEVOPSHUB_USE_EMBEDDED_STORE__;

  beforeEach(() => {
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    store.data.ApiKey = [];
    store.data.AuditLog = [];
  });

  afterEach(() => {
    delete store.data.ApiKey;
    delete store.data.AuditLog;
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = prevEmbedded;
  });

  it('validates name and scopes on create and omits hashedKey from responses', async () => {
    const badNameRes = mockRes();
    await apiKeyController.create({ body: { name: '  ' } }, badNameRes, (e) => { throw e; });
    assert.equal(badNameRes.statusCode, 400);

    const badScopesRes = mockRes();
    await apiKeyController.create({ body: { name: 'ci-runner', scopes: [] } }, badScopesRes, (e) => { throw e; });
    assert.equal(badScopesRes.statusCode, 400);

    const okRes = mockRes();
    await apiKeyController.create({ body: { name: 'ci-runner', scopes: ['pipelines:run'] } }, okRes, (e) => { throw e; });
    assert.equal(okRes.statusCode, 201);
    assert.equal(okRes.payload.data.hashedKey, undefined);
    assert.ok(okRes.payload.secretKey.startsWith('dph_'));

    const listRes = mockRes();
    await apiKeyController.getAll({}, listRes, (e) => { throw e; });
    assert.equal(listRes.payload.data[0].hashedKey, undefined);
  });

  it('returns 404 when revoking an unknown API key and redacts hashedKey on revoke', async () => {
    const missingRes = mockRes();
    await apiKeyController.revoke({ params: { id: 'does-not-exist' } }, missingRes, (e) => { throw e; });
    assert.equal(missingRes.statusCode, 404);

    const createRes = mockRes();
    await apiKeyController.create({ body: { name: 'deploy-bot' } }, createRes, (e) => { throw e; });
    const id = createRes.payload.data._id;

    const revokeRes = mockRes();
    await apiKeyController.revoke({ params: { id } }, revokeRes, (e) => { throw e; });
    assert.equal(revokeRes.statusCode, 200);
    assert.equal(revokeRes.payload.data.status, 'revoked');
    assert.equal(revokeRes.payload.data.hashedKey, undefined);
  });
});
