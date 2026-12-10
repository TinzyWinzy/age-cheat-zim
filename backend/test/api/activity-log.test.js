const { expect } = require('chai');
const request = require('supertest');
const { createTestPool, cleanDatabase, seedSchools, getApp, skipIfNoDB } = require('../helpers/setup');

describe('GET /api/activity-log', () => {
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

  it('should return recent activity log', async function () {
    skipIfNoDB(pool, this);
    const res = await request(app).get('/api/activity-log');
    expect(res.status).to.equal(200);
    expect(res.body).to.be.an('array');
  });
});
