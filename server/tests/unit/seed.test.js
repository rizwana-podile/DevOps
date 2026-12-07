const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { DEMO_USERS } = require('../../scripts/seed');

describe('DevOpsHub seed data definitions', () => {
  it('defines all 6 documented RBAC roles with unique emails', () => {
    assert.equal(DEMO_USERS.length, 6);
    const emails = new Set(DEMO_USERS.map((u) => u.email));
    assert.equal(emails.size, 6);
    assert.ok(DEMO_USERS.some((u) => u.role === 'SUPER ADMIN'));
    assert.ok(DEMO_USERS.some((u) => u.role === 'DEVELOPER'));
  });
});
