#!/usr/bin/env node
/**
 * AgeTrust — assurance manifest generator (Stage 1 gate).
 *
 * Hashes every governance artefact under private/ and writes manifest/assurance.jsonld
 * containing **hashes only** (never content). Also verifies that the published
 * manifest matches the on-disk private artefacts.
 *
 * Usage:
 *   node scripts/hash-manifest.mjs           # (re)write manifest/assurance.jsonld
 *   node scripts/hash-manifest.mjs --verify  # exit 1 if manifest is stale
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PRIVATE = join(ROOT, 'private');
const MANIFEST = join(ROOT, 'manifest', 'assurance.jsonld');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function buildManifest() {
  const files = walk(PRIVATE);
  const artefacts = files.map((full) => {
    const rel = relative(PRIVATE, full).split('\\').join('/');
    const buf = readFileSync(full);
    return {
      path: `private/${rel}`,
      sha256: sha256(buf),
      bytes: buf.length,
    };
  });
  // A single root hash over the sorted artefact hashes.
  const rootMaterial = artefacts.map((a) => `${a.path}:${a.sha256}`).sort().join('\n');
  const root = sha256(rootMaterial);

  return {
    '@context': {
      ato: 'https://agetrust.example/ontology/ato#',
      id: '@id',
      type: '@type',
      sha256: 'ato:sha256',
      path: 'ato:path',
      bytes: 'ato:bytes',
    },
    id: 'ato:AssuranceManifest',
    type: 'ato:AssuranceManifest',
    'ato:version': '1.0.0',
    'ato:generatedBy': 'scripts/hash-manifest.mjs',
    'ato:policy': 'private/policy.v1.json',
    'ato:rootSha256': root,
    'ato:artefacts': artefacts,
    'ato:note':
      'Hashes only. No private tree logic, thresholds, weights or PII are published. ' +
      'Auditors compare these hashes against the artefacts supplied under NDA to prove the ' +
      'governance data they replay is the governance data that produced the verdict.',
  };
}

function main() {
  const verify = process.argv.includes('--verify');
  const manifest = buildManifest();
  const serialized = JSON.stringify(manifest, null, 2) + '\n';

  if (verify) {
    if (!existsSync(MANIFEST)) {
      console.error('[manifest] MISSING manifest/assurance.jsonld');
      process.exit(1);
    }
    const current = readFileSync(MANIFEST, 'utf8');
    if (current !== serialized) {
      console.error('[manifest] STALE — private/ changed but manifest was not regenerated');
      process.exit(1);
    }
    console.log(`[manifest] OK — root ${manifest['ato:rootSha256'].slice(0, 16)}…`);
    return;
  }

  mkdirSync(dirname(MANIFEST), { recursive: true });
  writeFileSync(MANIFEST, serialized);
  console.log(`[manifest] wrote ${manifest['ato:artefacts'].length} artefact hashes, root ${manifest['ato:rootSha256'].slice(0, 16)}…`);
}

main();
