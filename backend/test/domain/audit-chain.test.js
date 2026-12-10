const { expect } = require('chai');
const crypto = require('crypto');

describe('Audit Chain Integrity', () => {
  it('should produce consistent SHA-512 hashes', () => {
    const data = 'test-data';
    const hash1 = crypto.createHash('sha512').update(data).digest('hex');
    const hash2 = crypto.createHash('sha512').update(data).digest('hex');
    expect(hash1).to.equal(hash2);
    expect(hash1).to.have.lengthOf(128); // SHA-512 = 128 hex chars
  });

  it('should produce different hashes for different inputs', () => {
    const hash1 = crypto.createHash('sha512').update('input-a').digest('hex');
    const hash2 = crypto.createHash('sha512').update('input-b').digest('hex');
    expect(hash1).to.not.equal(hash2);
  });

  it('should verify WOTS+ signature round-trip', () => {
    const { PostQuantumSignature } = require('../../src/infrastructure/services/post-quantum-signature');
    const pq = new PostQuantumSignature();
    const keyPair = pq.generateKeyPair();
    const message = Buffer.from('audit-log-entry-test');
    const signature = pq.sign(message, keyPair.privateKey);
    const valid = pq.verify(message, signature, keyPair.publicKey);
    expect(valid).to.be.true;
  });

  it('should reject tampered WOTS+ signature', () => {
    const { PostQuantumSignature } = require('../../src/infrastructure/services/post-quantum-signature');
    const pq = new PostQuantumSignature();
    const keyPair = pq.generateKeyPair();
    const message = Buffer.from('audit-log-entry-test');
    const signature = pq.sign(message, keyPair.privateKey);
    // Tamper with the signature
    signature[0] = Buffer.alloc(64, 0);
    const valid = pq.verify(message, signature, keyPair.publicKey);
    expect(valid).to.be.false;
  });

  it('should reject WOTS+ signature for different message', () => {
    const { PostQuantumSignature } = require('../../src/infrastructure/services/post-quantum-signature');
    const pq = new PostQuantumSignature();
    const keyPair = pq.generateKeyPair();
    const message = Buffer.from('original-message');
    const signature = pq.sign(message, keyPair.privateKey);
    const valid = pq.verify(Buffer.from('tampered-message'), signature, keyPair.publicKey);
    expect(valid).to.be.false;
  });

  it('should verify encryption round-trip', () => {
    const { EncryptionService } = require('../../src/infrastructure/services/encryption-service');
    const enc = new EncryptionService('test-master-key-at-least-32-characters-long');
    const plaintext = 'sensitive-child-data';
    const ciphertext = enc.encrypt(plaintext, 'test-purpose');
    const decrypted = enc.decrypt(ciphertext, 'test-purpose').toString('utf8');
    expect(decrypted).to.equal(plaintext);
  });

  it('should produce different ciphertexts for same plaintext (random nonce)', () => {
    const { EncryptionService } = require('../../src/infrastructure/services/encryption-service');
    const enc = new EncryptionService('test-master-key-at-least-32-characters-long');
    const c1 = enc.encrypt('same-data', 'test');
    const c2 = enc.encrypt('same-data', 'test');
    expect(c1).to.not.equal(c2);
  });

  it('should verify biometric commitment is one-way', () => {
    const { EncryptionService } = require('../../src/infrastructure/services/encryption-service');
    const { BiometricCommitmentService } = require('../../src/infrastructure/services/biometric-commitment-service');
    const enc = new EncryptionService('test-master-key-at-least-32-characters-long');
    const bc = new BiometricCommitmentService(enc);
    const embedding = [0.1, 0.2, 0.3, 0.4, 0.5];
    const commitment = bc.commit(embedding);
    // Commitment should be a hex string (SHA-512 HMAC = 128 hex chars)
    expect(commitment).to.match(/^[a-f0-9]{128}$/);
    // Should be deterministic
    expect(bc.commit(embedding)).to.equal(commitment);
    // Should verify correctly
    expect(bc.verify(embedding, commitment)).to.be.true;
    // Should not verify for different embedding
    expect(bc.verify([0.9, 0.8, 0.7], commitment)).to.be.false;
  });
});