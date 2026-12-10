const { Age } = require('../value-objects/age');

const STATUS_ACTIVE = 'Active';
const STATUS_REVOKED = 'Revoked';
const STATUS_INELIGIBLE = 'Ineligible';
const ELIGIBILITY_ELIGIBLE = 'Eligible';

class Athlete {
  constructor(data) {
    this.id = data.id || null;
    this.name = data.name;
    const parsedDob = data.dob instanceof Date ? data.dob : new Date(data.dob);
    this.dob = Number.isNaN(parsedDob.getTime()) ? null : parsedDob;
    this.gender = data.gender || null;
    this.schoolId = data.schoolId || data.school_id;
    this.sport = data.sport;
    this.did = data.did;
    this.ipfsHash = data.ipfsHash || data.ipfs_hash || null;
    this.selfieIpfsHash = data.selfieIpfsHash || data.selfie_ipfs_hash || null;
    this.biometricHash = data.biometricHash || data.biometric_hash || null;
    this.status = data.status || STATUS_ACTIVE;
    this.nftTokenId = data.nftTokenId || data.nft_token_id || null;
    this.nftMetadataUri = data.nftMetadataUri || data.nft_metadata_uri || null;
    this.registeredAt = data.registeredAt || data.registered_at || new Date();
    this.revocationReason = data.revocationReason || null;
    this.teamId = data.teamId || data.team_id || null;
  }

  get age() {
    return Age.fromDateOfBirth(this.dob);
  }

  isEligible() {
    return this.age.isEligible();
  }

  isRevoked() {
    return this.status && this.status.toLowerCase() === STATUS_REVOKED.toLowerCase();
  }

  getEligibility() {
    if (this.isRevoked()) {
      return 'Revoked';
    }
    if (!this.isEligible()) {
      return STATUS_INELIGIBLE;
    }
    return ELIGIBILITY_ELIGIBLE;
  }

  revoke(reason) {
    this.status = STATUS_REVOKED;
    this.revocationReason = reason;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      dob: this.dob ? this.dob.toISOString().split('T')[0] : null,
      gender: this.gender,
      school_id: this.schoolId,
      sport: this.sport,
      did: this.did,
      ipfs_hash: this.ipfsHash,
      selfie_ipfs_hash: this.selfieIpfsHash,
      status: this.status,
      nft_token_id: this.nftTokenId,
      nft_metadata_uri: this.nftMetadataUri,
      registered_at: this.registeredAt,
      team_id: this.teamId,
    };
  }

  static fromDB(row) {
    return new Athlete(row);
  }
}

module.exports = { Athlete, STATUS_ACTIVE, STATUS_REVOKED };
