const test = require('node:test');
const assert = require('node:assert/strict');
const releaseController = require('../../controllers/releaseController');
const Release = require('../../models/Release');
const AuditLog = require('../../models/AuditLog');

AuditLog.create = async () => ({});

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

test('create validates required version and allowlists release fields', async () => {
  const resBad = createRes();
  await releaseController.create({ body: { name: 'v1' } }, resBad, (e) => { throw e; });
  assert.equal(resBad.statusCode, 400);

  let captured = null;
  const origCreate = Release.create;
  Release.create = async (p) => { captured = p; return { _id: 'r1', ...p }; };
  try {
    const resOk = createRes();
    await releaseController.create({ body: { version: ' 1.2.0 ', status: 'APPROVED', evil: true } }, resOk, (e) => { throw e; });
    assert.equal(resOk.statusCode, 201);
    assert.deepEqual(captured, { version: '1.2.0' });
  } finally {
    Release.create = origCreate;
  }
});

test('approve returns 404 when missing and 409 when release is already approved or deployed', async () => {
  const origFind = Release.findById;
  try {
    Release.findById = async () => null;
    const res404 = createRes();
    await releaseController.approve({ params: { id: 'missing' } }, res404, (e) => { throw e; });
    assert.equal(res404.statusCode, 404);

    Release.findById = async () => ({ _id: 'r1', status: 'DEPLOYED' });
    const res409 = createRes();
    await releaseController.approve({ params: { id: 'r1' } }, res409, (e) => { throw e; });
    assert.equal(res409.statusCode, 409);
  } finally {
    Release.findById = origFind;
  }
});
