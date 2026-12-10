const { School } = require('../../domain/entities/school');
const { SchoolRepository } = require('../../domain/ports/school-repository');

class PostgresSchoolRepository extends SchoolRepository {
  constructor(db) {
    super();
    this.db = db;
  }

  async findAll() {
    const { rows } = await this.db.query('SELECT * FROM schools ORDER BY name');
    return rows.map(r => School.fromDB(r));
  }

  async findById(id) {
    const { rows } = await this.db.query('SELECT * FROM schools WHERE id = $1', [id]);
    if (rows.length === 0) {return null;}
    return School.fromDB(rows[0]);
  }

  async count() {
    const { rows } = await this.db.query('SELECT COUNT(*) FROM schools');
    return parseInt(rows[0].count, 10);
  }
}

module.exports = { PostgresSchoolRepository };
