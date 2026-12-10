const { expect } = require('chai');
const request = require('supertest');
const { createTestPool, cleanDatabase, seedSchools, getApp, skipIfNoDB } = require('../helpers/setup');

describe('GET /api/verify/:did', () => {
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

  it('should return 404 for unknown DID', async function () {
    skipIfNoDB(pool, this);
    const res = await request(app).get('/api/verify/did:ethr:0xNONEXISTENT');
    expect(res.status).to.equal(404);
    expect(res.body).to.have.nested.property('error.code', 'NOT_FOUND');
  });
});
