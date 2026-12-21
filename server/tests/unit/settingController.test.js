const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const Setting = require('../../models/Setting');
const audit = require('../../middleware/audit');
const controller = require('../../controllers/settingController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('settingController validation and redaction', () => {
  beforeEach(() => {
    audit.logAudit = async () => {};
  });

  it('redacts sensitive keys and isSecret entries in getAll', async () => {
    Setting.find = async () => [
      { key: 'smtp_password', value: 'super-secret' },
      { key: 'site_name', value: 'DevOpsHub' }
    ];
    const res = makeRes();
    await controller.getAll({}, res, (e) => { throw e; });
    assert.equal(res.body.data[0].value, '***REDACTED***');
    assert.equal(res.body.data[1].value, 'DevOpsHub');
  });

  it('requires non-empty key on create', async () => {
    const res = makeRes();
    await controller.create({ body: { value: 'abc' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
  });
});
