-- ============================================================================
-- AgeTrust - case_ref generation fix (Stage 5b)
-- ----------------------------------------------------------------------------
-- 0005 gave case_ref a DEFAULT that called nextval() on the same sequence as
-- the BIGSERIAL id, consuming two values per insert (id 1 got ref DC-...-0002).
-- The reference must derive from the id it already belongs to, so a BEFORE
-- INSERT trigger assigns it once the serial default has been applied.
-- ============================================================================

BEGIN;

ALTER TABLE adjudication_cases ALTER COLUMN case_ref DROP DEFAULT;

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

COMMIT;
