class GetRevokedAthletesUseCase {
  constructor({ athleteRepo, logRepo }) {
    this.athleteRepo = athleteRepo;
    this.logRepo = logRepo;
  }

  async execute() {
    const athletes = await this.athleteRepo.findRevoked();
    const results = await Promise.all(athletes.map(async (athlete) => {
      const logs = await this.logRepo.findByAction(`Revoked athlete with DID ${athlete.did}`, 1);
      const log = logs[0] || {};
      return {
        name: athlete.name,
        did: athlete.did,
        reason: log.reason || null,
        evidence_url: log.evidence_url || null,
        actor_id: log.actor_id || null,
        timestamp: log.timestamp || null,
      };
    }));
    return results;
  }
}

module.exports = { GetRevokedAthletesUseCase };
