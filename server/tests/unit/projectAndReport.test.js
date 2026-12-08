const test = require('node:test');
const assert = require('node:assert/strict');
const projectController = require('../../controllers/projectController');
const reportController = require('../../controllers/reportController');
const Project = require('../../models/Project');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
}

test('project create validates required name and allowlists fields', async () => {
  const resBad = createRes();
  await projectController.create({ body: { name: '  ' } }, resBad, (e) => { throw e; });
  assert.equal(resBad.statusCode, 400);

  let createdPayload = null;
  const origCreate = Project.create;
  Project.create = async (p) => {
    createdPayload = p;
    return { _id: 'p1', ...p };
  };
  try {
    const resOk = createRes();
    await projectController.create(
      { body: { name: ' Core API ', environment: 'prod', extraHackField: 'bad' } },
      resOk,
      (e) => { throw e; }
    );
    assert.equal(resOk.statusCode, 201);
    assert.deepEqual(createdPayload, { name: 'Core API', environment: 'prod' });
  } finally {
    Project.create = origCreate;
  }
});

test('computeMetrics returns 0% success/pass rates when no runs exist', () => {
  const empty = reportController._helpers.computeMetrics([], [], [], []);
  assert.equal(empty.deploymentSuccessRate, 0);
  assert.equal(empty.pipelinePassRate, 0);

  const sample = reportController._helpers.computeMetrics(
    [{ status: 'successful' }, { status: 'failed' }],
    [{ status: 'success' }, { status: 'success' }, { status: 'failed' }],
    [{ status: 'ONLINE' }, { status: 'OFFLINE' }],
    [{ status: 'OPEN' }, { status: 'RESOLVED' }]
  );
  assert.equal(sample.deploymentSuccessRate, 50);
  assert.equal(sample.pipelinePassRate, 67);
  assert.equal(sample.onlineServers, 1);
  assert.equal(sample.openIncidents, 1);
});
