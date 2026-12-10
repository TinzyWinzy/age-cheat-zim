class SchoolController {
  constructor({ listSchoolsUseCase }) {
    this.listSchoolsUseCase = listSchoolsUseCase;
  }

  async list(req, res) {
    const schools = await this.listSchoolsUseCase.execute();
    res.json(schools.map(s => s.toJSON()));
  }
}

module.exports = { SchoolController };
