const Workload = require('../models/Workload');

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

class KubernetesEngine {
  static async scale(workloadId, newReplicas) {
    const workload = await Workload.findById(workloadId);
    if (!workload) throw createHttpError('Workload not found', 404);

    if (newReplicas === undefined || newReplicas === null || newReplicas === '') {
      throw createHttpError('replicas must be a non-negative integer', 400);
    }
    const parsed = Number(newReplicas);
    if (!Number.isInteger(parsed) || parsed < 0) {
      throw createHttpError('replicas must be a non-negative integer', 400);
    }

    const count = parsed;
    const updatedEvents = [
      ...(workload.events || []),
      {
        type: 'Normal',
        reason: 'ScalingReplicaSet',
        message: 'Scaled workload ' + workload.name + ' from ' + workload.replicas + ' to ' + count + ' replicas',
        timestamp: new Date()
      }
    ];

    return await Workload.findByIdAndUpdate(workloadId, {
      replicas: count,
      availableReplicas: count,
      events: updatedEvents,
      status: count === 0 ? 'STOPPED' : 'RUNNING'
    });
  }

  static async restart(workloadId) {
    const workload = await Workload.findById(workloadId);
    if (!workload) throw createHttpError('Workload not found', 404);

    const updatedEvents = [
      ...(workload.events || []),
      {
        type: 'Normal',
        reason: 'RestartingDeployment',
        message: 'Rolling restart triggered for ' + workload.name,
        timestamp: new Date()
      }
    ];

    await Workload.findByIdAndUpdate(workloadId, {
      status: 'SCALING',
      events: updatedEvents
    });

    const timer = setTimeout(async () => {
      try {
        await Workload.findByIdAndUpdate(workloadId, {
          status: 'RUNNING'
        });
      } catch (err) {
        console.error('Workload restart completion failed:', err.message);
      }
    }, 1500);
    if (typeof timer.unref === 'function') timer.unref();

    return await Workload.findById(workloadId);
  }
}

module.exports = KubernetesEngine;
