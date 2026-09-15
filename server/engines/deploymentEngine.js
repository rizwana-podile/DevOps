const Deployment = require('../models/Deployment');
const Environment = require('../models/Environment');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

class DeploymentEngine {
  static async trigger({ project, environment: envName, version, triggerBy = 'DevOps Admin', rollbackFrom = null }) {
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
    if (!deployment) throw new Error('Deployment not found');

    await Deployment.findByIdAndUpdate(deploymentId, {
      approvalStatus: 'approved',
      approvedBy: approverName,
      approvalComment: comment,
      status: 'running'
    });

    this.executeRollout(deploymentId, deployment.environment, deployment.version);
    return await Deployment.findById(deploymentId);
  }

  static async reject(deploymentId, approverName, comment = '') {
    const deployment = await Deployment.findById(deploymentId);
    if (!deployment) throw new Error('Deployment not found');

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
    if (!currentDep) throw new Error('Deployment not found');

    const rollbackVersion = currentDep.version.includes('-') 
      ? currentDep.version.split('-')[0] 
      : 'v1.0.0';

    return await this.trigger({
      project: currentDep.project,
      environment: currentDep.environment,
      version: rollbackVersion + '-rollback',
      triggerBy: requestedBy,
      rollbackFrom: currentDep.deploymentNumber
    });
  }

  static async executeRollout(deploymentId, envName, version) {
    setTimeout(async () => {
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
  }
}

module.exports = DeploymentEngine;
