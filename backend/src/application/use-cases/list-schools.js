class ListSchoolsUseCase {
  constructor({ schoolRepo }) {
    this.schoolRepo = schoolRepo;
  }

  async execute() {
    return this.schoolRepo.findAll();
  }
}

module.exports = { ListSchoolsUseCase };
