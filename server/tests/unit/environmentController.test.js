const test = require('node:test');
const assert = require('node:assert/strict');
const environmentController = require('../../controllers/environmentController');
const Environment = require('../../models/Environment');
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

test('create validates required name and strips un-allowlisted fields', async () => {
  const resBad = createRes();
  await environmentController.create({ body: { name: '  ' } }, resBad, (e) => { throw e; });
  assert.equal(resBad.statusCode, 400);

  let captured = null;
  const origCreate = Environment.create;
  Environment.create = async (p) => { captured = p; return { _id: 'e1', ...p }; };
  try {
    const resOk = createRes();
    await environmentController.create({ body: { name: ' staging ', region: 'us-east-1', badField: 1 } }, resOk, (e) => { throw e; });
    assert.equal(resOk.statusCode, 201);
    assert.deepEqual(captured, { name: 'staging', region: 'us-east-1' });
  } finally {
    Environment.create = origCreate;
  }
});

test('update rejects blank environment name with 400', async () => {
  const res = createRes();
  await environmentController.update({ params: { id: 'e1' }, body: { name: '   ' } }, res, (e) => { throw e; });
  assert.equal(res.statusCode, 400);
});
