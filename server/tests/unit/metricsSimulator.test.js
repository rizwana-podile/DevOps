const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const MetricsSimulator = require('../../engines/metricsSimulator');

describe('DevOpsHub MetricsSimulator', () => {
  it('returns bounded telemetry series matching requested point count', () => {
    const fixedNow = new Date('2026-06-15T12:30:00Z');
    const result = MetricsSimulator.getLiveMetrics({ points: 6, stepMinutes: 10, now: fixedNow });
    assert.equal(result.timestamps.length, 6);
    assert.equal(result.timestamps[5], '12:30');
    assert.equal(result.timestamps[4], '12:20');
    for (const v of result.cpu) assert.ok(v >= 0 && v <= 100);
    for (const v of result.memory) assert.ok(v >= 0 && v <= 100);
    for (const v of result.network) assert.ok(v >= 0);
    assert.ok(result.summary.peakRps >= 1400 && result.summary.peakRps < 1800);
  });

  it('clamps out-of-range point counts and tolerates invalid options', () => {
    const clamped = MetricsSimulator.getLiveMetrics({ points: 999, stepMinutes: -5, now: new Date('invalid') });
    assert.equal(clamped.timestamps.length, 144);
    const fallback = MetricsSimulator.getLiveMetrics({ points: 0 });
    assert.equal(fallback.timestamps.length, 1);
  });
});
