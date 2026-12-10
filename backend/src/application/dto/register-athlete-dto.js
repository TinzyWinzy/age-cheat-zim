class RegisterAthleteDTO {
  constructor({ name, dob, gender, school_id, sport, birthCertificate, selfie, embedding, consentGrantedBy, teamId }) {
    this.name = name;
    this.dob = dob;
    this.gender = gender || null;
    this.schoolId = school_id;
    this.sport = sport;
    this.birthCertificate = birthCertificate;
    this.selfie = selfie;
    this.embedding = embedding || null;
    this.consentGrantedBy = consentGrantedBy || null;
    this.teamId = teamId ? Number(teamId) : null;
  }
}

class RegisterAthleteResult {
  constructor({ athlete, vcJwt, qrData }) {
    this.athlete = athlete;
    this.vcJwt = vcJwt;
    this.qrData = qrData;
  }
}

module.exports = { RegisterAthleteDTO, RegisterAthleteResult };
