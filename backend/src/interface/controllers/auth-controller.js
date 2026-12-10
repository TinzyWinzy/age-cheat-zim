const { signToken, verifyPassword, hashPassword, generateRefreshToken } = require('../../infrastructure/services/auth-service');

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

class AuthController {
  constructor({ db }) {
    this.db = db;
  }

  async login(req, res) {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Email and password required' } });
    }

    try {
      const result = await this.db.query(
        'SELECT u.id, u.display_name, u.email, u.status, u.did, r.name as role, u.school_id, u.password_hash, u.failed_attempts, u.locked_until FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } });
      }

      const user = result.rows[0];

      // Check if account is locked
      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        const remaining = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
        return res.status(423).json({
          error: { code: 'ACCOUNT_LOCKED', message: `Account locked. Try again in ${remaining} minutes.` },
        });
      }

      if (user.status !== 'Active') {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Account is not active' } });
      }

      if (!user.password_hash || !(await verifyPassword(password, user.password_hash))) {
        // Increment failed attempts
        const newAttempts = (user.failed_attempts || 0) + 1;
        if (newAttempts >= MAX_FAILED_ATTEMPTS) {
          const lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MINUTES * 60000);
          await this.db.query(
            'UPDATE users SET failed_attempts = $1, locked_until = $2, updated_at = NOW() WHERE id = $3',
            [newAttempts, lockUntil, user.id]
          );
          return res.status(423).json({
            error: { code: 'ACCOUNT_LOCKED', message: `Account locked for ${LOCKOUT_DURATION_MINUTES} minutes after ${MAX_FAILED_ATTEMPTS} failed attempts.` },
          });
        }
        await this.db.query(
          'UPDATE users SET failed_attempts = $1, updated_at = NOW() WHERE id = $2',
          [newAttempts, user.id]
        );
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } });
      }

      // Reset failed attempts on successful login
      await this.db.query(
        'UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login = NOW(), updated_at = NOW() WHERE id = $1',
        [user.id]
      );

      const token = signToken({
        sub: user.id,
        role: user.role || 'spectator',
        email: user.email,
        schoolId: user.school_id,
        name: user.display_name,
        did: user.did || null,
      });

      // Generate refresh token
      const refreshToken = generateRefreshToken();
      const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await this.db.query(
        'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [user.id, refreshToken, refreshExpiry]
      );

      res.json({
        token,
        refreshToken,
        user: {
          id: user.id,
          name: user.display_name,
          email: user.email,
          role: user.role || 'spectator',
          schoolId: user.school_id,
          did: user.did || null,
        },
      });
    } catch (err) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Login failed' } });
    }
  }

  async register(req, res) {
    const { email, password, name, schoolId } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Email, password, and name required' } });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Password must be at least 8 characters' } });
    }

    // Self-registration always creates the least-privileged role. Roles are
    // provisioned by an administrator, never chosen by the caller: accepting
    // `role` from the body would let anyone mint an admin account.
    const role = 'spectator';

    try {
      const existing = await this.db.query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: { code: 'CONFLICT', message: 'User already exists' } });
      }

      const roleResult = await this.db.query('SELECT id FROM roles WHERE name = $1', [role || 'spectator']);
      const roleId = roleResult.rows.length > 0 ? roleResult.rows[0].id : null;

      const passwordHash = await hashPassword(password);
      const result = await this.db.query(
        'INSERT INTO users (display_name, email, role_id, school_id, status, password_hash) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        [name, email, roleId, schoolId || null, 'Active', passwordHash]
      );

      const userId = result.rows[0].id;
      const token = signToken({
        sub: userId,
        role: role || 'spectator',
        email,
        schoolId: schoolId || null,
        name,
      });

      const refreshToken = generateRefreshToken();
      const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await this.db.query(
        'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [userId, refreshToken, refreshExpiry]
      );

      res.status(201).json({
        token,
        refreshToken,
        user: {
          id: userId,
          name,
          email,
          role: role || 'spectator',
          schoolId: schoolId || null,
        },
      });
    } catch (err) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Registration failed' } });
    }
  }

  async refresh(req, res) {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Refresh token required' } });
    }

    try {
      // Find the refresh token
      const result = await this.db.query(
        'SELECT rt.*, u.display_name, u.email, u.status, u.did, r.name as role, u.school_id FROM refresh_tokens rt JOIN users u ON rt.user_id = u.id LEFT JOIN roles r ON u.role_id = r.id WHERE rt.token = $1 AND rt.revoked = false',
        [refreshToken]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid refresh token' } });
      }

      const row = result.rows[0];
      if (new Date(row.expires_at) < new Date()) {
        // Revoke expired token
        await this.db.query('UPDATE refresh_tokens SET revoked = true WHERE token = $1', [refreshToken]);
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Refresh token expired' } });
      }

      if (row.status !== 'Active') {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Account is not active' } });
      }

      // Revoke old refresh token (rotation)
      await this.db.query('UPDATE refresh_tokens SET revoked = true WHERE token = $1', [refreshToken]);

      // Issue new tokens
      const token = signToken({
        sub: row.user_id,
        role: row.role || 'spectator',
        email: row.email,
        schoolId: row.school_id,
        name: row.display_name,
        did: row.did || null,
      });

      const newRefreshToken = generateRefreshToken();
      const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await this.db.query(
        'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [row.user_id, newRefreshToken, refreshExpiry]
      );

      res.json({ token, refreshToken: newRefreshToken });
    } catch (err) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Token refresh failed' } });
    }
  }

  async logout(req, res) {
    const { refreshToken } = req.body;
    if (refreshToken) {
      try {
        await this.db.query('UPDATE refresh_tokens SET revoked = true WHERE token = $1', [refreshToken]);
      } catch (err) {
        // Ignore errors on logout
      }
    }
    res.json({ message: 'Logged out' });
  }

  async requestPasswordReset(req, res) {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Email required' } });
    }

    try {
      const result = await this.db.query('SELECT id, email FROM users WHERE email = $1 AND status = $2', [email, 'Active']);
      // Always return success to prevent email enumeration
      if (result.rows.length === 0) {
        return res.json({ message: 'If the email exists, a reset link has been sent.' });
      }

      const user = result.rows[0];
      const resetToken = generateRefreshToken();
      const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await this.db.query(
        'UPDATE users SET reset_token = $1, reset_expires = $2, updated_at = NOW() WHERE id = $3',
        [resetToken, resetExpires, user.id]
      );

      // In production, send email with reset link
      // For now, return the token (development only)
      if (process.env.NODE_ENV !== 'production') {
        res.json({ message: 'If the email exists, a reset link has been sent.', resetToken });
      } else {
        res.json({ message: 'If the email exists, a reset link has been sent.' });
      }
    } catch (err) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Password reset request failed' } });
    }
  }

  async resetPassword(req, res) {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Token and new password required' } });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Password must be at least 8 characters' } });
    }

    try {
      const result = await this.db.query(
        'SELECT id FROM users WHERE reset_token = $1 AND reset_expires > NOW()',
        [token]
      );

      if (result.rows.length === 0) {
        return res.status(400).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid or expired reset token' } });
      }

      const userId = result.rows[0].id;
      const passwordHash = await hashPassword(newPassword);

      await this.db.query(
        'UPDATE users SET password_hash = $1, reset_token = NULL, reset_expires = NULL, failed_attempts = 0, locked_until = NULL, updated_at = NOW() WHERE id = $2',
        [passwordHash, userId]
      );

      // Revoke all refresh tokens
      await this.db.query('UPDATE refresh_tokens SET revoked = true WHERE user_id = $1', [userId]);

      res.json({ message: 'Password reset successfully' });
    } catch (err) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Password reset failed' } });
    }
  }

  async me(req, res) {
    if (!req.user) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
    }
    res.json({ user: req.user });
  }
}

module.exports = { AuthController };