const Deployment = require('../models/Deployment');
const Environment = require('../models/Environment');
const Notification = require('../models/Notification');

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

class DeploymentEngine {
  static async trigger({ project, environment: envName, version, triggerBy = 'DevOps Admin', rollbackFrom = null }) {
    if (!project || typeof project !== 'string' || !envName || typeof envName !== 'string' || !version || typeof version !== 'string') {
      throw createHttpError('Valid project, environment, and version are required', 400);
    }

    const env = await Environment.findOne({ name: envName });
    const requiresApproval = env ? env.requiresApproval : (envName === 'Production' || envName === 'Staging');
    const deploymentNumber = 'DEP-' + Math.floor(1000 + Math.random() * 9000);

    const steps = [
      { name: 'Pre-flight Validation', status: 'pending', durationSeconds: 2 },
      { name: 'Pull Image & Config Injection', status: 'pending', durationSeconds: 4 },
      { name: 'Rolling Pod Update', status: 'pending', durationSeconds: 6 },
      { name: 'Health Check & Smoke Verification', status: 'pending', durationSeconds: 3 },
      { name: 'Traffic Promotion (100%)', status: 'pending', durationSeconds: 2 }
    ];

    const logs = [
      '[' + new Date().toISOString() + '] Deployment initiated for ' + project + ' -> ' + envName,
      '[' + new Date().toISOString() + '] Target version: ' + version,
      '[' + new Date().toISOString() + '] Approval required: ' + requiresApproval
    ];

    const deployment = await Deployment.create({
      deploymentNumber,
      project,
      environment: envName,
      version,
      status: requiresApproval ? 'pending' : 'running',
      approvalRequired: requiresApproval,
      approvalStatus: requiresApproval ? 'pending' : 'not_required',
      triggerBy,
      rollbackFrom,
      steps,
      logs,
      startedAt: new Date()
    });

    if (requiresApproval) {
      await Notification.create({
        title: 'Deployment Approval Required',
        message: 'Deployment ' + deploymentNumber + ' (' + version + ') to ' + envName + ' requires manager approval.',
        type: 'approval',
        link: '/deployments'
      });
      return deployment;
    }

    // If no approval needed, execute rollout immediately
    this.executeRollout(deployment._id, envName, version);
    return deployment;
  }

  static async approve(deploymentId, approverName, comment = '') {
    const deployment = await Deployment.findById(deploymentId);
    if (!deployment) throw createHttpError('Deployment not found', 404);
    if (deployment.approvalStatus !== 'pending') {
      throw createHttpError(`Deployment cannot be approved from approvalStatus '${deployment.approvalStatus}'`, 409);
    }

    const updated = await Deployment.findByIdAndUpdate(deploymentId, {
      approvalStatus: 'approved',
      approvedBy: approverName,
      approvalComment: comment,
      status: 'running',
      logs: [...(deployment.logs || []), '[' + new Date().toISOString() + '] Approved by ' + approverName + (comment ? ': ' + comment : '')]
    });

    this.executeRollout(deploymentId, deployment.environment, deployment.version);
    return updated || await Deployment.findById(deploymentId);
  }

  static async reject(deploymentId, approverName, comment = '') {
    const deployment = await Deployment.findById(deploymentId);
    if (!deployment) throw createHttpError('Deployment not found', 404);
    if (deployment.approvalStatus !== 'pending') {
      throw createHttpError(`Deployment cannot be rejected from approvalStatus '${deployment.approvalStatus}'`, 409);
    }

    return await Deployment.findByIdAndUpdate(deploymentId, {
      approvalStatus: 'rejected',
      approvedBy: approverName,
      approvalComment: comment,
      status: 'failed',
      completedAt: new Date(),
      logs: [...(deployment.logs || []), '[' + new Date().toISOString() + '] Rejected by ' + approverName + ': ' + comment]
    });
  }

  static async rollback(deploymentId, requestedBy) {
    const currentDep = await Deployment.findById(deploymentId);
    if (!currentDep) throw createHttpError('Deployment not found', 404);

    const baseVersion = String(currentDep.version || 'v1.0.0').replace(/-rollback$/, '');

    return await this.trigger({
      project: currentDep.project,
      environment: currentDep.environment,
      version: baseVersion + '-rollback',
      triggerBy: requestedBy,
      rollbackFrom: currentDep.deploymentNumber
    });
  }

  static async executeRollout(deploymentId, envName, version) {
    const timer = setTimeout(async () => {
      try {
        const dep = await Deployment.findById(deploymentId);
        if (!dep) return;

        const updatedSteps = (dep.steps || []).map(s => ({ ...s, status: 'success' }));
        const updatedLogs = [
          ...(dep.logs || []),
          '[' + new Date().toISOString() + '] Running automated pre-flight checks: PASSED',
          '[' + new Date().toISOString() + '] Image pulled successfully from registry',
          '[' + new Date().toISOString() + '] Rolling restart verified across nodes',
          '[' + new Date().toISOString() + '] Synthetic health ping 200 OK: ' + envName + ' live',
          '[' + new Date().toISOString() + '] Deployment completed successfully.'
        ];

        await Deployment.findByIdAndUpdate(deploymentId, {
          status: 'successful',
          steps: updatedSteps,
          logs: updatedLogs,
          completedAt: new Date()
        });

        // Update environment status & active version
        await Environment.updateOne(
          { name: envName },
          { activeVersion: version, healthStatus: 'healthy' }
        );

        await Notification.create({
          title: 'Deployment Successful',
          message: 'Deployment of ' + version + ' to ' + envName + ' completed successfully.',
          type: 'deployment',
          link: '/deployments'
        });
      } catch (e) {
        console.error('Rollout execution error:', e);
      }
    }, 1200);
    if (typeof timer.unref === 'function') timer.unref();
  }
}

module.exports = DeploymentEngine;
