const Pipeline = require('../models/Pipeline');
const PipelineRun = require('../models/PipelineRun');
const Build = require('../models/Build');
const Notification = require('../models/Notification');

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

class PipelineEngine {
  static async run(pipelineId, trigger = 'manual', branchOverride = null, author = 'DevOps Admin') {
    const pipeline = await Pipeline.findById(pipelineId);
    if (!pipeline) throw createHttpError('Pipeline not found', 404);

    const pipelineName = pipeline.name || 'pipeline';
    const branch = branchOverride || pipeline.branch || 'main';
    const runNumber = (pipeline.totalRuns || 0) + 1;
    const commitHash = Math.random().toString(16).substring(2, 10);
    const commitMessage = `Workflow trigger: ${trigger} run #${runNumber} on ${branch}`;

    const stageTemplates = [
      { id: 'source', name: 'Source', duration: 3, logs: [
        'git clone --depth 1 ' + (pipeline.repository || 'repo.git'),
        'Checking out branch: ' + branch,
        'Commit: ' + commitHash + ' (' + commitMessage + ')',
        'Repository workspace synchronized successfully.'
      ]},
      { id: 'install', name: 'Install', duration: 5, logs: [
        'npm ci --prefer-offline --no-audit',
        'Fetching dependencies: 1,420 packages discovered',
        'Auditing production dependencies: 0 vulnerabilities found',
        'Dependency tree cached in 4.8s.'
      ]},
      { id: 'build', name: 'Build', duration: 8, logs: [
        'vite build --mode production',
        'Transforming TypeScript & JSX modules (128 chunks)',
        'Optimizing chunks and code splitting',
        'Generated bundle assets: app.min.js (420kb), vendor.min.js (890kb)',
        'Build artifacts compiled successfully.'
      ]},
      { id: 'test', name: 'Test', duration: 6, logs: [
        'Running Vitest & Supertest suites',
        'PASS tests/auth.test.js (8 passed)',
        'PASS tests/pipeline.test.js (12 passed)',
        'PASS tests/deployment.test.js (10 passed)',
        'Total: 30 passed, 0 failed, 100% test pass rate.'
      ]},
      { id: 'code_quality', name: 'Code Quality', duration: 4, logs: [
        'SonarQube code analysis started',
        'Code smells: 0 | Bugs: 0 | Vulnerabilities: 0',
        'Test coverage: 92.4% (Threshold: >80%)',
        'Quality Gate status: PASSED'
      ]},
      { id: 'security_scan', name: 'Security Scan', duration: 4, logs: [
        'Trivy & Snyk vulnerability scan running',
        'Scanning container base image & lockfiles',
        'Severity summary: Low: 0, Med: 0, High: 0, Critical: 0',
        'Compliance status: PASSED'
      ]},
      { id: 'package', name: 'Package', duration: 6, logs: [
        'docker build -t devopshub/' + (pipelineName.toLowerCase().replace(/\s+/g, '-')) + ':v' + runNumber + ' .',
        'Exporting container image layers: 7/7 complete',
        'Pushing image to enterprise registry: registry.devopshub.io',
        'Image digest: sha256:' + Math.random().toString(16).substring(2, 14)
      ]},
      { id: 'deploy', name: 'Deploy', duration: 5, logs: [
        'Deploying workload to Development cluster namespace',
        'Applying Kubernetes manifests: deployment.yaml, service.yaml',
        'Rolling update in progress: 3/3 pods updated',
        'Deployment rollout status: complete'
      ]},
      { id: 'verify', name: 'Verify', duration: 3, logs: [
        'Executing synthetic health checks: GET https://app-dev.internal/healthz',
        'HTTP status: 200 OK (Latency: 18ms)',
        'Smoke tests: All 5 validation checks passed.',
        'Pipeline workflow executed with 100% success.'
      ]}
    ];

    const runStages = stageTemplates.map(s => ({
      id: s.id,
      name: s.name,
      status: 'pending',
      durationSeconds: 0,
      logs: [],
      startedAt: null,
      finishedAt: null
    }));

    const pipelineRun = await PipelineRun.create({
      pipelineId: String(pipeline._id),
      pipelineName: pipeline.name,
      projectName: pipeline.project,
      runNumber,
      trigger,
      branch,
      commitHash,
      commitMessage,
      author,
      status: 'running',
      stages: runStages,
      artifacts: [
        { name: 'build-assets-v' + runNumber + '.tar.gz', sizeBytes: 1420580, downloadUrl: '/api/builds/artifacts/' + runNumber },
        { name: 'test-report-v' + runNumber + '.xml', sizeBytes: 48920, downloadUrl: '/api/builds/artifacts/' + runNumber + '/tests' }
      ],
      durationSeconds: 0,
      startedAt: new Date()
    });

    const buildRecord = await Build.create({
      buildNumber: 'BUILD-' + runNumber + '-' + commitHash.substring(0, 6).toUpperCase(),
      pipelineId: String(pipeline._id),
      pipelineName: pipeline.name,
      projectName: pipeline.project,
      branch,
      commitHash,
      commitMessage,
      author,
      status: 'running',
      durationSeconds: 0,
      artifacts: [
        { name: 'app-bundle.tar.gz', size: '1.4 MB', type: 'application/gzip' },
        { name: 'container-manifest.json', size: '12 KB', type: 'application/json' }
      ],
      testSummary: { total: 30, passed: 30, failed: 0, skipped: 0, coveragePercent: 92.4 },
      logs: ['Build started for ' + pipeline.name + ' #' + runNumber],
      startedAt: new Date()
    });

    // Execute stages sequentially in background
    (async () => {
      let totalDuration = 0;
      for (let i = 0; i < stageTemplates.length; i++) {
        const tpl = stageTemplates[i];
        
        // Refresh run state to check if cancelled
        const currentRun = await PipelineRun.findById(pipelineRun._id);
        if (currentRun && currentRun.status === 'cancelled') {
          return;
        }

        runStages[i].status = 'running';
        runStages[i].startedAt = new Date();
        runStages[i].logs = ['[' + new Date().toISOString() + '] Stage ' + tpl.name + ' initiated...'];
        
        await PipelineRun.findByIdAndUpdate(pipelineRun._id, {
          stages: runStages,
          status: 'running'
        });

        // Stage execution time simulation
        await new Promise((r) => {
          const timer = setTimeout(r, 600);
          if (typeof timer.unref === 'function') timer.unref();
        });

        const postWaitRun = await PipelineRun.findById(pipelineRun._id);
        if (!postWaitRun || postWaitRun.status === 'cancelled') {
          return;
        }

        totalDuration += tpl.duration;
        runStages[i].status = 'success';
        runStages[i].durationSeconds = tpl.duration;
        runStages[i].finishedAt = new Date();
        runStages[i].logs.push(...tpl.logs.map(l => '[' + new Date().toISOString() + '] ' + l));

        await PipelineRun.findByIdAndUpdate(pipelineRun._id, {
          stages: runStages,
          durationSeconds: totalDuration
        });
      }

      const finalCheck = await PipelineRun.findById(pipelineRun._id);
      if (!finalCheck || finalCheck.status === 'cancelled') {
        return;
      }

      // Mark complete
      await PipelineRun.findByIdAndUpdate(pipelineRun._id, {
        status: 'success',
        durationSeconds: totalDuration,
        finishedAt: new Date()
      });

      await Build.findByIdAndUpdate(buildRecord._id, {
        status: 'success',
        durationSeconds: totalDuration,
        finishedAt: new Date(),
        logs: stageTemplates.flatMap(s => s.logs)
      });

      await Pipeline.findByIdAndUpdate(pipeline._id, {
        totalRuns: runNumber,
        lastRunAt: new Date(),
        lastStatus: 'success',
        successRate: 98
      });

      await Notification.create({
        title: 'Pipeline Run #' + runNumber + ' Succeeded',
        message: 'Pipeline ' + pipelineName + ' completed successfully on branch ' + branch,
        type: 'pipeline',
        link: '/pipelines'
      });
    })().catch(err => console.error('Pipeline async execution error:', err));

    return pipelineRun;
  }

  static async cancel(runId) {
    const run = await PipelineRun.findById(runId);
    if (!run) throw createHttpError('Pipeline run not found', 404);
    if (run.status === 'success' || run.status === 'failed' || run.status === 'cancelled') {
      throw createHttpError(`Cannot cancel pipeline run with status '${run.status}'`, 409);
    }

    const updatedStages = (run.stages || []).map(s => {
      if (s.status === 'running' || s.status === 'pending') {
        return { ...s, status: 'cancelled' };
      }
      return s;
    });

    return await PipelineRun.findByIdAndUpdate(runId, {
      status: 'cancelled',
      stages: updatedStages,
      finishedAt: new Date()
    });
  }
}

module.exports = PipelineEngine;
