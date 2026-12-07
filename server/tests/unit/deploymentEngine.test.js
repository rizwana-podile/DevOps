const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');
const DeploymentEngine = require('../../engines/deploymentEngine');
const deploymentController = require('../../controllers/deploymentController');

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

describe('DeploymentEngine state transition guards and controller validation', () => {
  const prevEmbedded = global.__DEVOPSHUB_USE_EMBEDDED_STORE__;

  beforeEach(() => {
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    store.data.Deployment = [];
    store.data.Environment = [];
    store.data.Notification = [];
    store.data.AuditLog = [];
  });

  afterEach(() => {
    delete store.data.Deployment;
    delete store.data.Environment;
    delete store.data.Notification;
    delete store.data.AuditLog;
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = prevEmbedded;
  });

  it('rejects missing project/environment/version in deploymentController.trigger', async () => {
    const res = mockRes();
    await deploymentController.trigger({ body: { project: 'web-app' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
  });

  it('prevents double approval or rejecting an already rejected deployment', async () => {
    const dep = await DeploymentEngine.trigger({
      project: 'billing-api',
      environment: 'Production',
      version: 'v2.4.1',
      triggerBy: 'ci-bot'
    });
    assert.equal(dep.approvalStatus, 'pending');

    const rejected = await DeploymentEngine.reject(dep._id, 'release-mgr', 'Needs soak test');
    assert.equal(rejected.approvalStatus, 'rejected');
    assert.equal(rejected.status, 'failed');

    await assert.rejects(
      () => DeploymentEngine.approve(dep._id, 'release-mgr', 'Late approve'),
      (err) => err.statusCode === 409
    );
  });

  it('preserves base version on rollback and throws 404 for unknown deployment IDs', async () => {
    const dep = await DeploymentEngine.trigger({
      project: 'core-api',
      environment: 'Development',
      version: 'v3.2.0',
      triggerBy: 'ci-bot'
    });

    const rb = await DeploymentEngine.rollback(dep._id, 'sre-oncall');
    assert.equal(rb.version, 'v3.2.0-rollback');
    assert.equal(rb.rollbackFrom, dep.deploymentNumber);

    await assert.rejects(
      () => DeploymentEngine.approve('non-existent-id', 'mgr'),
      (err) => err.statusCode === 404
    );
  });
});
