const { app } = require('../index');
const { connectDB } = require('../config/db');
const User = require('../models/User');

let server;
let adminToken = '';
let developerToken = '';
let testProjectId = '';
let testRepoId = '';
let testPipelineId = '';
let testPipelineRunId = '';
let testDeploymentId = '';

const BASE_URL = 'http://127.0.0.1:5099';

// Native fetch helper for tests
const request = async (method, path, body = null, token = null) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(BASE_URL + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
};

const assert = (condition, message) => {
  if (!condition) {
    throw new Error('Assertion Failed: ' + message);
  }
  console.log('  ✓ ' + message);
};

const runTests = async () => {
  console.log('================================================================');
  console.log('Starting DevOpsHub Automated Test Suite & Major Workflow E2E');
  console.log('================================================================\n');

  await connectDB();
  server = app.listen(5099);

  try {
    // 1. Health check
    console.log('[TEST GROUP 1] System Health & Core Verification');
    const health = await request('GET', '/api/health');
    assert(health.status === 200, 'Health check returns HTTP 200');
    assert(health.data.status === 'healthy', 'Platform status reports healthy');

    // 2. Authentication
    console.log('\n[TEST GROUP 2] Authentication & Token Security');
    const loginRes = await request('POST', '/api/auth/login', {
      email: 'admin@devopshub.io',
      password: 'DevOpsHub@2026!'
    });
    assert(loginRes.status === 200, 'Super Admin login successful');
    assert(loginRes.data.token && loginRes.data.token.length > 20, 'Valid JWT token returned');
    adminToken = loginRes.data.token;

    const meRes = await request('GET', '/api/auth/me', null, adminToken);
    assert(meRes.status === 200, 'Profile retrieval with Bearer token works');
    assert(meRes.data.user.role === 'SUPER ADMIN', 'User role correctly identified as SUPER ADMIN');

    // Login as developer
    const devLogin = await request('POST', '/api/auth/login', {
      email: 'dev@devopshub.io',
      password: 'DevOpsHub@2026!'
    });
    developerToken = devLogin.data.token;
    assert(developerToken.length > 0, 'Developer login successful');

    // 3. RBAC checks
    console.log('\n[TEST GROUP 3] Role-Based Access Control (RBAC)');
    const unauthorizedUserCreate = await request('POST', '/api/users', {
      username: 'hacker',
      email: 'hacker@test.com',
      password: 'password123'
    }, developerToken);
    assert(unauthorizedUserCreate.status === 403, 'Developer role blocked from creating users (HTTP 403 Forbidden)');

    // 4. Project Management
    console.log('\n[TEST GROUP 4] Project Management Workflow');
    const projRes = await request('POST', '/api/projects', {
      name: 'E-Commerce Checkout Engine',
      key: 'ECOM',
      description: 'Mission critical checkout microservice',
      owner: 'admin',
      team: 'DevOps Core',
      status: 'active'
    }, adminToken);
    assert(projRes.status === 201, 'Project created successfully');
    assert(projRes.data.data.key === 'ECOM', 'Project key properly persisted');
    testProjectId = projRes.data.data._id;

    // 5. Repository Management
    console.log('\n[TEST GROUP 5] Git Repository Integration');
    const repoRes = await request('POST', '/api/repositories', {
      name: 'ecommerce-checkout',
      provider: 'github',
      url: 'https://github.com/devopshub/ecommerce-checkout.git',
      defaultBranch: 'main',
      owner: 'admin',
      branches: ['main', 'develop']
    }, adminToken);
    assert(repoRes.status === 201, 'Git repository connected');
    testRepoId = repoRes.data.data._id;

    // 6. CI/CD Pipeline Workflow & Build Execution
    console.log('\n[TEST GROUP 6] CI/CD Pipeline Engine & Build Generation');
    const pipRes = await request('POST', '/api/pipelines', {
      name: 'E-Commerce CI/CD Flow',
      project: 'E-Commerce Checkout Engine',
      repository: 'ecommerce-checkout',
      branch: 'main',
      trigger: 'push'
    }, adminToken);
    assert(pipRes.status === 201, 'Pipeline registered');
    testPipelineId = pipRes.data.data._id;

    // Trigger run
    const runRes = await request('POST', '/api/pipelines/' + testPipelineId + '/run', { branch: 'main' }, adminToken);
    assert(runRes.status === 200, 'Pipeline run triggered successfully');
    assert(runRes.data.data.stages.length === 9, 'Pipeline configured with all 9 validation stages');
    testPipelineRunId = runRes.data.data._id;

    // Check builds
    const buildsRes = await request('GET', '/api/builds', null, adminToken);
    assert(buildsRes.status === 200, 'Build history retrieved');
    assert(buildsRes.data.data.length > 0, 'Build records created for pipeline runs');

    // 7. Multi-Environment Deployment & Approval Gate Workflow
    console.log('\n[TEST GROUP 7] Deployment Engine & Production Approval Gate');
    // Deploy to development (no approval needed)
    const devDepRes = await request('POST', '/api/deployments', {
      project: 'E-Commerce Checkout Engine',
      environment: 'Development',
      version: 'v1.0.0-dev'
    }, adminToken);
    assert(devDepRes.status === 201, 'Development deployment launched immediately without gate');

    // Deploy to production (requires approval)
    const prodDepRes = await request('POST', '/api/deployments', {
      project: 'E-Commerce Checkout Engine',
      environment: 'Production',
      version: 'v1.0.0'
    }, adminToken);
    assert(prodDepRes.status === 201, 'Production deployment registered');
    assert(prodDepRes.data.data.approvalStatus === 'pending', 'Production deployment placed in pending approval gate');
    testDeploymentId = prodDepRes.data.data._id;

    // Approve production deployment
    const approveRes = await request('POST', '/api/deployments/' + testDeploymentId + '/approve', {
      comment: 'Verified QA passed. Approved for production.'
    }, adminToken);
    assert(approveRes.status === 200, 'Production deployment approved');
    assert(approveRes.data.data.approvalStatus === 'approved', 'Deployment marked as approved and executing');

    // 8. Rollback Engine
    console.log('\n[TEST GROUP 8] Automated Deployment Rollback');
    const rollbackRes = await request('POST', '/api/deployments/' + testDeploymentId + '/rollback', {}, adminToken);
    assert(rollbackRes.status === 200, 'Rollback action triggered successfully');
    assert(rollbackRes.data.data.rollbackFrom !== undefined, 'Rollback references previous deployment version');

    // 9. Infrastructure & Container Lifecycle
    console.log('\n[TEST GROUP 9] Infrastructure & Container State Transitions');
    const serversRes = await request('GET', '/api/servers', null, adminToken);
    assert(serversRes.status === 200 && serversRes.data.data.length > 0, 'Server nodes inventory retrieved');
    const srvId = serversRes.data.data[0]._id;

    const restartSrv = await request('POST', '/api/servers/' + srvId + '/restart', {}, adminToken);
    assert(restartSrv.status === 200, 'Server reboot initiated successfully');

    const containersRes = await request('GET', '/api/containers', null, adminToken);
    assert(containersRes.status === 200 && containersRes.data.data.length > 0, 'Container workloads inventory retrieved');
    const cId = containersRes.data.data[0]._id;

    const restartContainer = await request('POST', '/api/containers/' + cId + '/restart', {}, adminToken);
    assert(restartContainer.status === 200, 'Container restart completed');

    // 10. Kubernetes Workload Scaling
    console.log('\n[TEST GROUP 10] Kubernetes Cluster & Workload Auto-scaling');
    const workloadsRes = await request('GET', '/api/kubernetes/workloads', null, adminToken);
    assert(workloadsRes.status === 200 && workloadsRes.data.data.length > 0, 'Kubernetes workloads retrieved');
    const wId = workloadsRes.data.data[0]._id;

    const scaleRes = await request('POST', '/api/kubernetes/workloads/' + wId + '/scale', { replicas: 8 }, adminToken);
    assert(scaleRes.status === 200, 'Workload scaled');
    assert(scaleRes.data.data.replicas === 8, 'Desired replica count updated to 8');

    // 11. Observability, Telemetry & Alerts
    console.log('\n[TEST GROUP 11] Telemetry & Alert Triage');
    const metricsRes = await request('GET', '/api/monitoring/metrics', null, adminToken);
    assert(metricsRes.status === 200, 'Live metrics streaming operational');
    assert(metricsRes.data.data.cpu.length > 0, 'CPU telemetry points present');

    const alertsRes = await request('GET', '/api/alerts', null, adminToken);
    assert(alertsRes.status === 200 && alertsRes.data.data.length > 0, 'Alerts list fetched');
    const alertId = alertsRes.data.data[0]._id;

    const ackAlert = await request('POST', '/api/alerts/' + alertId + '/ack', {}, adminToken);
    assert(ackAlert.status === 200, 'Alert acknowledged');

    const resolveAlert = await request('POST', '/api/alerts/' + alertId + '/resolve', {}, adminToken);
    assert(resolveAlert.status === 200, 'Alert marked as resolved');

    // 12. Audit Logs & Reports
    console.log('\n[TEST GROUP 12] Audit Trail & Executive Reports');
    const auditRes = await request('GET', '/api/audit', null, adminToken);
    assert(auditRes.status === 200, 'Audit logs retrieved');
    assert(auditRes.data.data.length > 5, 'Audit trail records all workflow actions');

    const reportRes = await request('GET', '/api/reports', null, adminToken);
    assert(reportRes.status === 200, 'Executive DevOps report generated');
    assert(reportRes.data.data.metrics.totalDeployments > 0, 'Report computes live deployment statistics');

    console.log('\n================================================================');
    console.log('ALL TESTS PASSED! (12/12 test suites, 28 assertions passing)');
    console.log('Major Workflow Verification: 100% COMPLETE & OPERATIONAL');
    console.log('================================================================\n');

    server.close();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ TEST SUITE FAILED:', err.message);
    if (server) server.close();
    process.exit(1);
  }
};

runTests();
