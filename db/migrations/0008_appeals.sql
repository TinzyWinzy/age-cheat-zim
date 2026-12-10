-- ============================================================================
-- AgeTrust - appeals (Stage 7)
-- ----------------------------------------------------------------------------
-- Appeals submitted by athlete and guardian accounts were previously held
-- only in browser state on the client, so a submitted appeal vanished on
-- refresh and the panel could never read it. This table persists the
-- appeal with the submitting account and a status the panel can action.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS appeals (
    id            BIGSERIAL PRIMARY KEY,
    submitted_by  BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason        TEXT NOT NULL,
    evidence      TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    status        VARCHAR(20) NOT NULL DEFAULT 'submitted'
                  CHECK (status IN ('submitted', 'under_review', 'decided')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_appeals_submitted_by ON appeals (submitted_by);
CREATE INDEX IF NOT EXISTS idx_appeals_status ON appeals (status);

COMMIT;
