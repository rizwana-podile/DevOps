const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');
const webhookController = require('../../controllers/webhookController');
const alertController = require('../../controllers/alertController');

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  };
}

describe('webhookController and alertController validation & 404 guards', () => {
  const prevEmbedded = global.__DEVOPSHUB_USE_EMBEDDED_STORE__;

  beforeEach(() => {
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    store.data.Webhook = [];
    store.data.Alert = [];
    store.data.AlertRule = [];
    store.data.Incident = [];
    store.data.AuditLog = [];
  });

  afterEach(() => {
    delete store.data.Webhook;
    delete store.data.Alert;
    delete store.data.AlertRule;
    delete store.data.Incident;
    delete store.data.AuditLog;
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = prevEmbedded;
  });

  it('validates webhook URL scheme and masks secretKey in responses', async () => {
    const badUrlRes = mockRes();
    await webhookController.create({ body: { name: 'Slack', url: 'javascript:alert(1)' } }, badUrlRes, (e) => { throw e; });
    assert.equal(badUrlRes.statusCode, 400);

    const okRes = mockRes();
    await webhookController.create(
      { body: { name: 'Slack', url: 'https://hooks.example.com/123', secretKey: 'top-secret-key' } },
      okRes,
      (e) => { throw e; }
    );
    assert.equal(okRes.statusCode, 201);
    assert.equal(okRes.payload.data.secretKey, '••••••••');

    const missingDel = mockRes();
    await webhookController.remove({ params: { id: 'missing-wh' } }, missingDel, (e) => { throw e; });
    assert.equal(missingDel.statusCode, 404);
  });

  it('validates alert rules/incidents and returns 404 for unknown alert/rule IDs', async () => {
    const ackRes = mockRes();
    await alertController.acknowledgeAlert({ params: { id: 'missing-alert' } }, ackRes, (e) => { throw e; });
    assert.equal(ackRes.statusCode, 404);

    const ruleRes = mockRes();
    await alertController.removeRule({ params: { id: 'missing-rule' } }, ruleRes, (e) => { throw e; });
    assert.equal(ruleRes.statusCode, 404);

    const badIncidentRes = mockRes();
    await alertController.createIncident({ body: { title: '   ' } }, badIncidentRes, (e) => { throw e; });
    assert.equal(badIncidentRes.statusCode, 400);

    const badCommentRes = mockRes();
    await alertController.addIncidentComment({ params: { id: 'any' }, body: { text: '' } }, badCommentRes, (e) => { throw e; });
    assert.equal(badCommentRes.statusCode, 400);
  });
});
