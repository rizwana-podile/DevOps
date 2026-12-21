const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const Role = require('../../models/Role');
const audit = require('../../middleware/audit');
const controller = require('../../controllers/roleController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('roleController validation and protection', () => {
  beforeEach(() => {
    audit.logAudit = async () => {};
  });

  it('rejects non-array permissions and empty name', async () => {
    const r1 = makeRes();
    await controller.create({ body: { name: 'QA', permissions: 'all' } }, r1, (e) => { throw e; });
    assert.equal(r1.statusCode, 400);

    const r2 = makeRes();
    await controller.create({ body: { description: 'missing name' } }, r2, (e) => { throw e; });
    assert.equal(r2.statusCode, 400);
  });

  it('blocks deletion of protected system roles', async () => {
    Role.findById = async () => ({ _id: '1', name: 'SUPER ADMIN' });
    const res = makeRes();
    await controller.remove({ params: { id: '1' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 403);
  });
});
