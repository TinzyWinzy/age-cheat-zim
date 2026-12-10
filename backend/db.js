const { Pool, types } = require('pg');
require('dotenv').config();

// Parse DATE columns as the raw yyyy-mm-dd string. The default parser
// builds a Date at local midnight, which shifts the calendar day whenever
// the server timezone is ahead of UTC (23:00 the previous day in UTC), so
// a date of birth could serialise one day early depending on where the
// server runs. Returning the string keeps calendar dates exact everywhere;
// the Athlete entity converts it to a Date explicitly.
types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Serverless-friendly pool settings: limit connections per instance
  // and allow the pool to close idle connections quickly.
  max: parseInt(process.env.DB_POOL_MAX || '5', 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
}; 