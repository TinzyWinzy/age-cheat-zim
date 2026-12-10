const crypto = require('crypto');
const { LogRepository } = require('../../domain/ports/log-repository');
const { ChainedLogRepository } = require('./chained-log-repository');

class PostgresLogRepository extends LogRepository {
  constructor(db, ipfsService) {
    super();
    this.db = db;
    this.ipfsService = ipfsService;
    // vc_logs.sequence_num is NOT NULL and unique, and the chain columns
    // (prev_hash, entry_hash, timestamp_ns) are required for the audit
    // trail to verify. The previous plain insert omitted all of them, so
    // every save through this fallback repository failed with a not-null
    // violation whenever encryption was not configured. Delegating the
    // write to the chained repository keeps one correct implementation.
    this.chained = new ChainedLogRepository(db, null);
  }

  async save(entry) {
    if (this.ipfsService) {
      try {
        const hash = crypto.createHash('sha256').update(JSON.stringify(entry)).digest('hex');
        entry = { ...entry, ipfs_cid: await this.ipfsService.uploadJson({ ...entry, hash }) };
      } catch (err) {
        console.error('IPFS log pin error (non-fatal):', err.message);
      }
    }
    return this.chained.save(entry);
  }

  async findByDid(did) {
    const { rows } = await this.db.query(
      'SELECT * FROM vc_logs WHERE action LIKE $1 ORDER BY timestamp DESC',
      [`%${did}%`]
    );
    return rows;
  }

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
    const { rows } = await this.db.query("SELECT COUNT(*) FROM vc_logs WHERE action LIKE 'Verified DID%'");
    return parseInt(rows[0].count, 10);
  }
}

module.exports = { PostgresLogRepository };
