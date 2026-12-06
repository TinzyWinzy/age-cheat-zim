-- ============================================================================
-- AgeTrust - login support migration (Stage 3)
-- ----------------------------------------------------------------------------
-- 0001 + 0002 were applied to the live database but never included the
-- columns and tables that the login flow reads and writes:
--   * users.failed_attempts / locked_until / last_login  (lockout logic)
--   * users.reset_token / reset_expires                  (password reset)
--   * refresh_tokens                                    (refresh token storage)
-- Without these, POST /api/auth/login throws on the first SELECT and returns
-- 500 "Login failed" even with valid credentials.
-- Idempotent, mirrors db/schema.sql.
-- ============================================================================

BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_expires TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token         TEXT NOT NULL UNIQUE,
    expires_at    TIMESTAMPTZ NOT NULL,
    revoked       BOOLEAN NOT NULL DEFAULT false,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens (token);

COMMIT;
