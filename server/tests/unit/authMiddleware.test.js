const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const config = require('../../config/config');
const User = require('../../models/User');
const { protect, parseBearerToken } = require('../../middleware/auth');

function mkRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

describe('DevOpsHub auth middleware', () => {
  const originalFindById = User.findById;

  afterEach(() => {
    User.findById = originalFindById;
  });

  it('strictly parses Bearer authorization headers', () => {
    assert.equal(parseBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
    assert.equal(parseBearerToken('bearer   abc.def.ghi  '), 'abc.def.ghi');
    assert.equal(parseBearerToken('Basic dXNlcjpwYXNz'), null);
    assert.equal(parseBearerToken('Bearer '), null);
    assert.equal(parseBearerToken('Bearer a b'), null);
    assert.equal(parseBearerToken(['Bearer token']), null);
  });

  it('rejects requests without headers or valid token payload id', async () => {
    const res1 = mkRes();
    await protect({}, res1, () => { throw new Error('should not call next'); });
    assert.equal(res1.statusCode, 401);

    const tokenNoId = jwt.sign({ role: 'ADMIN' }, config.JWT_SECRET, { algorithm: 'HS256' });
    const res2 = mkRes();
    await protect({ headers: { authorization: 'Bearer ' + tokenNoId } }, res2, () => { throw new Error('should not call next'); });
    assert.equal(res2.statusCode, 401);
  });

  it('rejects disabled accounts case-insensitively and attaches active users', async () => {
    const token = jwt.sign({ id: 'u-1' }, config.JWT_SECRET, { algorithm: 'HS256' });
    User.findById = async () => ({ _id: 'u-1', status: 'SUSPENDED', role: 'DEVELOPER' });
    const resBlocked = mkRes();
    await protect({ headers: { authorization: 'Bearer ' + token } }, resBlocked, () => { throw new Error('should not call next'); });
    assert.equal(resBlocked.statusCode, 403);

    const activeUser = { _id: 'u-2', status: 'active', role: 'DEVELOPER' };
    User.findById = async () => activeUser;
    const req = { headers: { authorization: 'Bearer ' + token } };
    let called = false;
    await protect(req, mkRes(), () => { called = true; });
    assert.equal(called, true);
    assert.equal(req.user, activeUser);
  });
});
