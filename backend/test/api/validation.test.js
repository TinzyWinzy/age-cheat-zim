const { expect } = require('chai');
const request = require('supertest');
const { getApp } = require('../helpers/setup');

describe('Input validation', () => {
  let app;

  before(() => {
    app = getApp();
  });

  it('should reject register-athlete without name', async () => {
    const res = await request(app)
      .post('/api/register-athlete')
      .field('dob', '2010-01-01')
      .field('school_id', '1')
      .field('sport', 'Football')
      .attach('birthCertificate', Buffer.alloc(100), 'cert.pdf')
      .attach('selfie', Buffer.alloc(100), 'selfie.jpg');
    expect(res.status).to.equal(400);
    expect(res.body).to.have.nested.property('error.code', 'VALIDATION_ERROR');
  });

  it('should reject register-athlete with invalid DOB', async () => {
    const res = await request(app)
      .post('/api/register-athlete')
      .field('name', 'John')
      .field('dob', 'not-a-date')
      .field('school_id', '1')
      .field('sport', 'Football')
      .attach('birthCertificate', Buffer.alloc(100), 'cert.pdf')
      .attach('selfie', Buffer.alloc(100), 'selfie.jpg');
    expect(res.status).to.equal(400);
    expect(res.body).to.have.nested.property('error.code', 'VALIDATION_ERROR');
  });

  it('should reject register-athlete with non-int school_id', async () => {
    const res = await request(app)
      .post('/api/register-athlete')
      .field('name', 'John')
      .field('dob', '2010-01-01')
      .field('school_id', 'abc')
      .field('sport', 'Football')
      .attach('birthCertificate', Buffer.alloc(100), 'cert.pdf')
      .attach('selfie', Buffer.alloc(100), 'selfie.jpg');
    expect(res.status).to.equal(400);
    expect(res.body).to.have.nested.property('error.code', 'VALIDATION_ERROR');
  });

  it('should reject flag-athlete without reason', async () => {
    const res = await request(app)
      .post('/api/flag-athlete/did:ethr:0xABC')
      .send({ actor_id: 'admin' });
    expect(res.status).to.equal(400);
    expect(res.body).to.have.nested.property('error.code', 'VALIDATION_ERROR');
  });

  it('should reject flag-athlete without actor_id', async () => {
    const res = await request(app)
      .post('/api/flag-athlete/did:ethr:0xABC')
      .send({ reason: 'Fraud' });
    expect(res.status).to.equal(400);
  });
});
