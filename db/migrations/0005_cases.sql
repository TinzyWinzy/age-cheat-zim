-- ============================================================================
-- AgeTrust - adjudication cases (Stage 5)
-- ----------------------------------------------------------------------------
-- Durable records for contested registrations. An adjudicator decides on the
-- case; a revoke-both decision only queues a revocation request so the dual
-- control (maker + different checker) still governs enforcement.
-- case_ref is generated from the identity sequence: DC-<year>-<n>.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS adjudication_cases (
    id              BIGSERIAL PRIMARY KEY,
    case_ref        TEXT NOT NULL UNIQUE
                    DEFAULT 'DC-' || to_char(now(), 'YYYY') || '-'
                    || lpad(nextval('adjudication_cases_id_seq')::text, 4, '0'),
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

COMMIT;
