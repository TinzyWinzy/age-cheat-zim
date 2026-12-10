const { Athlete } = require('../../domain/entities/athlete');
const { BiometricHash } = require('../../domain/value-objects/biometric-hash');
const { DuplicateBiometricError, ServiceUnavailableError } = require('../../domain/errors');
const { RegisterAthleteResult } = require('../dto/register-athlete-dto');

class RegisterAthleteUseCase {
  constructor({ athleteRepo, schoolRepo, ipfsService, biometricService, biometricCommitmentService, credentialService, blockchainService, logRepo, encryptionService, postQuantumSignature }) {
    this.athleteRepo = athleteRepo;
    this.schoolRepo = schoolRepo;
    this.ipfsService = ipfsService;
    this.biometricService = biometricService;
    this.biometricCommitmentService = biometricCommitmentService;
    this.credentialService = credentialService;
    this.blockchainService = blockchainService;
    this.logRepo = logRepo;
    this.encryptionService = encryptionService;
    this.postQuantumSignature = postQuantumSignature;
  }

  async execute(dto) {
    // 1. Upload files to secure document store
    let ipfsHashes;
    try {
      ipfsHashes = await this.ipfsService.uploadFiles({
        birthCertificate: dto.birthCertificate,
      });
    } catch (err) {
      throw new ServiceUnavailableError('DOCUMENT_STORE', err.message);
    }

    // 2. Use client-provided face embedding (extracted in browser)
    // The raw image never reaches the server — only the embedding.
    let embedding;
    if (dto.embedding) {
      embedding = dto.embedding;
    } else if (this.biometricService && dto.selfie) {
      // Fallback to server-side extraction (legacy)
      try {
        embedding = await this.biometricService.extractEmbedding(dto.selfie);
      } catch (err) {
        throw new ServiceUnavailableError('FACE_SERVICE', err.message);
      }
    } else {
      throw new ServiceUnavailableError('BIOMETRIC', 'No face embedding provided');
    }
    const biometricHash = BiometricHash.fromArray(embedding);

    // Create a one-way biometric commitment (HMAC of the embedding).
    // The raw embedding is never stored — only the commitment.
    let biometricCommitment = null;
    if (this.biometricCommitmentService) {
      biometricCommitment = this.biometricCommitmentService.commit(embedding);
    }

    // 3. Check for duplicate biometrics
    const existingBiometrics = await this.athleteRepo.findAllWithBiometrics();
    const existingHashes = existingBiometrics
      .map(a => {
        try { return { id: a.id, name: a.name, hash: BiometricHash.fromJSON(a.biometric_hash) }; }
        catch { return null; }
      })
      .filter(Boolean);

    for (const existing of existingHashes) {
      if (biometricHash.matches(existing.hash)) {
        throw new DuplicateBiometricError(existing.id, existing.name, biometricHash.distance(existing.hash));
      }
    }

    // 4. Generate DID
    let identity;
    try {
      identity = this.credentialService.generateIdentity();
    } catch (err) {
      throw new ServiceUnavailableError('DID', err.message);
    }

    // 5. Create Verifiable Credential
    const vcPayload = {
      name: dto.name,
      dob: dto.dob,
      gender: dto.gender,
      sport: dto.sport,
      school_id: dto.schoolId,
      documentHash: ipfsHashes.metadataHash,
    };
    let vcJwt;
    try {
      vcJwt = await this.credentialService.createVC(vcPayload, identity.did);
    } catch (err) {
      throw new ServiceUnavailableError('VC', err.message);
    }

    // 6. Save athlete to database
    const athlete = new Athlete({
      name: dto.name,
      dob: dto.dob,
      gender: dto.gender,
      school_id: dto.schoolId,
      sport: dto.sport,
      did: identity.did,
      ipfs_hash: ipfsHashes.metadataHash, // Now a content hash from secure document store
      selfie_ipfs_hash: null,
      biometric_hash: biometricHash.toJSON(),
      team_id: dto.teamId || null,
    });
    const saved = await this.athleteRepo.save(athlete);

    // 7. Audit log registration (signed with WOTS+ for post-quantum attestation)
    const regLog = {
      action: `Registered athlete ${dto.name} with DID ${identity.did}`,
      actor: 'registration-api',
      did: identity.did,
      timestamp: new Date().toISOString(),
    };

    // Sign the registration log entry with WOTS+ if available
    if (this.postQuantumSignature) {
      const keyPair = this.postQuantumSignature.generateKeyPair();
      const message = JSON.stringify({ action: regLog.action, did: regLog.did, timestamp: regLog.timestamp });
      const signature = this.postQuantumSignature.sign(message, keyPair.privateKey);
      regLog.pq_signature = this.postQuantumSignature.serializeSignature(signature);
      regLog.pq_public_key = this.postQuantumSignature.serializeKeyPair(keyPair).publicKey;
    }

    const consentLog = {
      action: `consent_given for DID ${identity.did}`,
      actor: dto.consentGrantedBy || 'guardian',
      did: identity.did,
      payload: {
        purpose: 'age-verification',
        policy_version: process.env.CONSENT_POLICY_VERSION || '1.0.0',
        granted_by: dto.consentGrantedBy || 'guardian',
        granted_at: new Date().toISOString(),
        biometric_commitment: biometricCommitment || null,
      },
      timestamp: new Date().toISOString(),
    };
    await Promise.all([
      this.logRepo.save(regLog),
      this.logRepo.save(consentLog),
    ]);

    // 8. Generate NFT metadata and mint (non-blocking — don't fail if unavailable)
    let nftTokenId = null;
    if (this.blockchainService) {
      try {
        const teamCardMetadata = {
          athlete_did: identity.did,
          name: dto.name,
          team: dto.schoolId,
          season: new Date().getFullYear().toString(),
          sport: dto.sport,
          vc_ipfs_hash: ipfsHashes.metadataHash,
          photo_url: '',
          status: 'Active',
          issued_at: new Date().toISOString(),
        };
        const nftMetadataHash = await this.ipfsService.uploadJson(teamCardMetadata);

        const athleteAddress = identity.did.replace('did:ethr:', '');
        const mintResult = await this.blockchainService.mintCredential(
          athleteAddress,
          identity.did,
          ipfsHashes.metadataHash,
          biometricHash.toJSON(),
          `doc://${nftMetadataHash}`
        );
        nftTokenId = mintResult.tokenId;

        if (nftTokenId) {
          await this.athleteRepo.update(identity.did, {
            nft_token_id: nftTokenId,
            nft_metadata_uri: `doc://${nftMetadataHash}`,
          });
        }
      } catch (err) {
        // Blockchain failure is non-fatal for registration
        console.error('NFT minting error (non-fatal):', err.message);
      }
    }

    return new RegisterAthleteResult({
      athlete: { ...saved.toJSON(), nft_token_id: nftTokenId },
      vcJwt,
    });
  }
}

module.exports = { RegisterAthleteUseCase };
