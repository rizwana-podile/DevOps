const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { restrictTo, requirePermission, hasPermission, ROLE_PERMISSIONS } = require('../../middleware/rbac');

function mkRes() {
  return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}

describe('DevOpsHub RBAC middleware', () => {
  it('denies unauthenticated requests with 401', () => {
    const res = mkRes();
    let ok = false;
    restrictTo('DEVELOPER')({}, res, () => { ok = true; });
    assert.equal(ok, false);
    assert.equal(res.statusCode, 401);
  });

  it('permits SUPER ADMIN bypass and enforces allowed role lists case-insensitively', () => {
    let adminOk = false;
    restrictTo('RELEASE MANAGER')({ user: { role: 'super admin' } }, mkRes(), () => { adminOk = true; });
    assert.equal(adminOk, true);

    const viewerRes = mkRes();
    let viewerOk = false;
    restrictTo('DEVOPS ENGINEER')({ user: { role: 'VIEWER' } }, viewerRes, () => { viewerOk = true; });
    assert.equal(viewerOk, false);
    assert.equal(viewerRes.statusCode, 403);
    assert.ok(Array.isArray(ROLE_PERMISSIONS['DEVOPS ENGINEER']));
  });

  it('evaluates wildcard permissions and blocks prototype role lookups', () => {
    assert.equal(hasPermission('SUPER ADMIN', 'secrets:delete'), true);
    assert.equal(hasPermission('DEVOPS ADMIN', 'deployments:rollback'), true);
    assert.equal(hasPermission('VIEWER', 'pipelines:read'), true);
    assert.equal(hasPermission('VIEWER', 'pipelines:delete'), false);
    assert.equal(hasPermission('toString', 'pipelines:read'), false);
    assert.equal(hasPermission('constructor', '*'), false);
  });

  it('enforces requirePermission middleware', () => {
    let ok = false;
    requirePermission('logs:read')({ user: { role: 'DEVELOPER' } }, mkRes(), () => { ok = true; });
    assert.equal(ok, true);

    const denied = mkRes();
    requirePermission('secrets:delete')({ user: { role: 'DEVELOPER' } }, denied, () => { throw new Error('should deny'); });
    assert.equal(denied.statusCode, 403);
  });
});
