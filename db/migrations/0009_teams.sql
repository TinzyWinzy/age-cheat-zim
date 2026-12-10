-- ============================================================================
-- AgeTrust - teams and squad registration (Stage 8)
-- ----------------------------------------------------------------------------
-- A school representative registers a whole squad at once. The team record
-- groups the athletes enrolled together so the federation can issue one
-- team passport and individual game cards per child from a single
-- registration session, and so a field operator opens the passport at the
-- gate and sees every registered player in one place.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS teams (
    id          BIGSERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    school_id   INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    sport       TEXT NOT NULL,
    season      TEXT NOT NULL,
    coach_name  TEXT,
    created_by  BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE athletes ADD COLUMN IF NOT EXISTS team_id BIGINT REFERENCES teams(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_athletes_team ON athletes (team_id);
CREATE INDEX IF NOT EXISTS idx_teams_school ON teams (school_id);

COMMIT;
