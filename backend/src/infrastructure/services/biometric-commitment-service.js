// Biometric commitment service.
// Instead of storing raw face embeddings (which could be used to reconstruct
// a face or identify a person), we store a cryptographic commitment: an HMAC
// of the embedding vector. This is a one-way function — the original embedding
// cannot be recovered from the commitment.
//
// Duplicate detection works by comparing commitments: if two registrations
// produce the same commitment, they are the same person. The comparison is
// done in constant time to prevent timing attacks.
//
// Uses only Node.js built-in crypto. No external dependencies.

const crypto = require('crypto');

class BiometricCommitmentService {
  constructor(encryptionService) {
    this.encryption = encryptionService;
  }

  // Create a commitment from a face embedding.
  // Returns a hex string that is safe to store in the database.
  commit(embedding) {
    if (!Array.isArray(embedding) || embedding.length === 0) {
      throw new Error('Embedding must be a non-empty array');
    }
    // Canonicalise the embedding to a deterministic string
    const canonical = JSON.stringify(embedding.map(v => Math.round(v * 1e6) / 1e6));
    return this.encryption.hmac(canonical, 'biometric-commitment');
  }

  // Compare two commitments in constant time (prevents timing attacks)
  commitmentsMatch(commitmentA, commitmentB) {
    if (typeof commitmentA !== 'string' || typeof commitmentB !== 'string') {
      return false;
    }
    if (commitmentA.length !== commitmentB.length) {
      return false;
    }
    try {
      return crypto.timingSafeEqual(
        Buffer.from(commitmentA, 'hex'),
        Buffer.from(commitmentB, 'hex')
      );
    } catch {
      return false;
    }
  }

  // Verify that a new embedding matches a stored commitment
  verify(newEmbedding, storedCommitment) {
    const newCommitment = this.commit(newEmbedding);
    return this.commitmentsMatch(newCommitment, storedCommitment);
  }
}

module.exports = { BiometricCommitmentService };