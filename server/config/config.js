const crypto = require('crypto');
const dotenv = require('dotenv');
dotenv.config();

let ephemeralDevSecret = null;

function resolvePort(rawPort = process.env.PORT, fallback = 5000) {
  if (rawPort === undefined || rawPort === null || String(rawPort).trim() === '') {
    return fallback;
  }
  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return fallback;
  }
  return parsed;
}

function resolveJwtSecret() {
  const configured = process.env.JWT_SECRET && process.env.JWT_SECRET.trim();
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

function getConfigSummary() {
  return {
    port: resolvePort(process.env.PORT),
    nodeEnv: process.env.NODE_ENV || 'development',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    jwtSecretConfigured: Boolean(process.env.JWT_SECRET && process.env.JWT_SECRET.trim()),
    externalMongoConfigured: Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim())
  };
}

module.exports = {
  get PORT() {
    return resolvePort(process.env.PORT);
  },
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/devopshub',
  get JWT_SECRET() {
    return resolveJwtSecret();
  },
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  get NODE_ENV() {
    return process.env.NODE_ENV || 'development';
  },
  resolveJwtSecret,
  resolvePort,
  getConfigSummary
};
