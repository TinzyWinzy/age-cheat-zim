require('dotenv').config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  logLevel: process.env.LOG_LEVEL || 'info',

  database: {
    url: process.env.DATABASE_URL,
  },

  cors: {
    origins: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map(s => s.trim().replace(/\/+$/, ''))
      : ['http://localhost:3000', 'http://localhost:3001'],
  },

  rateLimit: {
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
    registerMax: parseInt(process.env.REGISTER_RATE_LIMIT_MAX || '10', 10),
    verifyMax: parseInt(process.env.VERIFY_RATE_LIMIT_MAX || '500', 10),
  },

  pinata: {
    apiKey: process.env.PINATA_API_KEY,
    apiSecret: process.env.PINATA_API_SECRET,
  },

  faceService: {
    extractUrl: process.env.FACE_SERVICE_URL || null,
    compareUrl: process.env.FACE_SERVICE_URL_COMPARE || null,
  },

  blockchain: {
    contractAddress: process.env.TEAM_CARD_NFT_ADDRESS || null,
    rpcUrl: process.env.RPC_URL || null,
    signerPrivateKey: process.env.SIGNER_PRIVATE_KEY || null,
  },

  issuer: {
    privateKey: (process.env.ISSUER_PRIVATE_KEY || '').trim() || null,
  },

  encryption: {
    masterKey: (process.env.ENCRYPTION_MASTER_KEY || '').trim() || null,
    storageDir: process.env.DOCUMENT_STORAGE_DIR || null,
  },

  s3: {
    bucket: (process.env.S3_BUCKET || '').trim() || null,
    endpoint: process.env.AWS_ENDPOINT_URL_S3 || null,
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || null,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || null,
  },

  auth: {
    jwtSecret: process.env.JWT_SECRET || 'agetrust-dev-secret-change-in-production',
    jwtExpiry: parseInt(process.env.JWT_EXPIRY || '3600', 10),
    refreshExpiry: parseInt(process.env.REFRESH_EXPIRY || '604800', 10),
  },
};

module.exports = env;