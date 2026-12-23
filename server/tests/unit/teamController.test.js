const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Team = require('../../models/Team');
const AuditLog = require('../../models/AuditLog');
const teamController = require('../../controllers/teamController');

function mkRes() {
  return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}

describe('DevOpsHub teamController', () => {
  const origCreate = Team.create;
  const origUpdate = Team.findByIdAndUpdate;
  const origAudit = AuditLog.create;

  afterEach(() => {
    Team.create = origCreate;
    Team.findByIdAndUpdate = origUpdate;
    AuditLog.create = origAudit;
  });

  it('rejects missing or short team names and strips disallowed fields', async () => {
    AuditLog.create = async () => ({});
    let captured = null;
    Team.create = async (data) => { captured = data; return { _id: 't1', ...data }; };

    const badRes = mkRes();
    await teamController.create({ body: { name: 'a' } }, badRes, () => {});
    assert.equal(badRes.statusCode, 400);

    const okRes = mkRes();
    await teamController.create({ body: { name: '  Platform  ', members: ['alice', 'alice', ' bob '], isAdmin: true, _id: 'spoof' } }, okRes, () => {});
    assert.equal(okRes.statusCode, 201);
    assert.equal(captured.name, 'Platform');
    assert.deepEqual(captured.members, ['alice', 'bob']);
    assert.equal('isAdmin' in captured, false);
    assert.equal('_id' in captured, false);
  });

  it('rejects empty update payloads and non-array members', async () => {
    const emptyRes = mkRes();
    await teamController.update({ params: { id: 't1' }, body: { injected: 1 } }, emptyRes, () => {});
    assert.equal(emptyRes.statusCode, 400);

    const arrRes = mkRes();
    await teamController.update({ params: { id: 't1' }, body: { members: 'alice' } }, arrRes, () => {});
    assert.equal(arrRes.statusCode, 400);
  });
});
