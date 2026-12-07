const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { restrictTo, ROLE_PERMISSIONS } = require('../../middleware/rbac');

function mkRes() {
  return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}

describe('DevOpsHub RBAC restrictTo middleware', () => {
  it('denies unauthenticated requests with 401', () => {
    const res = mkRes();
    let ok = false;
    restrictTo('DEVELOPER')({}, res, () => { ok = true; });
    assert.equal(ok, false);
    assert.equal(res.statusCode, 401);
  });

  it('permits SUPER ADMIN bypass and enforces allowed role lists', () => {
    let adminOk = false;
    restrictTo('RELEASE MANAGER')({ user: { role: 'SUPER ADMIN' } }, mkRes(), () => { adminOk = true; });
    assert.equal(adminOk, true);

    const viewerRes = mkRes();
    let viewerOk = false;
    restrictTo('DEVOPS ENGINEER')({ user: { role: 'VIEWER' } }, viewerRes, () => { viewerOk = true; });
    assert.equal(viewerOk, false);
    assert.equal(viewerRes.statusCode, 403);
    assert.ok(Array.isArray(ROLE_PERMISSIONS['DEVOPS ENGINEER']));
  });
});
