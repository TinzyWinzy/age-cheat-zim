-- Seed data for AgeTrust Zimbabwe
-- Demo accounts for all 8 user types

-- Ensure roles exist
INSERT INTO roles (name, description) VALUES
  ('athlete', 'Youth athlete (10-18 years)'),
  ('guardian', 'Verified adult guardian'),
  ('field_operator', 'Match official / gate steward / volunteer'),
  ('registrar', 'School head / federation officer'),
  ('adjudicator', 'Adjudication panel member'),
  ('spectator', 'Public spectator'),
  ('admin', 'Federation / ministry administrator'),
  ('dha_officer', 'DHA / registry officer')
ON CONFLICT (name) DO NOTHING;

-- Demo schools
INSERT INTO schools (name, province, zimsec_code) VALUES
  ('Mbare High School', 'Harare', 'MBR-001'),
  ('Glen View High School', 'Harare', 'GVH-002'),
  ('Harare High School', 'Harare', 'HHS-003'),
  ('Bulawayo Academy', 'Bulawayo', 'BWA-004')
ON CONFLICT (zimsec_code) DO NOTHING;

-- Demo users (password: demo123 for all)
-- Note: password_hash is bcrypt hash of 'demo123'
-- In production, use proper password hashing
INSERT INTO users (display_name, email, role_id, school_id, status, password_hash)
SELECT 'Admin User', 'admin@agetrust.zw', (SELECT id FROM roles WHERE name = 'admin'), NULL, 'Active', '$2a$12$6DMRTpebKb0mjPu7fqDwYeJ9uPOdQfHZL.m1QRrwMXkglmjl6a8qu'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@agetrust.zw');

INSERT INTO users (display_name, email, role_id, school_id, status, password_hash)
SELECT 'Registrar Dube', 'registrar@agetrust.zw', (SELECT id FROM roles WHERE name = 'registrar'), (SELECT id FROM schools WHERE zimsec_code = 'MBR-001'), 'Active', '$2a$12$6DMRTpebKb0mjPu7fqDwYeJ9uPOdQfHZL.m1QRrwMXkglmjl6a8qu'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'registrar@agetrust.zw');

INSERT INTO users (display_name, email, role_id, school_id, status, password_hash)
SELECT 'Field Operator', 'official@agetrust.zw', (SELECT id FROM roles WHERE name = 'field_operator'), NULL, 'Active', '$2a$12$6DMRTpebKb0mjPu7fqDwYeJ9uPOdQfHZL.m1QRrwMXkglmjl6a8qu'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'official@agetrust.zw');

INSERT INTO users (display_name, email, role_id, school_id, status, password_hash)
SELECT 'Adjudicator Panel', 'adjudicator@agetrust.zw', (SELECT id FROM roles WHERE name = 'adjudicator'), NULL, 'Active', '$2a$12$6DMRTpebKb0mjPu7fqDwYeJ9uPOdQfHZL.m1QRrwMXkglmjl6a8qu'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'adjudicator@agetrust.zw');

INSERT INTO users (display_name, email, role_id, school_id, status, password_hash)
SELECT 'DHA Officer', 'dha@agetrust.zw', (SELECT id FROM roles WHERE name = 'dha_officer'), NULL, 'Active', '$2a$12$6DMRTpebKb0mjPu7fqDwYeJ9uPOdQfHZL.m1QRrwMXkglmjl6a8qu'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'dha@agetrust.zw');

INSERT INTO users (display_name, email, role_id, school_id, status, password_hash)
SELECT 'Guardian Moyo', 'guardian@agetrust.zw', (SELECT id FROM roles WHERE name = 'guardian'), NULL, 'Active', '$2a$12$6DMRTpebKb0mjPu7fqDwYeJ9uPOdQfHZL.m1QRrwMXkglmjl6a8qu'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'guardian@agetrust.zw');

INSERT INTO users (display_name, email, role_id, school_id, status, password_hash)
SELECT 'Athlete Moyo', 'athlete@agetrust.zw', (SELECT id FROM roles WHERE name = 'athlete'), (SELECT id FROM schools WHERE zimsec_code = 'MBR-001'), 'Active', '$2a$12$6DMRTpebKb0mjPu7fqDwYeJ9uPOdQfHZL.m1QRrwMXkglmjl6a8qu'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'athlete@agetrust.zw');

INSERT INTO users (display_name, email, role_id, school_id, status, password_hash)
SELECT 'Spectator Demo', 'spectator@agetrust.zw', (SELECT id FROM roles WHERE name = 'spectator'), NULL, 'Active', '$2a$12$6DMRTpebKb0mjPu7fqDwYeJ9uPOdQfHZL.m1QRrwMXkglmjl6a8qu'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'spectator@agetrust.zw');