const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../../middleware/rateLimiter');

describe('DevOpsHub auth rate limiter', () => {
  it('enforces max requests per window and returns 429', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
    let passed = 0;
    const req = { ip: '127.0.0.1' };
    const mkRes = () => ({
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      status(c) { this.statusCode = c; return this; },
      json(b) { this.body = b; return this; }
    });
    limiter(req, mkRes(), () => { passed += 1; });
    limiter(req, mkRes(), () => { passed += 1; });
    const blocked = mkRes();
    limiter(req, blocked, () => { passed += 1; });
    assert.equal(passed, 2);
    assert.equal(blocked.statusCode, 429);
  });
});
