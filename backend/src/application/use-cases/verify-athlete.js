const { AthleteNotFoundError } = require('../../domain/errors');
const { VerificationResult } = require('../dto/verification-result-dto');

class VerifyAthleteUseCase {
  constructor({ athleteRepo, logRepo }) {
    this.athleteRepo = athleteRepo;
    this.logRepo = logRepo;
  }

  async execute(did) {
    const athlete = await this.athleteRepo.findByDid(did);
    if (!athlete) {
      throw new AthleteNotFoundError(did);
    }

    const eligibility = athlete.getEligibility();
    let revocationReason = null;

    if (athlete.isRevoked()) {
      const logs = await this.logRepo.findByAction(`Revoked athlete with DID ${did}`, 1);
      if (logs.length > 0) {
        revocationReason = logs[0].reason;
      }
    }

    // Audit log verification
    const verLog = {
      action: `Verified DID ${did} for athlete ${athlete.name}`,
      actor: 'verification-api',
      timestamp: new Date().toISOString(),
    };
    const consentLog = {
      action: `consent_given for DID ${did}`,
      actor: 'user',
      did,
      timestamp: new Date().toISOString(),
    };
    // Sequential on purpose: two concurrent chain appends race on the next
    // sequence number. The repository retries, but not racing at all is cheaper.
    await this.logRepo.save(verLog);
    await this.logRepo.save(consentLog);

    return new VerificationResult({
      athlete,
      age: athlete.age.value,
      eligibility,
      revocationReason,
    });
  }
}

module.exports = { VerifyAthleteUseCase };
