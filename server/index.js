const express = require('express');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const config = require('./config/config');
const { connectDB, disconnectDB } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const parseAllowedOrigins = (rawValue, nodeEnv = process.env.NODE_ENV) => {
  const defaults = ['http://localhost:3000', 'http://localhost:5173'];
  const parsed = (typeof rawValue === 'string' && rawValue.trim() ? rawValue : defaults.join(','))
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (nodeEnv === 'production') {
    return parsed.filter((o) => o !== '*');
  }
  return parsed;
};

const app = express();

// Security and utility middleware
app.use(helmet({
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: false
}));
const allowedOrigins = parseAllowedOrigins(process.env.CORS_ORIGINS, config.NODE_ENV);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return cb(null, true);
    const err = new Error('Origin not allowed by CORS policy');
    err.statusCode = 403;
    return cb(err);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan('dev'));

// Master REST API Router
app.use('/api', require('./routes/api'));

// Serve client in production if built
const clientDist = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Error handling middleware
app.use(errorHandler);

// Start server
const startServer = async () => {
  await connectDB();
  const server = app.listen(config.PORT, () => {
    console.log('================================================================');
    console.log(`[DevOpsHub Core] Server listening on http://localhost:${config.PORT}`);
    console.log(`[DevOpsHub Core] Environment: ${config.NODE_ENV}`);
    console.log('================================================================');
  });

  const shutdown = async (signal) => {
    console.log(`[DevOpsHub Core] ${signal} received, closing server...`);
    server.close(async () => {
      if (typeof disconnectDB === 'function') {
        await disconnectDB();
      }
      process.exit(0);
    });
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  return server;
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer, parseAllowedOrigins };
