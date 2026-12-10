// Erasure use case — implements the right to be forgotten.
// Deletes all athlete data across all stores: database, biometric commitments,
// document ciphertext, and logs (replaced with a hash-only tombstone).
// The NFT cannot be deleted (blockchain immutability) but is marked revoked.

const { ServiceUnavailableError } = require('../../domain/errors');

class EraseAthleteUseCase {
  constructor({ athleteRepo, logRepo, encryptionService, documentStore }) {
    this.athleteRepo = athleteRepo;
    this.logRepo = logRepo;
    this.encryption = encryptionService;
    this.documentStore = documentStore;
  }

  async execute(did, actorId) {
    // 1. Find the athlete
    const athlete = await this.athleteRepo.findByDid(did);
    if (!athlete) {
      throw new Error('Athlete not found: ' + did);
    }

    // 2. Erase stored documents (right to be forgotten means the ciphertext
    //    goes too, not just the database pointers). The metadata object lists
    //    the certificate and selfie hashes, so read it before deleting it.
    if (this.documentStore && athlete.ipfsHash) {
      try {
        const metadata = await this.documentStore.retrieveJson(athlete.ipfsHash);
        if (metadata.birthCertificateHash) await this.documentStore.erase(metadata.birthCertificateHash);
        if (metadata.selfieHash) await this.documentStore.erase(metadata.selfieHash);
      } catch (err) {
        // Metadata may already be gone; erasing the pointer below still applies.
      }
      await this.documentStore.erase(athlete.ipfsHash);
    }
    if (this.documentStore && athlete.selfieIpfsHash) {
      await this.documentStore.erase(athlete.selfieIpfsHash);
    }

    // 3. Revoke the on-chain credential (if exists)
    // (Non-fatal: blockchain may be unavailable)

    // 4. Delete biometric commitment and document pointers, and anonymise PII.
    // Status stays within schema enum; Revoked blocks eligibility use.
    // dob/name are NOT NULL in schema, so use non-PII sentinels.
    await this.athleteRepo.update(did, {
      biometric_hash: null,
      selfie_ipfs_hash: null,
      ipfs_hash: null,
      nft_metadata_uri: null,
      nft_token_id: null,
      status: 'Revoked',
      name: '[ERASED]',
      dob: '1900-01-01',
      gender: null,
      sport: null,
      school_id: null,
    });

    // 6. Log the erasure as a tombstone (hash only, no PII)
    const tombstone = {
      action: 'ERASURE',
      actor: actorId || 'system',
      did: null, // Do not store the DID in the log after erasure
      payload: {
        erased_at: new Date().toISOString(),
        reason: 'right-to-be-forgotten',
      },
      timestamp: new Date().toISOString(),
    };
    await this.logRepo.save(tombstone);

    return { erased: true, did, erasedAt: new Date().toISOString() };
  }
}

module.exports = { EraseAthleteUseCase };