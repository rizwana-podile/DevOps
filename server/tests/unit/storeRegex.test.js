const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const store = require('../../config/store');

describe('DataStore safe regex filtering', () => {
  it('handles unbalanced regex syntax without throwing', () => {
    const col = '__unit_test_items';
    store.data[col] = [{ _id: '1', name: 'api-[gateway' }, { _id: '2', name: 'worker' }];
    const matched = store.find(col, { name: { $regex: '[gateway', $options: 'i' } });
    assert.equal(matched.length, 1);
    assert.equal(matched[0]._id, '1');
    delete store.data[col];
  });
});
