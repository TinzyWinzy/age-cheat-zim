const { expect } = require('chai');
const request = require('supertest');
const { createTestPool, cleanDatabase, seedSchools, getApp, skipIfNoDB } = require('../helpers/setup');

describe('GET /api/dashboard-stats', () => {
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

  it('should return dashboard stats', async function () {
    skipIfNoDB(pool, this);
    const res = await request(app).get('/api/dashboard-stats');
    expect(res.status).to.equal(200);
    expect(res.body).to.have.all.keys('totalAthletes', 'totalSchools', 'totalVerifications');
    expect(res.body.totalAthletes).to.be.a('number');
  });
});
