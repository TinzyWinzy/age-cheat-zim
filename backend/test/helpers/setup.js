const { Pool } = require('pg');

process.env.RATE_LIMIT_MAX = '10000';
process.env.REGISTER_RATE_LIMIT_MAX = '10000';
process.env.NODE_ENV = 'test';
process.env.ENCRYPTION_MASTER_KEY = 'test-master-key-at-least-32-characters-long';
// Tests run without credentials; force dev-mode auth so validation/auth tests
// exercise the handlers instead of the 401 short-circuit.
process.env.JWT_SECRET = '';
process.env.API_KEYS = '';

const TEST_DB_URL = process.env.DATABASE_URL || 'postgresql://admin:password@localhost:5433/age_verification';

async function createTestPool() {
  const pool = new Pool({
    connectionString: TEST_DB_URL,
    connectionTimeoutMillis: 3000,
  });
  try {
    await pool.query('SELECT 1');
    return pool;
  } catch (err) {
    await pool.end();
    return null;
  }
}

async function cleanDatabase(pool) {
  if (!pool) return;
  await pool.query('DELETE FROM vc_logs');
  await pool.query('DELETE FROM athletes');
  await pool.query('DELETE FROM users');
  await pool.query('DELETE FROM schools');
}

async function seedSchools(pool) {
  if (!pool) return;
  const { rows } = await pool.query('SELECT COUNT(*) FROM schools');
  if (parseInt(rows[0].count, 10) === 0) {
    await pool.query(`
      INSERT INTO schools (name, province, zimsec_code) VALUES
      ('Test School A', 'Harare', '9999'),
      ('Test School B', 'Bulawayo', '9998')
    `);
  }
}

function getApp() {
  const USE_OLD_ARCH = process.env.USE_OLD_ARCH;
  delete process.env.USE_OLD_ARCH;
  const app = require('../../index');
  if (USE_OLD_ARCH) { process.env.USE_OLD_ARCH = USE_OLD_ARCH; }
  return app;
}

function skipIfNoDB(pool, ctx) {
  if (!pool) {
    ctx.skip();
  }
}

module.exports = { createTestPool, cleanDatabase, seedSchools, getApp, skipIfNoDB };
