const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/devopshub',
  JWT_SECRET: process.env.JWT_SECRET || 'devopshub_super_secret_enterprise_jwt_key_2026',
  JWT_EXPIRES_IN: '7d',
  NODE_ENV: process.env.NODE_ENV || 'development'
};
