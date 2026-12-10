// Authentication and authorisation middleware.
// Uses JWT tokens with role-based access control.
// For production, set JWT_SECRET in environment variables.

const { verifyToken } = require('../../infrastructure/services/auth-service');

const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : req.headers['x-api-key'] || req.query.apiKey;

  // Development/test bypass: only when explicitly running in development or test
  // and no auth secrets are configured. This prevents accidental open access in
  // misconfigured deployed environments.
  const isDevBypass = (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test')
    && !process.env.JWT_SECRET
    && !process.env.API_KEYS;
  if (isDevBypass) {
    req.user = { id: 'dev', role: 'admin', email: 'dev@localhost' };
    return next();
  }

  if (!token) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
  }

  // Try JWT first
  const payload = verifyToken(token);
  if (payload) {
    req.user = {
      id: payload.sub,
      role: payload.role,
      email: payload.email,
      schoolId: payload.schoolId,
    };
    return next();
  }

  // Fallback to API key (legacy)
  const validKeys = (process.env.API_KEYS || '').split(',').filter(Boolean);
  if (validKeys.includes(token)) {
    const adminKeys = (process.env.ADMIN_API_KEYS || '').split(',').filter(Boolean);
    req.user = {
      id: token,
      role: adminKeys.includes(token) ? 'admin' : 'official',
      email: null,
    };
    return next();
  }

  return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } });
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });
  }
  next();
};

module.exports = { authenticate, requireRole };