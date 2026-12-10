const { AthleteNotFoundError } = require('../../domain/errors');

class GetAthleteByDidUseCase {
  constructor({ athleteRepo }) {
    this.athleteRepo = athleteRepo;
  }

  async execute(did) {
    const athlete = await this.athleteRepo.findByDid(did);
    if (!athlete) {
      throw new AthleteNotFoundError(did);
    }
    return athlete.toJSON();
  }
}

module.exports = { GetAthleteByDidUseCase };
