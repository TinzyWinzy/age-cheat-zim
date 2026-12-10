// Authentication service: JWT signing/verification + password hashing
// Uses jsonwebtoken and bcrypt for production-grade security

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
const FALLBACK_SECRET = 'agetrust-dev-secret-change-in-production';
const JWT_SECRET = process.env.JWT_SECRET || FALLBACK_SECRET;

// A missing secret in production must stop the process, not fall back to a
// public default that anyone could use to forge tokens.
if (isProduction && JWT_SECRET === FALLBACK_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

const JWT_EXPIRY = process.env.JWT_EXPIRY || '1h';
const REFRESH_EXPIRY = process.env.REFRESH_EXPIRY || '7d';
const BCRYPT_ROUNDS = 12;

// JWT signing
function signToken(payload, expiresIn = JWT_EXPIRY) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// Password hashing with bcrypt
async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

async function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  return bcrypt.compare(password, storedHash);
}

// Generate a secure random token for refresh tokens
function generateRefreshToken() {
  const crypto = require('crypto');
  return crypto.randomBytes(32).toString('hex');
}

module.exports = {
  signToken,
  verifyToken,
  hashPassword,
  verifyPassword,
  generateRefreshToken,
  JWT_EXPIRY,
  REFRESH_EXPIRY,
};