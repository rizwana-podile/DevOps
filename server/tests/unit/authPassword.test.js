const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('../../config/config');
const store = require('../../config/store');
const authController = require('../../controllers/authController');

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

describe('authController password, login, and reset guards', () => {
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

  it('rejects non-string email in login with 400 instead of throwing', async () => {
    const res = mockRes();
    await authController.login({ body: { email: { $ne: '' }, password: 'secret' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
    assert.equal(res.payload.success, false);
  });

  it('enforces minimum password length on changePassword', async () => {
    const res = mockRes();
    await authController.changePassword(
      { user: { _id: 'u1' }, body: { currentPassword: 'oldpassword', newPassword: 'short' } },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 400);
    assert.match(res.payload.message, /8 characters/i);
  });

  it('requires valid signed reset token and updates password hash in resetPassword', async () => {
    const oldHash = await bcrypt.hash('OldPass123!', 10);
    const user = store.create('User', {
      username: 'resetuser',
      email: 'reset@example.com',
      password: oldHash,
      role: 'VIEWER',
      status: 'active'
    });

    const missingRes = mockRes();
    await authController.resetPassword({ body: { newPassword: 'NewStrongPassword1!' } }, missingRes, (e) => { throw e; });
    assert.equal(missingRes.statusCode, 400);

    const badTokenRes = mockRes();
    await authController.resetPassword(
      { body: { token: 'invalid-jwt-token', newPassword: 'NewStrongPassword1!' } },
      badTokenRes,
      (e) => { throw e; }
    );
    assert.equal(badTokenRes.statusCode, 401);

    const validToken = jwt.sign({ id: user._id, purpose: 'password_reset' }, config.JWT_SECRET, { expiresIn: '15m' });
    const okRes = mockRes();
    await authController.resetPassword(
      { body: { token: validToken, newPassword: 'NewStrongPassword1!' } },
      okRes,
      (e) => { throw e; }
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.payload.success, true);

    const updatedUser = store.findById('User', user._id);
    assert.equal(await bcrypt.compare('NewStrongPassword1!', updatedUser.password), true);
  });
});
