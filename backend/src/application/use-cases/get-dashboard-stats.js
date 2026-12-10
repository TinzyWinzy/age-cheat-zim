const { DashboardStats } = require('../dto/dashboard-stats-dto');

class GetDashboardStatsUseCase {
  constructor({ athleteRepo, schoolRepo, logRepo }) {
    this.athleteRepo = athleteRepo;
    this.schoolRepo = schoolRepo;
    this.logRepo = logRepo;
  }

  async execute() {
    const [totalAthletes, totalSchools, totalVerifications] = await Promise.all([
      this.athleteRepo.count(),
      this.schoolRepo.count(),
      this.logRepo.countVerifications(),
    ]);
    return new DashboardStats({ totalAthletes, totalSchools, totalVerifications });
  }
}

module.exports = { GetDashboardStatsUseCase };
