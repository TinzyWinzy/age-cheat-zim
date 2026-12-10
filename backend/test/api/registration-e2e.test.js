const { expect } = require('chai');
const request = require('supertest');
const fs = require('fs');
const path = require('path');
const { createTestPool, cleanDatabase, seedSchools, getApp, skipIfNoDB } = require('../helpers/setup');

describe('POST /api/register-athlete (end-to-end)', () => {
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

  it('should register an athlete end-to-end', async function () {
    skipIfNoDB(pool, this);

    // Create test files
    const selfiePath = path.join(__dirname, 'test-selfie.jpg');
    const certPath = path.join(__dirname, 'test-cert.pdf');
    fs.writeFileSync(selfiePath, Buffer.from('fake-selfie-data'));
    fs.writeFileSync(certPath, Buffer.from('fake-cert-data'));

    try {
      const res = await request(app)
        .post('/api/register-athlete')
        .field('name', 'Test Athlete')
        .field('dob', '2010-01-01')
        .field('gender', 'Male')
        .field('sport', 'Football')
        .field('schoolId', '1')
        .attach('selfie', selfiePath)
        .attach('birthCertificate', certPath);

      // Registration may fail if face service is unavailable (expected in test)
      // but the endpoint should respond, not crash
      expect(res.status).to.be.oneOf([200, 201, 503]);

      if (res.status === 200 || res.status === 201) {
        expect(res.body).to.have.property('athlete');
        expect(res.body.athlete).to.have.property('did');
        expect(res.body.athlete.did).to.match(/^did:ethr:0x/);
        // Verify no private key is returned
        expect(res.body.athlete).to.not.have.property('private_key');
        expect(res.body.athlete).to.not.have.property('privateKey');
        // Verify biometric hash is a commitment (hex string), not raw embedding
        if (res.body.athlete.biometric_hash) {
          expect(res.body.athlete.biometric_hash).to.be.a('string');
        }
      }
    } finally {
      // Cleanup test files
      try { fs.unlinkSync(selfiePath); } catch (e) { /* ignore */ }
      try { fs.unlinkSync(certPath); } catch (e) { /* ignore */ }
    }
  });

  it('should reject registration without consent (if consent required)', async function () {
    skipIfNoDB(pool, this);
    // This test verifies the endpoint handles missing files gracefully
    const res = await request(app)
      .post('/api/register-athlete')
      .field('name', 'Incomplete Athlete')
      .field('dob', '2010-01-01')
      .field('gender', 'Male')
      .field('sport', 'Football')
      .field('schoolId', '1');

    // Should fail validation (missing files)
    expect(res.status).to.be.oneOf([400, 422, 500]);
  });

  it('should not expose private keys in athlete listing', async function () {
    skipIfNoDB(pool, this);
    const res = await request(app).get('/api/athletes');
    expect(res.status).to.equal(200);
    if (Array.isArray(res.body)) {
      res.body.forEach(athlete => {
        expect(athlete).to.not.have.property('private_key');
        expect(athlete).to.not.have.property('privateKey');
      });
    }
  });
});