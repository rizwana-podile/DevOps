const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const models = [
  'User', 'Project', 'Repository', 'Pipeline', 'PipelineRun', 'Build',
  'Deployment', 'Server', 'Container', 'Cluster', 'Workload', 'Alert', 'Incident', 'Release'
];
const loaded = {};
for (const m of models) {
  loaded[m] = require(`../../models/${m}`);
}
const MetricsSimulator = require('../../engines/metricsSimulator');
const controller = require('../../controllers/dashboardController');

const makeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.body = data; return res; };
  return res;
};

describe('dashboardController computed metrics', () => {
  it('computes real qualityScore and returns 0% successRate when empty', async () => {
    for (const m of models) loaded[m].find = async () => [];
    loaded.Build.find = async () => [
      { status: 'success' }, { status: 'success' }, { status: 'success' }, { status: 'failed' }
    ];
    loaded.Repository.find = async () => [{ name: 'api', commits: null, pullRequests: 'invalid' }];
    MetricsSimulator.getLiveMetrics = () => ({ cpu: 10 });

    const res = makeRes();
    await controller.getDashboardStats({ query: {} }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.developer.qualityScore, 75);
    assert.equal(res.body.data.releaseOps.successRate, 0);
    assert.equal(res.body.data.devopsEngineer.serversHealth, 0);
    assert.deepEqual(res.body.data.developer.recentCommits, []);
  });
});
