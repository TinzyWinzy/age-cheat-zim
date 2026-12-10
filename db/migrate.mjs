#!/usr/bin/env node
/**
 * AgeTrust migration runner (Stage 1 gate).
 *
 * Applies every `db/migrations/NNNN_*.sql` in lexical order, but only after
 * verifying that the file's sha256 matches the checksum recorded in the
 * sibling `NNNN_*.sha256` file. Applied versions are recorded in
 * `schema_migrations` so re-runs are idempotent.
 *
 * Usage:
 *   node db/migrate.mjs            # apply pending migrations
 *   node db/migrate.mjs --seed     # apply migrations then db/seed.sql
 *   node db/migrate.mjs --check    # verify checksums only, touch nothing
 *
 * Connection: DATABASE_URL (defaults to the docker-compose dev database).
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = join(__dirname, 'migrations');
const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://admin:password@localhost:5433/age_verification';

const args = new Set(process.argv.slice(2));
const CHECK_ONLY = args.has('--check');
const SEED = args.has('--seed');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

function loadMigrations() {
  return readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((file) => {
      const full = join(MIGRATIONS_DIR, file);
      const sql = readFileSync(full);
      const actual = sha256(sql);
      const sidecar = full.replace(/\.sql$/, '.sha256');
      if (!existsSync(sidecar)) {
        throw new Error(`Missing checksum sidecar for ${file}: expected ${sidecar}`);
      }
      const expected = readFileSync(sidecar, 'utf8').trim().split(/\s+/)[0].toLowerCase();
      if (expected !== actual) {
        throw new Error(
          `Checksum mismatch for ${file}\n  expected ${expected}\n  actual   ${actual}\n` +
            `Refusing to apply a modified migration. Add a new migration instead.`
        );
      }
      return { version: file.replace(/\.sql$/, ''), file, sql: sql.toString('utf8'), checksum: actual };
    });
}

async function main() {
  const migrations = loadMigrations();
  console.log(`[migrate] ${migrations.length} migration(s) found, checksums OK`);

  if (CHECK_ONLY) {
    for (const m of migrations) console.log(`  ✓ ${m.version}  ${m.checksum.slice(0, 12)}…`);
    return;
  }

  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        checksum CHAR(64) NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        execution_ms INTEGER
      );
    `);

    const { rows } = await client.query('SELECT version FROM schema_migrations');
    const applied = new Set(rows.map((r) => r.version));

    for (const m of migrations) {
      if (applied.has(m.version)) {
        console.log(`[migrate] skip ${m.version} (already applied)`);
        continue;
      }
      const started = Date.now();
      await client.query('BEGIN');
      try {
        await client.query(m.sql);
        const ms = Date.now() - started;
        await client.query(
          'INSERT INTO schema_migrations (version, checksum, execution_ms) VALUES ($1, $2, $3)',
          [m.version, m.checksum, ms]
        );
        await client.query('COMMIT');
        console.log(`[migrate] applied ${m.version} in ${ms}ms`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${m.version} failed: ${err.message}`);
      }
    }

    if (SEED) {
      const seedPath = join(__dirname, 'seed.sql');
      if (existsSync(seedPath)) {
        console.log('[migrate] applying seed.sql');
        await client.query(readFileSync(seedPath, 'utf8'));
        console.log('[migrate] seed applied');
      }
    }
    console.log('[migrate] done');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('[migrate] FAILED:', err.message);
  process.exit(1);
});
