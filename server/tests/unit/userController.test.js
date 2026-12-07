const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');
const userController = require('../../controllers/userController');

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

describe('userController validation, partial update safety, and password reset', () => {
  const prevEmbedded = global.__DEVOPSHUB_USE_EMBEDDED_STORE__;

  beforeEach(() => {
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    store.data.User = [];
    store.data.AuditLog = [];
  });

  afterEach(() => {
    delete store.data.User;
    delete store.data.AuditLog;
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = prevEmbedded;
  });

  it('rejects missing email/username and invalid roles on createUser', async () => {
    const missingRes = mockRes();
    await userController.createUser({ body: { username: 'alice' } }, missingRes, (e) => { throw e; });
    assert.equal(missingRes.statusCode, 400);

    const badRoleRes = mockRes();
    await userController.createUser(
      { body: { username: 'alice', email: 'alice@example.com', role: 'GOD_MODE' } },
      badRoleRes,
      (e) => { throw e; }
    );
    assert.equal(badRoleRes.statusCode, 400);
  });

  it('preserves existing fields on partial updateUser instead of overwriting with undefined', async () => {
    const created = mockRes();
    await userController.createUser(
      {
        body: {
          username: 'bob',
          email: 'bob@example.com',
          password: 'StrongPassword123!',
          role: 'DEVELOPER',
          team: 'Platform',
          department: 'Engineering'
        }
      },
      created,
      (e) => { throw e; }
    );
    assert.equal(created.statusCode, 201);
    const id = created.payload.user._id;

    const updated = mockRes();
    await userController.updateUser({ params: { id }, body: { status: 'suspended' } }, updated, (e) => { throw e; });
    assert.equal(updated.statusCode, 200);
    assert.equal(updated.payload.user.status, 'suspended');
    assert.equal(updated.payload.user.role, 'DEVELOPER');
    assert.equal(updated.payload.user.team, 'Platform');
    assert.equal(updated.payload.user.department, 'Engineering');
  });

  it('enforces 8+ char password and avoids returning plaintext tempPassword on resetUserPassword', async () => {
    const user = store.create('User', { username: 'carol', email: 'carol@example.com', role: 'VIEWER', status: 'active' });

    const shortRes = mockRes();
    await userController.resetUserPassword({ params: { id: user._id }, body: { newPassword: '123' } }, shortRes, (e) => { throw e; });
    assert.equal(shortRes.statusCode, 400);

    const okRes = mockRes();
    await userController.resetUserPassword(
      { params: { id: user._id }, body: { newPassword: 'NewSecurePassword9!' } },
      okRes,
      (e) => { throw e; }
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.payload.tempPassword, undefined);

    const missingRes = mockRes();
    await userController.resetUserPassword(
      { params: { id: 'missing-user' }, body: { newPassword: 'NewSecurePassword9!' } },
      missingRes,
      (e) => { throw e; }
    );
    assert.equal(missingRes.statusCode, 404);
  });
});
