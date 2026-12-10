class AdminController {
  constructor({ flagAthleteUseCase, getRevokedAthletesUseCase, getDashboardStatsUseCase, getActivityLogUseCase }) {
    this.flagAthleteUseCase = flagAthleteUseCase;
    this.getRevokedAthletesUseCase = getRevokedAthletesUseCase;
    this.getDashboardStatsUseCase = getDashboardStatsUseCase;
    this.getActivityLogUseCase = getActivityLogUseCase;
  }

  async flagAthlete(req, res) {
    const { did } = req.params;
    const { reason, evidence_url } = req.body;
    // Use the authenticated user's identity, not a client-supplied actor_id
    const actor_id = req.user ? req.user.apiKey : 'anonymous';
    const athlete = await this.flagAthleteUseCase.execute(did, reason, evidence_url, actor_id);
    res.json({ message: 'Athlete credential revoked.', athlete: athlete.toJSON() });
  }

  async getRevoked(req, res) {
    const results = await this.getRevokedAthletesUseCase.execute();
    res.json(results);
  }

  async getDashboardStats(req, res) {
    const stats = await this.getDashboardStatsUseCase.execute();
    res.json(stats);
  }

  async getActivityLog(req, res) {
    const logs = await this.getActivityLogUseCase.execute();
    res.json(logs);
  }
}

module.exports = { AdminController };
