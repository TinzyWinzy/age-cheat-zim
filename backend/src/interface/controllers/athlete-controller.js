const { RegisterAthleteDTO } = require('../../application/dto/register-athlete-dto');

class AthleteController {
  constructor({ registerAthleteUseCase, listAthletesUseCase, getAthleteByDidUseCase }) {
    this.registerAthleteUseCase = registerAthleteUseCase;
    this.listAthletesUseCase = listAthletesUseCase;
    this.getAthleteByDidUseCase = getAthleteByDidUseCase;
  }

  async register(req, res) {
    // Parse embedding from JSON body if provided (client-side extraction)
    let embedding = null;
    if (req.body.embedding) {
      try {
        embedding = typeof req.body.embedding === 'string'
          ? JSON.parse(req.body.embedding)
          : req.body.embedding;
      } catch (e) {
        // Ignore parse errors — will fail validation downstream
      }
    }

    const dto = new RegisterAthleteDTO({
      name: req.body.name,
      dob: req.body.dob,
      gender: req.body.gender,
      school_id: req.body.school_id || req.body.schoolId,
      sport: req.body.sport,
      birthCertificate: req.file ? req.file.buffer : (req.files && req.files.birthCertificate ? req.files.birthCertificate[0].buffer : null),
      selfie: null, // No raw image — client sends embedding only
      embedding: embedding,
      consentGrantedBy: req.body.consentGrantedBy || req.body.guardianName,
      teamId: req.body.team_id || req.body.teamId || null,
    });
    const result = await this.registerAthleteUseCase.execute(dto);
    // Return the verifiable credential alongside the athlete record. The
    // registration screen encodes vc_jwt into the success QR, so omitting
    // it silently downgraded the QR to a bare DID pickup.
    res.status(201).json({ ...result.athlete, vcJwt: result.vcJwt, vc_jwt: result.vcJwt });
  }

  async list(req, res) {
    const athletes = await this.listAthletesUseCase.execute();
    res.json(athletes);
  }

  async getByDid(req, res) {
    const athlete = await this.getAthleteByDidUseCase.execute(req.params.did);
    res.json(athlete);
  }
}

module.exports = { AthleteController };
