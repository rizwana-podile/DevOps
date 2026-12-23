const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const config = require('../../config/config');

describe('DevOpsHub config resolution', () => {
  const prevSecret = process.env.JWT_SECRET;
  const prevEnv = process.env.NODE_ENV;
  const prevPort = process.env.PORT;

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
    if (prevPort === undefined) delete process.env.PORT;
    else process.env.PORT = prevPort;
  });

  it('throws in production when JWT_SECRET is missing', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'production';
    assert.throws(() => config.JWT_SECRET, /JWT_SECRET environment variable must be set in production/);
  });

  it('returns configured secret when set and ephemeral secret in dev', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'development';
    const devSecret = config.JWT_SECRET;
    assert.ok(devSecret && devSecret.length >= 32);

    process.env.JWT_SECRET = 'custom-devops-secret';
    assert.equal(config.JWT_SECRET, 'custom-devops-secret');
  });

  it('validates PORT integer range 1..65535', () => {
    assert.equal(config.resolvePort('8080'), 8080);
    assert.equal(config.resolvePort('0'), 5000);
    assert.equal(config.resolvePort('70000'), 5000);
    assert.equal(config.resolvePort('abc'), 5000);
    assert.equal(config.resolvePort('3000.5'), 5000);
  });

  it('returns config summary without exposing secrets', () => {
    process.env.JWT_SECRET = 'super-sensitive-secret';
    process.env.PORT = '4040';
    const summary = config.getConfigSummary();
    assert.equal(summary.port, 4040);
    assert.equal(summary.jwtSecretConfigured, true);
    assert.equal(JSON.stringify(summary).includes('super-sensitive-secret'), false);
  });
});
