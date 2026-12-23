const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../../middleware/errorHandler');

function invoke(err) {
  const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  errorHandler(err, {}, res, () => {});
  return res;
}

describe('DevOpsHub errorHandler', () => {
  it('handles malformed JSON SyntaxError with 400', () => {
    const err = new SyntaxError('Bad JSON');
    err.status = 400;
    err.body = '{';
    const res = invoke(err);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.statusCode, 400);
  });

  it('masks internal 500 messages in production', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const res = invoke(new Error('secret internal failure'));
    process.env.NODE_ENV = prev;
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, 'Internal Server Error');
  });

  it('maps CastError, ValidationError, and duplicate key 11000 errors', () => {
    assert.equal(invoke({ name: 'CastError' }).statusCode, 400);
    const valRes = invoke({ name: 'ValidationError', errors: { name: { message: 'name is required' } } });
    assert.equal(valRes.statusCode, 400);
    assert.match(valRes.body.message, /name is required/);
    const dupRes = invoke({ code: 11000, keyValue: { email: 'a@b.com' } });
    assert.equal(dupRes.statusCode, 409);
    assert.match(dupRes.body.message, /email/);
  });

  it('clamps out-of-range status codes and tolerates null errors', () => {
    assert.equal(invoke({ statusCode: 200, message: 'bad code' }).statusCode, 500);
    assert.equal(invoke(null).statusCode, 500);
  });
});
