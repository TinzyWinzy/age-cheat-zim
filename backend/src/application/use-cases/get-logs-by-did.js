class GetLogsByDidUseCase {
  constructor({ logRepo }) {
    this.logRepo = logRepo;
  }

  async execute(did) {
    return this.logRepo.findByDid(did);
  }
}

module.exports = { GetLogsByDidUseCase };
