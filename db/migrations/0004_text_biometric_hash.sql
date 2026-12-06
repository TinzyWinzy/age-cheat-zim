-- ============================================================================
-- AgeTrust - biometric hash storage (Stage 4)
-- ----------------------------------------------------------------------------
-- Client-side face extraction produces a 128-dim embedding serialized as
-- JSON (~950 characters). athletes.biometric_hash was VARCHAR(255), so every
-- registration failed with "value too long for type character varying(255)"
-- at the athlete insert. TEXT is unbounded and matches db/schema.sql intent.
-- ============================================================================

BEGIN;

ALTER TABLE athletes ALTER COLUMN biometric_hash TYPE TEXT;

COMMIT;
