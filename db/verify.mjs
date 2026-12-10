#!/usr/bin/env node
/**
 * AgeTrust — Stage 1 gate verification.
 *
 * Proves, on a scratch schema, that:
 *   1. `db/schema.sql` applies cleanly to an empty database.
 *   2. `db/migrations/0001_init.sql` is byte-identical to `db/schema.sql`
 *      and matches its recorded sha256 sidecar.
 *   3. `db/seed.sql` seeds the expected demo cohort.
 *   4. Every sha256 in `manifest/assurance.jsonld` matches the private artefact
 *      it claims to describe, and the manifest root recomputes.
 *   5. `private/` is git-ignored and `manifest/assurance.jsonld` is not.
 *
 * The scratch schema is dropped at the end, so the dev database is untouched.
 */
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://admin:password@localhost:5433/age_verification';
const SCHEMA = 'stage1_gate';

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
let failures = 0;
const ok = (msg) => console.log(`  \u2713 ${msg}`);
const bad = (msg) => { failures++; console.error(`  \u2717 ${msg}`); };

async function main() {
  console.log('[stage1] verifying on scratch schema', SCHEMA);

  // -- 2. File integrity ----------------------------------------------------
  const schemaSql = readFileSync(join(ROOT, 'db', 'schema.sql'));
  const migrationSql = readFileSync(join(ROOT, 'db', 'migrations', '0001_init.sql'));
  const sidecar = readFileSync(join(ROOT, 'db', 'migrations', '0001_init.sha256'), 'utf8')
    .trim().split(/\s+/)[0].toLowerCase();

  if (sha256(schemaSql) === sha256(migrationSql)) ok('schema.sql == migrations/0001_init.sql');
  else bad('schema.sql and 0001_init.sql differ');
  if (sha256(migrationSql) === sidecar) ok('migration checksum matches sidecar');
  else bad('migration checksum does NOT match sidecar');

  // -- 1 & 3. Apply + seed on a clean schema --------------------------------
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    await client.query(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`);
    await client.query(`CREATE SCHEMA ${SCHEMA}`);
    await client.query(`SET search_path TO ${SCHEMA}`);

    await client.query(schemaSql.toString('utf8'));
    ok('schema.sql applied to empty schema');

    await client.query(readFileSync(join(ROOT, 'db', 'seed.sql'), 'utf8'));
    ok('seed.sql applied');

    const { rows } = await client.query(`
      SELECT (SELECT count(*) FROM roles)::int              AS roles,
             (SELECT count(*) FROM schools)::int            AS schools,
             (SELECT count(*) FROM athletes)::int           AS athletes,
             (SELECT count(*) FROM credentials)::int        AS credentials,
             (SELECT count(*) FROM biometric_templates)::int AS templates,
             (SELECT count(*) FROM consent_records)::int    AS consent
    `);
    const r = rows[0];
    if (r.roles >= 5) ok(`roles seeded (${r.roles})`); else bad(`roles seeded (${r.roles})`);
    if (r.schools >= 13) ok(`schools seeded (${r.schools})`); else bad(`schools seeded (${r.schools})`);
    if (r.athletes === 4) ok(`demo athletes (${r.athletes})`); else bad(`demo athletes (${r.athletes})`);
    if (r.credentials === 4) ok(`one credential per athlete (${r.credentials})`); else bad(`credentials (${r.credentials}), expected 4`);
    if (r.templates === 4) ok(`biometric commitments (${r.templates})`); else bad(`templates (${r.templates}), expected 4`);
    if (r.consent === 4) ok(`consent records (${r.consent})`); else bad(`consent (${r.consent}), expected 4`);
  } finally {
    await client.query(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`);
    await client.end();
  }

  // -- 4. Manifest hashes ---------------------------------------------------
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest', 'assurance.jsonld'), 'utf8'));
  const artefacts = manifest['ato:artefacts'];
  let rootMaterial = [];
  for (const a of artefacts) {
    const full = join(ROOT, a.path);
    if (!existsSync(full)) { bad(`manifest references missing ${a.path}`); continue; }
    const actual = sha256(readFileSync(full));
    if (actual === a.sha256) ok(`manifest hash matches ${a.path}`);
    else bad(`manifest hash MISMATCH for ${a.path}`);
    rootMaterial.push(`${a.path}:${a.sha256}`);
  }
  const root = sha256(rootMaterial.sort().join('\n'));
  if (root === manifest['ato:rootSha256']) ok('manifest root recomputes');
  else bad('manifest root does NOT recompute');

  // -- 5. No private leakage into git --------------------------------------
  try {
    execSync('git check-ignore private/policy.v1.json', { cwd: ROOT, stdio: 'ignore' });
    ok('private/ is git-ignored');
  } catch {
    bad('private/ is NOT git-ignored');
  }
  try {
    execSync('git check-ignore manifest/assurance.jsonld', { cwd: ROOT, stdio: 'ignore' });
    bad('manifest/assurance.jsonld is git-ignored (should be public)');
  } catch {
    ok('manifest/assurance.jsonld is public (not ignored)');
  }

  console.log(failures === 0 ? '[stage1] PASS' : `[stage1] FAIL (${failures})`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => { console.error('[stage1] ERROR', err); process.exit(1); });
