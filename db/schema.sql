-- ============================================================================
-- AgeTrust — canonical schema (Stage 1)
-- ----------------------------------------------------------------------------
-- This file is the single source of truth for the database shape. It is
-- mirrored by db/migrations/0001_init.sql, whose sha256 checksum is recorded
-- in db/migrations/0001_init.sha256 and enforced by db/migrate.mjs.
--
-- Design constraints (see plan §2, §4, §9):
--   * No PII on-chain: the `vc_logs` hash chain carries hashes only.
--   * No raw biometrics: `biometric_templates` stores commitments, never pixels.
--   * Governance is versioned data: policy/tree hashes are recorded per event.
--   * Fail-closed with a graduated `Amber` verdict (never binary).
--   * Legacy `athletes.private_key` is retained NULLABLE for the existing
--     Node backend only; it must not be populated by new code (Phase 1 "keys
--     gone" remediation).
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Migration bookkeeping
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schema_migrations (
    version       TEXT PRIMARY KEY,
    checksum      CHAR(64) NOT NULL,
    applied_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    execution_ms  INTEGER
);

-- ---------------------------------------------------------------------------
-- Reference data: roles
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id          SMALLSERIAL PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Schools
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schools (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    province    VARCHAR(100),
    zimsec_code VARCHAR(50) UNIQUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Users (officials, verifiers, admins, regulators)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id              BIGSERIAL PRIMARY KEY,
    did             TEXT UNIQUE,
    role_id         SMALLINT REFERENCES roles(id),
    school_id       INTEGER REFERENCES schools(id),
    display_name    VARCHAR(255) NOT NULL,
    email           VARCHAR(320) UNIQUE,
    password_hash   TEXT,
    status          VARCHAR(20) NOT NULL DEFAULT 'Active'
                    CHECK (status IN ('Active', 'Suspended', 'Revoked', 'Locked')),
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until    TIMESTAMPTZ,
    last_login      TIMESTAMPTZ,
    reset_token     TEXT,
    reset_expires   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Refresh tokens table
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

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role_id);

-- ---------------------------------------------------------------------------
-- Athletes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS athletes (
    id               SERIAL PRIMARY KEY,
    did              TEXT UNIQUE,
    name             VARCHAR(255) NOT NULL,
    dob              DATE NOT NULL,
    gender           VARCHAR(16),
    school_id        INTEGER REFERENCES schools(id),
    sport            VARCHAR(100),
    -- Legacy artefact hashes kept for the existing Node backend.
    ipfs_hash        TEXT,
    selfie_ipfs_hash TEXT,
    -- DEPRECATED: never populate in new code. Kept nullable for Phase-1 parity.
    private_key      TEXT,
    biometric_hash   VARCHAR(255),
    status           VARCHAR(20) NOT NULL DEFAULT 'Active'
                     CHECK (status IN ('Registered', 'Active', 'Revoked', 'Ineligible', 'Expired')),
    nft_token_id     TEXT,
    nft_metadata_uri TEXT,
    registered_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_athletes_status ON athletes (status);
CREATE INDEX IF NOT EXISTS idx_athletes_school ON athletes (school_id);

-- ---------------------------------------------------------------------------
-- Guardian links - an explicit relation, never inferred from shared data
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS guardian_athletes (
    id            BIGSERIAL PRIMARY KEY,
    guardian_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    athlete_id    INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    relationship  VARCHAR(20) NOT NULL DEFAULT 'guardian'
                  CHECK (relationship IN ('guardian', 'parent', 'other')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (guardian_id, athlete_id)
);

CREATE INDEX IF NOT EXISTS idx_guardian_athletes_guardian ON guardian_athletes (guardian_id);
CREATE INDEX IF NOT EXISTS idx_guardian_athletes_athlete ON guardian_athletes (athlete_id);

-- ---------------------------------------------------------------------------
-- Credentials (verifiable credentials / soulbound team cards)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS credentials (
    id             BIGSERIAL PRIMARY KEY,
    athlete_id     INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    issuer_did     TEXT NOT NULL,
    vc_jwt         TEXT,
    vc_hash        CHAR(64) NOT NULL,
    status         VARCHAR(20) NOT NULL DEFAULT 'Active'
                   CHECK (status IN ('Registered', 'Active', 'Revoked', 'Ineligible', 'Expired')),
    policy_sha256  CHAR(64),
    tree_sha256    CHAR(64),
    issued_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at     TIMESTAMPTZ,
    revoked_at     TIMESTAMPTZ,
    revocation_reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_credentials_athlete ON credentials (athlete_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_credentials_vc_hash ON credentials (vc_hash);

-- ---------------------------------------------------------------------------
-- Biometric templates — commitments only (A3: no raw biometrics here)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS biometric_templates (
    id                BIGSERIAL PRIMARY KEY,
    athlete_id        INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    template_hash     CHAR(64) NOT NULL,
    embedding_version VARCHAR(50) NOT NULL,
    modality          VARCHAR(20) NOT NULL DEFAULT 'face',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (athlete_id, modality)
);

-- ---------------------------------------------------------------------------
-- Consent records
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consent_records (
    id             BIGSERIAL PRIMARY KEY,
    athlete_id     INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    purpose        VARCHAR(100) NOT NULL,
    policy_version VARCHAR(50) NOT NULL,
    granted_by     TEXT,
    granted_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    withdrawn_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_consent_athlete ON consent_records (athlete_id);

-- ---------------------------------------------------------------------------
-- Verification events — every DECIDE() call, replayable
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS verification_events (
    id             BIGSERIAL PRIMARY KEY,
    athlete_id     INTEGER REFERENCES athletes(id) ON DELETE SET NULL,
    did            TEXT NOT NULL,
    verdict        VARCHAR(20) NOT NULL
                   CHECK (verdict IN ('Eligible', 'Ineligible', 'Revoked', 'Expired', 'Amber')),
    confidence     NUMERIC(5, 4),
    policy_sha256  CHAR(64) NOT NULL,
    tree_sha256    CHAR(64) NOT NULL,
    evidence_hash  CHAR(64) NOT NULL,
    actor          TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_verification_did ON verification_events (did);
CREATE INDEX IF NOT EXISTS idx_verification_created ON verification_events (created_at);

-- ---------------------------------------------------------------------------
-- vc_logs — tamper-evident hash chain (hashes only, no PII)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vc_logs (
    id             BIGSERIAL PRIMARY KEY,
    sequence_num   BIGINT NOT NULL UNIQUE,
    prev_hash      CHAR(64) NOT NULL,
    entry_hash     CHAR(64) NOT NULL,
    timestamp_ns   BIGINT NOT NULL,
    policy_sha256  CHAR(64),
    -- Legacy / descriptive columns used by the existing Node backend.
    action         VARCHAR(255) NOT NULL,
    actor          VARCHAR(255),
    actor_id       VARCHAR(255),
    reason         TEXT,
    evidence_url   TEXT,
    did            TEXT,
    payload        JSONB,
    ipfs_cid       TEXT,
    timestamp      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vc_logs_sequence ON vc_logs (sequence_num);
CREATE INDEX IF NOT EXISTS idx_vc_logs_did ON vc_logs (did);

-- ---------------------------------------------------------------------------
-- Revocation requests — dual control (maker + checker)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Adjudication cases - contested registrations, decided by a panel
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS adjudication_cases (
    id              BIGSERIAL PRIMARY KEY,
    -- Assigned by the trg_case_ref trigger from id: DC-<year>-<id>.
    case_ref        TEXT NOT NULL UNIQUE,
    athlete_did     TEXT NOT NULL,
    signal          VARCHAR(20) NOT NULL DEFAULT 'Medium'
                    CHECK (signal IN ('Decisive', 'High', 'Medium', 'Low')),
    score           NUMERIC(5, 4),
    policy_version  VARCHAR(50) NOT NULL DEFAULT 'v2.3',
    status          VARCHAR(20) NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open', 'decided', 'escalated')),
    decision        VARCHAR(30)
                    CHECK (decision IS NULL OR decision IN ('issue-a', 'freeze-both', 'revoke-both', 'request-evidence')),
    rationale       TEXT,
    decided_by      BIGINT REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    decided_at      TIMESTAMPTZ,
    due_at          TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_cases_status ON adjudication_cases (status);
CREATE INDEX IF NOT EXISTS idx_cases_athlete ON adjudication_cases (athlete_did);

CREATE OR REPLACE FUNCTION agetrust_case_ref() RETURNS trigger AS $$
BEGIN
  IF NEW.case_ref IS NULL THEN
    NEW.case_ref := 'DC-' || to_char(now(), 'YYYY') || '-' || lpad(NEW.id::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_case_ref ON adjudication_cases;
CREATE TRIGGER trg_case_ref
  BEFORE INSERT ON adjudication_cases
  FOR EACH ROW EXECUTE FUNCTION agetrust_case_ref();

-- ---------------------------------------------------------------------------
-- NFT mints (soulbound AthleteCredential)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nft_mints (
    id               BIGSERIAL PRIMARY KEY,
    athlete_id       INTEGER REFERENCES athletes(id) ON DELETE SET NULL,
    token_id         TEXT,
    tx_hash          CHAR(66),
    chain_id         BIGINT,
    contract_address TEXT,
    status           VARCHAR(20) NOT NULL DEFAULT 'Pending'
                     CHECK (status IN ('Pending', 'Minted', 'Revoked', 'Failed')),
    anchored_at      TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_nft_mints_athlete ON nft_mints (athlete_id);

-- ---------------------------------------------------------------------------
-- Audit anchors — Merkle roots published on-chain (hash only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_anchors (
    id             BIGSERIAL PRIMARY KEY,
    merkle_root    CHAR(64) NOT NULL,
    from_sequence  BIGINT NOT NULL,
    to_sequence    BIGINT NOT NULL,
    tx_hash        CHAR(66),
    chain_id       BIGINT,
    block_number   BIGINT,
    anchored_at    TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_anchors_range ON audit_anchors (from_sequence, to_sequence);

COMMIT;
