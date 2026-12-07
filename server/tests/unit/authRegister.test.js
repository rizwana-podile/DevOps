const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const authController = require('../../controllers/authController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('authController.register input & privilege checks', () => {
  it('rejects missing fields or short passwords with 400', async () => {
    const res1 = mockRes();
    await authController.register({ body: { username: 'u1', email: 'u1@test.io', password: '123' } }, res1, () => {});
    assert.equal(res1.statusCode, 400);

    const res2 = mockRes();
    await authController.register({ body: { username: 'u1' } }, res2, () => {});
    assert.equal(res2.statusCode, 400);
  });

  it('does not trust client-supplied role in authController.register source', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const src = fs.readFileSync(path.join(__dirname, '../../controllers/authController.js'), 'utf8');
    assert.ok(src.includes("const role = 'VIEWER';"));
  });
});
