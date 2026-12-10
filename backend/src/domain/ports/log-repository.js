/**
 * Repository interface for audit log entries.
 * Implementations: PostgresLogRepository
 */
class LogRepository {
  /**
   * @param {object} entry
   * @returns {Promise<object>}
   */
  async save(entry) { throw new Error('Not implemented'); }

  /**
   * @param {string} did
   * @returns {Promise<object[]>}
   */
  async findByDid(did) { throw new Error('Not implemented'); }

  /**
   * @param {number} limit
   * @returns {Promise<object[]>}
   */
  async findRecent(limit = 10) { throw new Error('Not implemented'); }

  /**
   * @param {string} actionPattern
   * @param {number} limit
   * @returns {Promise<object[]>}
   */
  async findByAction(actionPattern, limit = 1) { throw new Error('Not implemented'); }

  /**
   * @returns {Promise<number>}
   */
  async countVerifications() { throw new Error('Not implemented'); }
}

module.exports = { LogRepository };
