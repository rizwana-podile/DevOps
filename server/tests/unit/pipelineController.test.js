const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');
const PipelineEngine = require('../../engines/pipelineEngine');
const pipelineController = require('../../controllers/pipelineController');

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

describe('PipelineEngine cancellation guards and pipelineController validation', () => {
  const prevEmbedded = global.__DEVOPSHUB_USE_EMBEDDED_STORE__;

  beforeEach(() => {
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    store.data.Pipeline = [];
    store.data.PipelineRun = [];
    store.data.Build = [];
    store.data.Notification = [];
    store.data.AuditLog = [];
  });

  afterEach(() => {
    delete store.data.Pipeline;
    delete store.data.PipelineRun;
    delete store.data.Build;
    delete store.data.Notification;
    delete store.data.AuditLog;
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = prevEmbedded;
  });

  it('validates pipeline name in pipelineController.create', async () => {
    const res = mockRes();
    await pipelineController.create({ body: { name: '  ' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
  });

  it('throws 404 for unknown pipeline/run and 409 when cancelling an already finished run', async () => {
    await assert.rejects(
      () => PipelineEngine.run('missing-pipeline'),
      (err) => err.statusCode === 404
    );

    await assert.rejects(
      () => PipelineEngine.cancel('missing-run'),
      (err) => err.statusCode === 404
    );

    const pipeline = store.create('Pipeline', { name: 'Core API CI', project: 'core-api', branch: 'main', totalRuns: 0 });
    const run = await PipelineEngine.run(pipeline._id, 'manual', 'main', 'tester');
    const cancelled = await PipelineEngine.cancel(run._id);
    assert.equal(cancelled.status, 'cancelled');

    await assert.rejects(
      () => PipelineEngine.cancel(run._id),
      (err) => err.statusCode === 409
    );
  });
});
