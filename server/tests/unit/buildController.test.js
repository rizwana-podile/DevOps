const test = require('node:test');
const assert = require('node:assert/strict');
const buildController = require('../../controllers/buildController');
const Build = require('../../models/Build');

function createRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(k, v) {
      this.headers[k] = v;
    },
    json(data) {
      this.body = data;
      return this;
    },
    send(data) {
      this.body = data;
      return this;
    }
  };
}

test('sanitizeArtifactFilename prevents header injection and path traversal characters', () => {
  const filename = buildController._helpers.sanitizeArtifactFilename('102"\r\nX-Injected: true/../../etc');
  assert.equal(filename.includes('"'), false);
  assert.equal(filename.includes('\r'), false);
  assert.equal(filename.includes('\n'), false);
  assert.equal(filename.includes('/'), false);
  assert.match(filename, /^artifact-[a-zA-Z0-9._-]+\.txt$/);
});

test('cancel returns 404 for missing build and 409 for terminal build states', async () => {
  const origFindById = Build.findById;
  Build.findById = async () => null;
  try {
    const res404 = createRes();
    await buildController.cancel({ params: { id: 'missing' } }, res404, (e) => { throw e; });
    assert.equal(res404.statusCode, 404);

    Build.findById = async () => ({ _id: 'b1', status: 'completed' });
    const res409 = createRes();
    await buildController.cancel({ params: { id: 'b1' } }, res409, (e) => { throw e; });
    assert.equal(res409.statusCode, 409);
  } finally {
    Build.findById = origFindById;
  }
});

test('downloadArtifact sets sanitized Content-Disposition header', async () => {
  const origFindById = Build.findById;
  Build.findById = async () => ({ _id: 'b2', buildNumber: '42;evil="x"' });
  try {
    const res = createRes();
    await buildController.downloadArtifact({ params: { id: 'b2' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['Content-Disposition'], 'attachment; filename="artifact-42_evil__x_.txt"');
  } finally {
    Build.findById = origFindById;
  }
});
