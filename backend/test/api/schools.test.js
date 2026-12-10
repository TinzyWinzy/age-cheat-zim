const { expect } = require('chai');
const request = require('supertest');
const { createTestPool, cleanDatabase, seedSchools, getApp, skipIfNoDB } = require('../helpers/setup');

describe('GET /api/schools', () => {
  let app;
  let pool;

  before(async () => {
    pool = await createTestPool();
    await cleanDatabase(pool);
    await seedSchools(pool);
    app = getApp();
  });

  after(async () => {
    if (pool) await pool.end();
  });

  it('should return list of schools', async function () {
    skipIfNoDB(pool, this);
    const res = await request(app).get('/api/schools');
    expect(res.status).to.equal(200);
    expect(res.body).to.be.an('array');
    expect(res.body.length).to.be.at.least(2);
    expect(res.body[0]).to.have.all.keys('id', 'name', 'province', 'zimsec_code');
  });
});
