const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');
const KubernetesEngine = require('../../engines/kubernetesEngine');
const kubernetesController = require('../../controllers/kubernetesController');
const serverController = require('../../controllers/serverController');

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

describe('KubernetesEngine and Infra controller guards', () => {
  const prevEmbedded = global.__DEVOPSHUB_USE_EMBEDDED_STORE__;

  beforeEach(() => {
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    store.data.Workload = [];
    store.data.Cluster = [];
    store.data.Server = [];
    store.data.AuditLog = [];
  });

  afterEach(() => {
    delete store.data.Workload;
    delete store.data.Cluster;
    delete store.data.Server;
    delete store.data.AuditLog;
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = prevEmbedded;
  });

  it('scales workload to 0 replicas and sets status to STOPPED, rejecting negative/invalid counts', async () => {
    const wl = store.create('Workload', { name: 'api-gateway', replicas: 3, availableReplicas: 3, status: 'RUNNING', events: [] });

    const scaledZero = await KubernetesEngine.scale(wl._id, 0);
    assert.equal(scaledZero.replicas, 0);
    assert.equal(scaledZero.availableReplicas, 0);
    assert.equal(scaledZero.status, 'STOPPED');

    await assert.rejects(
      () => KubernetesEngine.scale(wl._id, -2),
      (err) => err.statusCode === 400
    );

    await assert.rejects(
      () => KubernetesEngine.scale(wl._id, 'abc'),
      (err) => err.statusCode === 400
    );
  });

  it('returns 404 for unknown server, cluster, or workload IDs', async () => {
    const srvRes = mockRes();
    await serverController.restart({ params: { id: 'missing-srv' } }, srvRes, (e) => { throw e; });
    assert.equal(srvRes.statusCode, 404);

    const clRes = mockRes();
    await kubernetesController.removeCluster({ params: { id: 'missing-cl' } }, clRes, (e) => { throw e; });
    assert.equal(clRes.statusCode, 404);

    const wlRes = mockRes();
    await kubernetesController.removeWorkload({ params: { id: 'missing-wl' } }, wlRes, (e) => { throw e; });
    assert.equal(wlRes.statusCode, 404);
  });
});
