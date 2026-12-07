const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const config = require('../../config/config');

describe('DevOpsHub config JWT secret resolution', () => {
  const prevSecret = process.env.JWT_SECRET;
  const prevEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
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
});
