const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const AuditLog = require('../../models/AuditLog');
const controller = require('../../controllers/auditController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('auditController filtering and pagination', () => {
  it('filters by action/status/search and clamps pagination bounds', async () => {
    AuditLog.find = async () => [
      { action: 'CREATE_SERVER', resource: 'Server', status: 'SUCCESS', userEmail: 'a@example.com' },
      { action: 'DELETE_SERVER', resource: 'Server', status: 'FAILED', userEmail: 'b@example.com' }
    ];
    const res = makeRes();
    await controller.getAll({ query: { action: 'create_server', status: 'success', page: '-3', limit: '9999' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.total, 1);
    assert.equal(res.body.page, 1);
    assert.equal(res.body.data[0].action, 'CREATE_SERVER');
  });

  it('safely ignores non-string search query parameters', async () => {
    AuditLog.find = async () => [{ action: 'LOGIN', resource: 'Auth', status: 'SUCCESS' }];
    const res = makeRes();
    await controller.getAll({ query: { search: ['a', 'b'] } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.count, 1);
  });
});
