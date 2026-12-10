/**
 * @typedef {import('../entities/school').School} School
 */

/**
 * Repository interface for School entity.
 * Implementations: PostgresSchoolRepository
 */
class SchoolRepository {
  /**
   * @returns {Promise<School[]>}
   */
  async findAll() { throw new Error('Not implemented'); }

  /**
   * @param {number} id
   * @returns {Promise<School|null>}
   */
  async findById(id) { throw new Error('Not implemented'); }
}

module.exports = { SchoolRepository };
