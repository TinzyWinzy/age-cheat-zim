const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const pino = require('pino');
const pinoHttp = require('pino-http');
const container = require('./infrastructure/config/container');
const { createRouter } = require('./interface/routes');
const { errorHandler } = require('./interface/middleware/error-handler');
const { createAndSeed } = require('../init-db');

const env = container.env;
const logger = pino({
  level: env.logLevel,
  transport: env.nodeEnv !== 'production'
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
});

const app = express();

// Trust Vercel's proxy so req.ip and rate limiting work behind the edge
app.set('trust proxy', 1);

app.use(pinoHttp({ logger }));

app.use(cors({
  origin: env.cors.origins,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));

// Tiered rate limiter: verify endpoints get a higher limit for tournament bursts
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' } },
  skip: (req) => req.path === '/verify' || req.path.startsWith('/verify/'),
  validate: { forwardedHeader: false },
});
app.use('/api', apiLimiter);

// Higher limit for verification endpoints (tournament bursts)
const verifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.rateLimit.verifyMax || 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many verification requests, please try again later.' } },
  validate: { forwardedHeader: false },
});
app.use('/api/verify', verifyLimiter);

const registerLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.rateLimit.registerMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many registration attempts, please try again later.' } },
  validate: { forwardedHeader: false },
});

// Auth rate limiter: stricter limit for login attempts.
// Successful logins do not consume the budget (skipSuccessfulRequests), so
// legitimate role switching and session refreshes are never throttled,
// while failed attempts still count toward the limit and the per-account
// lockout in the auth controller remains the primary brute force defence.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts, please try again later.' } },
  validate: { forwardedHeader: false },
});
app.use('/api/auth', authLimiter);

// Health endpoint
app.get('/api/health', async (req, res) => {
  const checks = { status: 'ok', timestamp: new Date().toISOString(), services: {} };
  try {
    await container.db.query('SELECT 1');
    checks.services.database = 'ok';
  } catch (err) {
    checks.services.database = 'error';
    checks.status = 'degraded';
  }
  try {
    if (!env.faceService.extractUrl) {
      // Face extraction runs in the browser (face-api.js); no server-side service.
      checks.services.face_service = 'client-side';
    } else {
      const fetch = require('node-fetch');
      const faceResp = await fetch(env.faceService.extractUrl.replace('/extract-embedding', '/'), { timeout: 5000 });
      checks.services.face_service = faceResp.ok ? 'ok' : 'error';
      if (!faceResp.ok) { checks.status = 'degraded'; }
    }
  } catch (err) {
    checks.services.face_service = 'unreachable';
    checks.status = 'degraded';
  }
  try {
    if (!env.blockchain.rpcUrl) {
      checks.services.blockchain = { status: 'not-configured', blockNumber: null };
    } else {
      const { ethers } = require('ethers');
      const provider = new ethers.JsonRpcProvider(env.blockchain.rpcUrl, undefined, { staticNetwork: true });
      const blockNumber = await Promise.race([
        provider.getBlockNumber(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
      ]);
      checks.services.blockchain = { status: 'ok', blockNumber };
    }
  } catch (err) {
    checks.services.blockchain = { status: 'unreachable', blockNumber: null };
  }
  res.status(checks.status === 'ok' ? 200 : 503).json(checks);
});

app.use('/api/register-athlete', registerLimiter);

// Mount clean architecture routes
const newRouter = createRouter(container);
app.use('/api', newRouter);

// Error handler must be last
app.use(errorHandler);

const startServer = async () => {
  try {
    await createAndSeed();
    const port = env.port;
    app.listen(port, () => {
      logger.info({ port, arch: 'clean' }, 'Server is running');
    });
  } catch (error) {
    logger.error(error, 'Failed to start server');
    process.exit(1);
  }
};

module.exports = { app, startServer, logger };
