// Tamper-evident, hash-chained audit log repository.
// Each entry includes the SHA-256 hash of the previous entry, forming a chain.
// Altering any entry breaks the chain and is detectable by verify().
//
// Uses only Node.js built-in crypto. No external dependencies.

const crypto = require('crypto');

class ChainedLogRepository {
  constructor(db, encryptionService) {
    this.db = db;
    this.encryption = encryptionService;
  }

  // Compute the hash of a log entry
  _hashEntry(entry) {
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

  // Get the latest entry to chain from
  async _getLatest() {
    const { rows } = await this.db.query(
      'SELECT sequence_num, entry_hash FROM vc_logs ORDER BY sequence_num DESC LIMIT 1'
    );
    if (rows.length === 0) {
      return { sequence: 0, hash: '0'.repeat(64) }; // Genesis
    }
    // pg returns BIGINT as a string, and string + 1 concatenates instead
    // of incrementing. That turned sequence 1 into 11, 111, 1111 and so
    // on until the next value overflowed the bigint column and every
    // audit write failed. Always convert to Number before arithmetic.
    return { sequence: Number(rows[0].sequence_num), hash: rows[0].entry_hash };
  }

  async save(entry) {
    // Sequence allocation is read-then-insert, so two concurrent writers
    // (the verify use case logs two entries in parallel, and lambdas run
    // concurrently) can compute the same next sequence. The unique index on
    // sequence_num is the arbiter: on conflict, recompute from the fresh
    // chain head and retry. The race window is one round trip, so a handful
    // of attempts is ample, and the chain stays strictly sequential.
    const maxAttempts = 5;

    for (let attempt = 1; ; attempt++) {
      const latest = await this._getLatest();
      const sequence = latest.sequence + 1;
      const prevHash = latest.hash;
      const timestampNs = BigInt(Date.now()) * 1000000n;

      const logEntry = {
        sequence_num: sequence,
        prev_hash: prevHash,
        action: entry.action,
        actor: entry.actor || 'system',
        actor_id: entry.actor_id || null,
        reason: entry.reason || null,
        evidence_url: entry.evidence_url || null,
        did: entry.did || null,
        payload: entry.payload || null,
        ipfs_cid: entry.ipfs_cid || null,
        timestamp_ns: Number(timestampNs),
      };

      const entryHash = this._hashEntry({
        sequence_num: sequence,
        prev_hash: prevHash,
        timestamp_ns: Number(timestampNs),
        action: entry.action,
        actor: entry.actor || 'system',
        did: entry.did || null,
      });

      logEntry.entry_hash = entryHash;

      try {
        await this.db.query(
          `INSERT INTO vc_logs (sequence_num, prev_hash, entry_hash, timestamp_ns, action, actor, actor_id, reason, evidence_url, did, payload, ipfs_cid)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [logEntry.sequence_num, logEntry.prev_hash, logEntry.entry_hash, logEntry.timestamp_ns,
           logEntry.action, logEntry.actor, logEntry.actor_id, logEntry.reason, logEntry.evidence_url,
           logEntry.did, logEntry.payload ? JSON.stringify(logEntry.payload) : null, logEntry.ipfs_cid]
        );
        return logEntry;
      } catch (err) {
        // 23505 = unique_violation: another writer took this sequence.
        if (err.code === '23505' && attempt < maxAttempts) {
          continue;
        }
        throw err;
      }
    }
  }

  // Verify the entire chain integrity
  async verify() {
    const { rows } = await this.db.query(
      'SELECT * FROM vc_logs ORDER BY sequence_num ASC'
    );

    if (rows.length === 0) {
      return { valid: true, entries: 0, brokenAt: null };
    }

    let prevHash = '0'.repeat(64);
    let expectedSequence = 1;

    for (const row of rows) {
      const sequenceNum = Number(row.sequence_num);
      if (sequenceNum !== expectedSequence) {
        return { valid: false, entries: rows.length, brokenAt: sequenceNum, reason: 'sequence_gap' };
      }
      if (row.prev_hash !== prevHash) {
        return { valid: false, entries: rows.length, brokenAt: sequenceNum, reason: 'prev_hash_mismatch' };
      }

      // pg hands BIGINT columns back as strings. The hash payload must
      // use the numeric sequence exactly as save() hashed it, or every
      // recomputation mismatches on type alone.
      const recomputed = this._hashEntry({
        sequence_num: sequenceNum,
        prev_hash: row.prev_hash,
        timestamp_ns: Number(row.timestamp_ns),
        action: row.action,
        actor: row.actor,
        did: row.did,
      });

      if (recomputed !== row.entry_hash) {
        return { valid: false, entries: rows.length, brokenAt: sequenceNum, reason: 'entry_hash_mismatch' };
      }

      prevHash = row.entry_hash;
      expectedSequence++;
    }

    return { valid: true, entries: rows.length, brokenAt: null };
  }

  async getAll() {
    const { rows } = await this.db.query(
      'SELECT * FROM vc_logs ORDER BY sequence_num ASC'
    );
    return rows;
  }

  // Query surface required by the activity-log and dashboard use cases.
  // The chained repository replaced the plain one, so it must answer the
  // same questions, or the admin endpoints fail at runtime (they did).
  async findRecent(limit = 10) {
    const { rows } = await this.db.query(
      'SELECT * FROM vc_logs ORDER BY timestamp DESC LIMIT $1',
      [limit]
    );
    return rows;
  }

  async findByAction(actionPattern, limit = 1) {
    const { rows } = await this.db.query(
      'SELECT * FROM vc_logs WHERE action LIKE $1 AND reason IS NOT NULL ORDER BY timestamp DESC LIMIT $2',
      [actionPattern, limit]
    );
    return rows;
  }

  async countVerifications() {
    const { rows } = await this.db.query(
      "SELECT COUNT(*) FROM vc_logs WHERE action LIKE 'Verified DID%'"
    );
    return parseInt(rows[0].count, 10);
  }

  async getByDid(did) {
    const { rows } = await this.db.query(
      'SELECT * FROM vc_logs WHERE did = $1 ORDER BY sequence_num ASC',
      [did]
    );
    return rows;
  }
}

module.exports = { ChainedLogRepository };