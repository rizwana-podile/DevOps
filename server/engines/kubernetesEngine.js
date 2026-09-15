const Workload = require('../models/Workload');
const Cluster = require('../models/Cluster');

class KubernetesEngine {
  static async scale(workloadId, newReplicas) {
    const workload = await Workload.findById(workloadId);
    if (!workload) throw new Error('Workload not found');

    const count = Math.max(0, parseInt(newReplicas, 10) || 1);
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
    if (!workload) throw new Error('Workload not found');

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

    setTimeout(async () => {
      await Workload.findByIdAndUpdate(workloadId, {
        status: 'RUNNING'
      });
    }, 1500);

    return await Workload.findById(workloadId);
  }
}

module.exports = KubernetesEngine;
