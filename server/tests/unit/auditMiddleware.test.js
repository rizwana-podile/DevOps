const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const AuditLog = require('../../models/AuditLog');
const { logAudit, extractClientIp, redactDetails } = require('../../middleware/audit');

describe('DevOpsHub audit middleware', () => {
  const originalCreate = AuditLog.create;
  let captured = null;

  beforeEach(() => {
    captured = null;
    AuditLog.create = async (doc) => { captured = doc; return doc; };
  });

  afterEach(() => {
    AuditLog.create = originalCreate;
  });

  it('extracts first IP from comma-separated x-forwarded-for header', () => {
    assert.equal(extractClientIp({ headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' } }), '203.0.113.5');
    assert.equal(extractClientIp({ socket: { remoteAddress: '::1' } }), '::1');
    assert.equal(extractClientIp(null), '127.0.0.1');
  });

  it('recursively redacts sensitive metadata keys and handles circular refs', () => {
    const payload = { user: 'alice', password: 'secret', nested: { apiKey: 'k-123', region: 'us-east-1' } };
    payload.self = payload;
    const redacted = redactDetails(payload);
    assert.equal(redacted.user, 'alice');
    assert.equal(redacted.password, '[REDACTED]');
    assert.equal(redacted.nested.apiKey, '[REDACTED]');
    assert.equal(redacted.nested.region, 'us-east-1');
    assert.equal(redacted.self, '[Circular]');
  });

  it('caps oversized fields and tolerates null resourceId', async () => {
    await logAudit(
      { user: { username: 'ops' }, headers: { 'user-agent': 'x'.repeat(500) } },
      'ROTATE_SECRET',
      'Secret',
      null,
      'SUCCESS',
      { token: 'top-secret', ok: true }
    );
    assert.equal(captured.resourceId, '');
    assert.equal(captured.userAgent.length, 256);
    assert.equal(captured.details.token, '[REDACTED]');
    assert.equal(captured.details.ok, true);
  });
});
