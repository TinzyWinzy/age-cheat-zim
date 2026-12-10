class VerificationResult {
  constructor({ athlete, age, eligibility, revocationReason }) {
    this.athlete = athlete;
    this.age = age;
    this.eligibility = eligibility;
    this.revocationReason = revocationReason;
  }
}

module.exports = { VerificationResult };
