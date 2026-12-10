const { AthleteNotFoundError } = require('../../domain/errors');

class FlagAthleteUseCase {
  constructor({ athleteRepo, logRepo, blockchainService }) {
    this.athleteRepo = athleteRepo;
    this.logRepo = logRepo;
    this.blockchainService = blockchainService;
  }

  async execute(did, reason, evidenceUrl, actorId) {
    const athlete = await this.athleteRepo.findByDid(did);
    if (!athlete) {
      throw new AthleteNotFoundError(did);
    }

    athlete.revoke(reason);
    await this.athleteRepo.update(did, { status: 'Revoked' });

    // Revoke on blockchain if available
    if (this.blockchainService && athlete.nftTokenId) {
      try {
        await this.blockchainService.revokeCredential(athlete.nftTokenId, reason);
      } catch (err) {
        console.error('Blockchain revoke error (non-fatal):', err.message);
      }
    }

    // Audit log
    const revLog = {
      action: `Revoked athlete with DID ${did}`,
      reason,
      evidence_url: evidenceUrl,
      actor_id: actorId,
      timestamp: new Date().toISOString(),
    };
    await this.logRepo.save(revLog);

    return athlete;
  }
}

module.exports = { FlagAthleteUseCase };
