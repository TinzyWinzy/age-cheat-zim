/**
 * @typedef {import('../entities/athlete').Athlete} Athlete
 */

/**
 * Repository interface for Athlete entity.
 * Implementations: PostgresAthleteRepository
 */
class AthleteRepository {
  /**
   * @param {string} did
   * @returns {Promise<Athlete|null>}
   */
  async findByDid(did) { throw new Error('Not implemented'); }

  /**
   * @param {number} id
   * @returns {Promise<Athlete|null>}
   */
  async findById(id) { throw new Error('Not implemented'); }

  /**
   * @param {Athlete} athlete
   * @returns {Promise<Athlete>}
   */
  async save(athlete) { throw new Error('Not implemented'); }

  /**
   * @returns {Promise<Athlete[]>}
   */
  async findAll() { throw new Error('Not implemented'); }

  /**
   * @returns {Promise<Athlete[]>}
   */
  async findRevoked() { throw new Error('Not implemented'); }

  /**
   * @returns {Promise<{id: number, name: string, biometric_hash: string}[]>}
   */
  async findAllWithBiometrics() { throw new Error('Not implemented'); }

  /**
   * @param {string} did
   * @param {object} updates
   * @returns {Promise<Athlete>}
   */
  async update(did, updates) { throw new Error('Not implemented'); }

  /**
   * @returns {Promise<number>}
   */
  async count() { throw new Error('Not implemented'); }
}

module.exports = { AthleteRepository };
