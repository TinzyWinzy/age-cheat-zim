const { expect } = require('chai');
const request = require('supertest');

describe('GET /api/health', () => {
  let app;

  before(() => {
    process.env.RATE_LIMIT_MAX = '1000';
    process.env.REGISTER_RATE_LIMIT_MAX = '100';
    app = require('../../index');
  });

  it('should return 200 with status and services', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).to.be.oneOf([200, 503]);
    expect(res.body).to.have.property('status');
    expect(res.body).to.have.property('services');
    expect(res.body.services).to.have.all.keys('database', 'face_service', 'blockchain');
  });

  it('should return 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).to.equal(404);
  });
});
