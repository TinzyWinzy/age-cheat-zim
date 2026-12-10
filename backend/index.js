require('dotenv').config();

const USE_OLD_ARCH = process.env.USE_OLD_ARCH === '1';

if (!USE_OLD_ARCH) {
  const { app, startServer } = require('./src/app');

  if (require.main === module) {
    startServer();
  }

  module.exports = app;
} else {
  const express = require('express');
  const cors = require('cors');
  const rateLimit = require('express-rate-limit');
  const pino = require('pino');
  const pinoHttp = require('pino-http');
  const apiRoutes = require('./routes');
  const { createAndSeed } = require('./init-db');
  const db = require('./db');

  const logger = pino({
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  });

  const app = express();

  app.use(pinoHttp({ logger }));

  const corsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(s => s.trim())
    : ['http://localhost:3000', 'http://localhost:3001'];

  app.use(cors({
    origin: corsOrigins,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  app.use(express.json({ limit: '10mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' } },
  });

  app.use('/api', apiLimiter);

  const registerLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: parseInt(process.env.REGISTER_RATE_LIMIT_MAX || '10', 10),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many registration attempts, please try again later.' } },
  });

  app.get('/api/health', async (req, res) => {
    const checks = { status: 'ok', timestamp: new Date().toISOString(), services: {} };

    try {
      await db.query('SELECT 1');
      checks.services.database = 'ok';
    } catch (err) {
      checks.services.database = 'error';
      checks.status = 'degraded';
    }

    try {
      const fetch = require('node-fetch');
      const faceResp = await fetch(process.env.FACE_SERVICE_URL || 'http://localhost:5001/', { timeout: 5000 });
      checks.services.face_service = faceResp.ok ? 'ok' : 'error';
      if (!faceResp.ok) { checks.status = 'degraded'; }
    } catch (err) {
      checks.services.face_service = 'unreachable';
      checks.status = 'degraded';
    }

    try {
      const { ethers } = require('ethers');
      const provider = new ethers.JsonRpcProvider(process.env.RPC_URL, undefined, { staticNetwork: true });
      const blockNumber = await Promise.race([
        provider.getBlockNumber(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
      ]);
      checks.services.blockchain = { status: 'ok', blockNumber };
    } catch (err) {
      checks.services.blockchain = { status: 'unreachable', blockNumber: null };
    }

    const httpStatus = checks.status === 'ok' ? 200 : 503;
    res.status(httpStatus).json(checks);
  });

  app.use('/api', registerLimiter);

  app.use('/api', apiRoutes);

  app.get('/', (req, res) => {
    res.json({ message: 'Age Verification System API is running!' });
  });

  const PORT = process.env.PORT || 3001;

  if (require.main === module) {
    const startServer = async () => {
      try {
        await createAndSeed();
        app.listen(PORT, () => {
          logger.info({ arch: 'legacy' }, `Server is running on port ${PORT}`);
        });
      } catch (error) {
        logger.error(error, 'Failed to start server');
        process.exit(1);
      }
    };
    startServer();
  }

  module.exports = app;
} 