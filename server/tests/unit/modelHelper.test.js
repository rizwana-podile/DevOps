const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');
const createModel = require('../../models/modelHelper');

describe('DataStore query operators and UniversalModel embedded queries', () => {
  const colName = 'UnitQueryModel';
  const TestModel = createModel(colName, { name: String, score: Number, secret: String });
  const prevEmbedded = global.__DEVOPSHUB_USE_EMBEDDED_STORE__;

  beforeEach(() => {
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    store.data[colName] = [
      { _id: '1', name: 'alpha', score: 10, secret: 's1' },
      { _id: '2', name: 'beta', score: 30, secret: 's2' },
      { _id: '3', name: 'gamma', score: 20, secret: 's3' }
    ];
  });

  afterEach(() => {
    delete store.data[colName];
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = prevEmbedded;
  });

  it('supports $or, $and, and numeric comparison operators in store.find', () => {
    const orMatched = store.find(colName, { $or: [{ name: 'alpha' }, { score: { $gte: 30 } }] });
    assert.deepEqual(orMatched.map((d) => d._id), ['1', '2']);

    const rangeMatched = store.find(colName, { score: { $gt: 10, $lt: 30 } });
    assert.deepEqual(rangeMatched.map((d) => d._id), ['3']);
  });

  it('applies skip before limit regardless of chain order and supports select projection', async () => {
    const limitThenSkip = await TestModel.find().sort({ score: 1 }).limit(1).skip(1);
    const skipThenLimit = await TestModel.find().sort({ score: 1 }).skip(1).limit(1);
    assert.equal(limitThenSkip.length, 1);
    assert.equal(limitThenSkip[0]._id, '3');
    assert.equal(skipThenLimit[0]._id, '3');

    const excluded = await TestModel.find({ name: 'alpha' }).select('-secret');
    assert.equal(excluded[0].secret, undefined);
    assert.equal(excluded[0].name, 'alpha');

    const included = await TestModel.find({ name: 'beta' }).select('name');
    assert.deepEqual(Object.keys(included[0]).sort(), ['_id', 'name']);
  });
});
