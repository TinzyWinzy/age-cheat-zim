// One-off repair for vc_logs sequence corruption.
//
// Historical bug: ChainedLogRepository._getLatest returned the BIGINT
// sequence_num as a pg string, and `sequence + 1` concatenated instead of
// incrementing, producing 1, 11, 111, 1111 ... until the next value
// overflowed the bigint column and every audit write failed with a 500
// after the athlete row had already saved.
//
// This script re-sequences the chain to a clean 1..N in the original
// insertion order (numeric order of the corrupted values preserves it,
// because each corrupted value grew by appending a digit) and recomputes
// prev_hash and entry_hash with the exact _hashEntry formula the
// repository verifies against. Run once against the affected database:
//
//   node scripts/repair-log-chain.js
//
// DATABASE_URL is read from backend/.env via db.js config conventions.
const crypto = require('crypto');
const db = require('../db');

function hashEntry(entry) {
  const payload = JSON.stringify({
    sequence: entry.sequence_num,
    prev_hash: entry.prev_hash,
    timestamp_ns: entry.timestamp_ns,
    action: entry.action,
    actor: entry.actor,
    did: entry.did || null,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

async function main() {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'SELECT * FROM vc_logs ORDER BY CAST(sequence_num AS NUMERIC) ASC'
    );
    console.log(`Repairing ${rows.length} log entries...`);
    let prevHash = '0'.repeat(64);
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const sequence = i + 1;
      const entryHash = hashEntry({
        sequence_num: sequence,
        prev_hash: prevHash,
        timestamp_ns: Number(row.timestamp_ns),
        action: row.action,
        actor: row.actor,
        did: row.did || null,
      });
      await client.query(
        'UPDATE vc_logs SET sequence_num = $1, prev_hash = $2, entry_hash = $3 WHERE sequence_num = $4',
        [sequence, prevHash, entryHash, row.sequence_num]
      );
      prevHash = entryHash;
    }
    await client.query('COMMIT');
    console.log(`Chain repaired. Head entry_hash ${prevHash.slice(0, 16)}...`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await db.pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
