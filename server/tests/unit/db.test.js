const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const db = require('../../config/db');

describe('DevOpsHub database lifecycle helpers', () => {
  const originalConnect = mongoose.connect;
  const originalDisconnect = mongoose.disconnect;

  afterEach(async () => {
    mongoose.connect = originalConnect;
    mongoose.disconnect = originalDisconnect;
    await db.disconnectDB();
  });

  it('activates embedded store fallback when MongoDB connection fails and resets on disconnectDB', async () => {
    mongoose.connect = async () => {
      throw new Error('ECONNREFUSED');
    };
    const conn = await db.connectDB();
    assert.equal(conn, null);
    assert.equal(db.isConnected(), true);
    assert.equal(db.getStorageMode(), 'embedded');

    await db.disconnectDB();
    assert.equal(db.isConnected(), false);
    assert.equal(db.getStorageMode(), 'disconnected');
    assert.equal(global.__DEVOPSHUB_USE_EMBEDDED_STORE__, false);
  });

  it('reports mongodb mode on successful connection and disconnects cleanly', async () => {
    let disconnected = false;
    mongoose.connect = async () => ({
      connection: { host: 'localhost', port: 27017, name: 'devopshub' }
    });
    mongoose.disconnect = async () => {
      disconnected = true;
    };
    const originalDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    try {
      const conn = await db.connectDB();
      assert.ok(conn);
      assert.equal(db.isConnected(), true);
      assert.equal(db.getStorageMode(), 'mongodb');

      await db.disconnectDB();
      assert.equal(disconnected, true);
      assert.equal(db.isConnected(), false);
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(mongoose.connection, 'readyState', originalDescriptor);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });
});
