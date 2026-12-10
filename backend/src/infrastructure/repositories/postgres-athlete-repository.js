const { Athlete } = require('../../domain/entities/athlete');
const { AthleteRepository } = require('../../domain/ports/athlete-repository');

class PostgresAthleteRepository extends AthleteRepository {
  constructor(db) {
    super();
    this.db = db;
  }

  async findByDid(did) {
    const { rows } = await this.db.query('SELECT * FROM athletes WHERE did = $1', [did]);
    if (rows.length === 0) {return null;}
    return Athlete.fromDB(rows[0]);
  }

  async findById(id) {
    const { rows } = await this.db.query('SELECT * FROM athletes WHERE id = $1', [id]);
    if (rows.length === 0) {return null;}
    return Athlete.fromDB(rows[0]);
  }

  async save(athlete) {
    const { rows } = await this.db.query(
      `INSERT INTO athletes (name, dob, gender, school_id, sport, did, ipfs_hash, selfie_ipfs_hash, biometric_hash, team_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [athlete.name, athlete.dob, athlete.gender, athlete.schoolId, athlete.sport,
       athlete.did, athlete.ipfsHash, athlete.selfieIpfsHash, athlete.biometricHash, athlete.teamId || null]
    );
    return Athlete.fromDB(rows[0]);
  }

  async findAll() {
    // Select the full row. A partial projection omits dob and gender, the
    // Athlete constructor then builds an Invalid Date, and toJSON throws a
    // RangeError, so GET /athletes 500s whenever any athlete exists.
    const { rows } = await this.db.query(
      'SELECT * FROM athletes ORDER BY registered_at DESC'
    );
    return rows.map(r => Athlete.fromDB(r));
  }

  async findRevoked() {
    const { rows } = await this.db.query("SELECT * FROM athletes WHERE status = 'Revoked'");
    return rows.map(r => Athlete.fromDB(r));
  }

  async findAllWithBiometrics() {
    const { rows } = await this.db.query(
      'SELECT id, name, biometric_hash FROM athletes WHERE biometric_hash IS NOT NULL'
    );
    return rows;
  }

  async update(did, updates) {
    const setClauses = [];
    const values = [];
    let idx = 1;
    for (const [key, value] of Object.entries(updates)) {
      setClauses.push(`${key} = $${idx}`);
      values.push(value);
      idx++;
    }
    values.push(did);
    const { rows } = await this.db.query(
      `UPDATE athletes SET ${setClauses.join(', ')} WHERE did = $${idx} RETURNING *`,
      values
    );
    if (rows.length === 0) {return null;}
    return Athlete.fromDB(rows[0]);
  }

  async count() {
    const { rows } = await this.db.query('SELECT COUNT(*) FROM athletes');
    return parseInt(rows[0].count, 10);
  }
}

module.exports = { PostgresAthleteRepository };
