class GetActivityLogUseCase {
  constructor({ logRepo }) {
    this.logRepo = logRepo;
  }

  async execute() {
    return this.logRepo.findRecent(10);
  }
}

module.exports = { GetActivityLogUseCase };
