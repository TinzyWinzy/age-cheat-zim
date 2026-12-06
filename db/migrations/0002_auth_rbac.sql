-- ============================================================================
-- AgeTrust — auth and RBAC migration (Stage 2)
-- ----------------------------------------------------------------------------
-- Adds password hashing support to users table and creates revocation_requests
-- table for dual-control revocation flow.
-- ============================================================================

BEGIN;

-- Add password_hash column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Add index on email for login lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role_id);

-- Create revocation_requests table for dual control
CREATE TABLE IF NOT EXISTS revocation_requests (
    id              BIGSERIAL PRIMARY KEY,
    athlete_did     TEXT NOT NULL,
    requested_by    BIGINT NOT NULL REFERENCES users(id),
    approved_by     BIGINT REFERENCES users(id),
    reason          TEXT NOT NULL,
    evidence_url    TEXT,
    rationale       TEXT,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    approved_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_revocation_requests_status ON revocation_requests (status);
CREATE INDEX IF NOT EXISTS idx_revocation_requests_athlete ON revocation_requests (athlete_did);

COMMIT;