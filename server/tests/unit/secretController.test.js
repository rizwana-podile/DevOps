const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');
const secretController = require('../../controllers/secretController');

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

describe('secretController validation, masking, and redaction', () => {
  const prevEmbedded = global.__DEVOPSHUB_USE_EMBEDDED_STORE__;

  beforeEach(() => {
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    store.data.Secret = [];
    store.data.AuditLog = [];
  });

  afterEach(() => {
    delete store.data.Secret;
    delete store.data.AuditLog;
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = prevEmbedded;
  });

  it('rejects empty name or value on create and masks short secrets completely', async () => {
    const badRes = mockRes();
    await secretController.create({ body: { name: '  ', value: 'abc' } }, badRes, (e) => { throw e; });
    assert.equal(badRes.statusCode, 400);

    const shortRes = mockRes();
    await secretController.create({ body: { name: 'SHORT_KEY', value: 'abcd1234' } }, shortRes, (e) => { throw e; });
    assert.equal(shortRes.statusCode, 201);
    assert.equal(shortRes.payload.data.maskedValue, '••••••••••••••••');
    assert.equal(shortRes.payload.data.encryptedValue, undefined);
  });

  it('redacts encryptedValue on rotate and returns 404 for unknown IDs', async () => {
    const createRes = mockRes();
    await secretController.create({ body: { name: 'API_TOKEN', value: 'super-secret-value-9876' } }, createRes, (e) => { throw e; });
    const id = createRes.payload.data._id;

    const missingValRes = mockRes();
    await secretController.rotate({ params: { id }, body: {} }, missingValRes, (e) => { throw e; });
    assert.equal(missingValRes.statusCode, 400);

    const rotateRes = mockRes();
    await secretController.rotate({ params: { id }, body: { value: 'rotated-secret-value-4321' } }, rotateRes, (e) => { throw e; });
    assert.equal(rotateRes.statusCode, 200);
    assert.equal(rotateRes.payload.data.encryptedValue, undefined);
    assert.equal(rotateRes.payload.data.maskedValue, '••••••••••••••••4321');

    const notFoundRes = mockRes();
    await secretController.remove({ params: { id: 'missing-id' } }, notFoundRes, (e) => { throw e; });
    assert.equal(notFoundRes.statusCode, 404);
  });
});
