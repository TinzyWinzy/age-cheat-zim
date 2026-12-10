class ListAthletesUseCase {
  constructor({ athleteRepo }) {
    this.athleteRepo = athleteRepo;
  }

  async execute() {
    const athletes = await this.athleteRepo.findAll();
    return athletes.map(a => a.toJSON());
  }
}

module.exports = { ListAthletesUseCase };
