const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../../middleware/rateLimiter');

const mkRes = () => ({
  statusCode: 200,
  headers: {},
  setHeader(k, v) { this.headers[k] = v; },
  status(c) { this.statusCode = c; return this; },
  json(b) { this.body = b; return this; }
});

describe('DevOpsHub auth rate limiter', () => {
  it('enforces max requests per window and returns 429 with rate limit headers', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
    let passed = 0;
    const req = { ip: '127.0.0.1' };
    const r1 = mkRes();
    const r2 = mkRes();
    limiter(req, r1, () => { passed += 1; });
    limiter(req, r2, () => { passed += 1; });
    const blocked = mkRes();
    limiter(req, blocked, () => { passed += 1; });
    assert.equal(passed, 2);
    assert.equal(r1.headers['X-RateLimit-Remaining'], '1');
    assert.equal(r2.headers['X-RateLimit-Remaining'], '0');
    assert.equal(blocked.statusCode, 429);
    assert.equal(blocked.headers['X-RateLimit-Limit'], '2');
    assert.ok(Number(blocked.headers['Retry-After']) >= 1);
  });

  it('evicts expired IP buckets to prevent unbounded memory growth', async () => {
    const limiter = createRateLimiter({ windowMs: 25, max: 5, pruneInterval: 2 });
    limiter({ ip: '10.0.0.1' }, mkRes(), () => {});
    assert.equal(limiter.getTrackedKeyCount(), 1);
    await new Promise((r) => setTimeout(r, 40));
    limiter.pruneExpired();
    assert.equal(limiter.getTrackedKeyCount(), 0);
  });

  it('falls back to safe defaults on invalid options', () => {
    const limiter = createRateLimiter({ windowMs: -10, max: 0 });
    const res = mkRes();
    limiter({ socket: { remoteAddress: '192.0.2.1' } }, res, () => {});
    assert.equal(res.headers['X-RateLimit-Limit'], '40');
    assert.equal(res.headers['X-RateLimit-Remaining'], '39');
  });
});
