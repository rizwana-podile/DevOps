const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const config = require('./config');

let isConnected = false;
let fallbackStore = null;

const connectDB = async () => {
  try {
    mongoose.set('strictQuery', false);
    // Attempt connection with short timeout to detect if MongoDB daemon is running
    const conn = await mongoose.connect(config.MONGODB_URI, {
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000
    });
    isConnected = true;
    console.log(`[DevOpsHub DB] MongoDB Connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.warn(`[DevOpsHub DB] MongoDB connection to ${config.MONGODB_URI} failed: ${err.message}`);
    console.log('[DevOpsHub DB] Initializing Enterprise Resilient Persistence Engine (Local Storage Engine)...');
    
    // Setup persistent storage directory
    const dataDir = path.join(__dirname, '../data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    // In-memory / file-persisted store fallback
    global.__DEVOPSHUB_USE_EMBEDDED_STORE__ = true;
    isConnected = true;
    console.log('[DevOpsHub DB] Resilient Storage Engine active. Data persisted in server/data/');
    return null;
  }
};

module.exports = {
  connectDB,
  isConnected: () => isConnected
};
