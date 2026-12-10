class LogController {
  constructor({ getLogsByDidUseCase }) {
    this.getLogsByDidUseCase = getLogsByDidUseCase;
  }

  async getByDid(req, res) {
    const logs = await this.getLogsByDidUseCase.execute(req.params.did);
    res.json(logs);
  }
}

module.exports = { LogController };
