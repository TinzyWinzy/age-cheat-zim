-- ============================================================================
-- AgeTrust - guardian links (Stage 6)
-- ----------------------------------------------------------------------------
-- A guardian account can be responsible for one or more athletes. The link is
-- explicit data, not an inference from a shared school or surname: a guardian
-- only sees a child because someone with authority recorded the relation.
-- ============================================================================

BEGIN;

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

COMMIT;
