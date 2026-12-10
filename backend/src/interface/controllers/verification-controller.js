class VerificationController {
  constructor({ verifyAthleteUseCase }) {
    this.verifyAthleteUseCase = verifyAthleteUseCase;
  }

  async verify(req, res) {
    const result = await this.verifyAthleteUseCase.execute(req.params.did);
    res.json({
      ...result.athlete.toJSON(),
      age: result.age,
      eligibility: result.eligibility,
      revocationReason: result.revocationReason,
      status: result.athlete.status,
    });
  }
}

module.exports = { VerificationController };
