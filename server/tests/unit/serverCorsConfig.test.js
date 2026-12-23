const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseAllowedOrigins } = require('../../index');

describe('DevOpsHub CORS origin parser', () => {
  it('defaults to localhost origins when unset', () => {
    assert.deepEqual(parseAllowedOrigins('', 'development'), ['http://localhost:3000', 'http://localhost:5173']);
  });

  it('strips wildcard origins in production while preserving explicit origins', () => {
    assert.deepEqual(parseAllowedOrigins('*, https://app.example.com ', 'production'), ['https://app.example.com']);
    assert.deepEqual(parseAllowedOrigins('*, https://app.example.com', 'development'), ['*', 'https://app.example.com']);
  });
});
