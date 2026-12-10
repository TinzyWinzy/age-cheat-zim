const express = require('express');
const multer = require('multer');

const { authenticate, requireRole } = require('./middleware/auth');

const createRouter = (container) => {
  const router = express.Router();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

  const { asyncHandler } = require('./middleware/async-handler');
  const { validate } = require('./middleware/validate');
  const { registerAthlete: registerValidator, didParam } = require('./validators/athlete-validators');
  const { flagAthlete: flagValidator } = require('./validators/admin-validators');

  // Public eligibility check. No authentication, minimal disclosure: the
  // verdict, credential status and an age band only. Never names, schools,
  // dates of birth or documents - the public view answers "may this athlete
  // play", not "who is this child".
  router.get('/public/eligibility/:did', didParam, validate, asyncHandler(async (req, res) => {
    const athlete = await container.athleteRepo.findByDid(req.params.did);
    if (!athlete) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No credential found for this DID' } });
    }
    const years = athlete.age.value;
    const ageBand = years <= 14 ? 'U-15' : years <= 16 ? 'U-17' : years <= 18 ? 'U-19' : 'Senior';
    res.json({
      did: athlete.did,
      eligibility: athlete.getEligibility(),
      status: athlete.status,
      ageBand,
      checkedAt: new Date().toISOString(),
    });
  }));

  // Auth routes (no authentication required)
  const { AuthController } = require('./controllers/auth-controller');
  const authController = new AuthController({ db: container.db });
  router.post('/auth/login', async (req, res) => authController.login(req, res));
  router.post('/auth/register', async (req, res) => authController.register(req, res));
  router.post('/auth/refresh', async (req, res) => authController.refresh(req, res));
  router.post('/auth/request-reset', async (req, res) => authController.requestPasswordReset(req, res));
  router.post('/auth/reset-password', async (req, res) => authController.resetPassword(req, res));

  // Apply authentication to all other API routes
  router.use(authenticate);

  // Auth me and logout endpoints (require auth)
  router.get('/auth/me', async (req, res) => authController.me(req, res));
  router.post('/auth/logout', async (req, res) => authController.logout(req, res));

  // Controllers
  const athleteController = container.athleteController;
  const verificationController = container.verificationController;
  const adminController = container.adminController;
  const schoolController = container.schoolController;
  const logController = container.logController;
  const eraseAthleteUseCase = container.eraseAthleteUseCase;

  // Athlete routes
  router.post(
    '/register-athlete',
    requireRole('registrar', 'admin'),
    upload.fields([{ name: 'birthCertificate', maxCount: 1 }, { name: 'selfie', maxCount: 1 }]),
    registerValidator,
    validate,
    asyncHandler((req, res) => athleteController.register(req, res))
  );

  router.get('/athletes', asyncHandler((req, res) => athleteController.list(req, res)));
  router.get('/athlete/:did', didParam, validate, asyncHandler((req, res) => athleteController.getByDid(req, res)));

  // Verification route
  router.get('/verify/:did', didParam, validate, asyncHandler((req, res) => verificationController.verify(req, res)));

  // School routes
  router.get('/schools', asyncHandler((req, res) => schoolController.list(req, res)));

  // Admin routes (require admin role)
  router.get('/dashboard-stats', requireRole('admin'), asyncHandler((req, res) => adminController.getDashboardStats(req, res)));
  router.get('/activity-log', requireRole('admin'), asyncHandler((req, res) => adminController.getActivityLog(req, res)));
  router.get('/revoked-athletes', requireRole('admin'), asyncHandler((req, res) => adminController.getRevoked(req, res)));

  // Flag athlete (admin only — actor derived from JWT, not request body)
  router.post('/flag-athlete/:did', flagValidator, validate, requireRole('admin'), asyncHandler((req, res) => {
    // Override actor_id with authenticated user identity
    req.body = { ...req.body, actor_id: req.user.id };
    return adminController.flagAthlete(req, res);
  }));

  // Erasure route (admin only)
  router.delete('/erase-athlete/:did', requireRole('admin'), didParam, validate, asyncHandler(async (req, res) => {
    const result = await eraseAthleteUseCase.execute(req.params.did, req.user.id);
    res.json(result);
  }));

  // Log routes
  router.get('/logs/:did', didParam, validate, asyncHandler((req, res) => logController.getByDid(req, res)));

  // Dual control revocation routes
  // Step 1: Maker submits revocation request
  router.post('/revoke-request/:did', requireRole('admin'), didParam, validate, asyncHandler(async (req, res) => {
    const { reason, evidence_url } = req.body;
    if (!reason) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Reason required' } });
    }
    // Store revocation request (pending approval)
    const result = await container.db.query(
      `INSERT INTO revocation_requests (athlete_did, requested_by, reason, evidence_url, status, created_at)
       VALUES ($1, $2, $3, $4, 'pending', NOW()) RETURNING id`,
      [req.params.did, req.user.id, reason, evidence_url || null]
    );
    res.status(201).json({ requestId: result.rows[0].id, status: 'pending_approval' });
  }));

  // Step 2: Checker approves or rejects
  router.post('/revoke-approve/:requestId', requireRole('admin'), asyncHandler(async (req, res) => {
    const { requestId } = req.params;
    const { approved, rationale } = req.body;

    // Fetch the request
    const reqResult = await container.db.query(
      'SELECT * FROM revocation_requests WHERE id = $1 AND status = $2',
      [requestId, 'pending']
    );
    if (reqResult.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Revocation request not found or already processed' } });
    }
    const revocationReq = reqResult.rows[0];

    // Dual control: checker must be different from maker
    if (revocationReq.requested_by === req.user.id) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Cannot approve your own revocation request (dual control)' } });
    }

    if (approved) {
      // Execute revocation
      await container.db.query(
        'UPDATE revocation_requests SET status = $1, approved_by = $2, approved_at = NOW(), rationale = $3 WHERE id = $4',
        ['approved', req.user.id, rationale || null, requestId]
      );
      // Flag the athlete
      req.body = { reason: revocationReq.reason, evidence_url: revocationReq.evidence_url, actor_id: req.user.id };
      req.params.did = revocationReq.athlete_did;
      await adminController.flagAthlete(req, res);
    } else {
      await container.db.query(
        'UPDATE revocation_requests SET status = $1, approved_by = $2, approved_at = NOW(), rationale = $3 WHERE id = $4',
        ['rejected', req.user.id, rationale || null, requestId]
      );
      res.json({ status: 'rejected', requestId });
    }
  }));

  // List pending revocation requests
  router.get('/revoke-requests', requireRole('admin'), asyncHandler(async (req, res) => {
    const result = await container.db.query(
      `SELECT rr.*, a.name as athlete_name FROM revocation_requests rr
       LEFT JOIN athletes a ON rr.athlete_did = a.did
       WHERE rr.status = 'pending' ORDER BY rr.created_at DESC`
    );
    res.json(result.rows);
  }));

  // Guardian links
  // A guardian sees a child only because the relation was recorded here, with
  // an audit entry. Linking is an administrative act, not a self-service one.
  router.get('/me/children', requireRole('guardian', 'admin'), asyncHandler(async (req, res) => {
    const { rows } = await container.db.query(
      `SELECT a.id, a.name, a.did, a.status, a.school_id, ga.relationship
       FROM guardian_athletes ga
       JOIN athletes a ON a.id = ga.athlete_id
       WHERE ga.guardian_id = $1
       ORDER BY a.name`,
      [req.user.id]
    );
    res.json(rows);
  }));

  router.post('/guardian-links', requireRole('admin'), asyncHandler(async (req, res) => {
    const { guardianEmail, athleteDid, relationship = 'guardian' } = req.body || {};
    if (!guardianEmail || !athleteDid) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'guardianEmail and athleteDid are required' } });
    }
    const rel = ['guardian', 'parent', 'other'].includes(relationship) ? relationship : 'guardian';
    const guardian = await container.db.query('SELECT id, display_name, email FROM users WHERE email = $1', [guardianEmail]);
    if (guardian.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No user with that email' } });
    }
    const athlete = await container.db.query('SELECT id FROM athletes WHERE did = $1', [athleteDid]);
    if (athlete.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No athlete with that DID' } });
    }
    const inserted = await container.db.query(
      `INSERT INTO guardian_athletes (guardian_id, athlete_id, relationship)
       VALUES ($1, $2, $3)
       ON CONFLICT (guardian_id, athlete_id) DO UPDATE SET relationship = EXCLUDED.relationship
       RETURNING id`,
      [guardian.rows[0].id, athlete.rows[0].id, rel]
    );
    await container.logRepo.save({
      action: `Guardian link recorded: ${guardianEmail} -> ${athleteDid}`,
      actor: req.user.email || 'admin',
      did: athleteDid,
      payload: { relationship: rel },
    });
    res.status(201).json({ id: inserted.rows[0].id, guardianEmail, athleteDid, relationship: rel });
  }));

  router.delete('/guardian-links/:id', requireRole('admin'), asyncHandler(async (req, res) => {
    if (!/^\d+$/.test(req.params.id)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Link id must be numeric' } });
    }
    const { rows } = await container.db.query(
      `DELETE FROM guardian_athletes ga USING users u, athletes a
       WHERE ga.id = $1 AND ga.guardian_id = u.id AND ga.athlete_id = a.id
       RETURNING ga.id, u.email AS guardian_email, a.did AS athlete_did`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Guardian link not found' } });
    }
    await container.logRepo.save({
      action: `Guardian link removed: ${rows[0].guardian_email} -> ${rows[0].athlete_did}`,
      actor: req.user.email || 'admin',
      did: rows[0].athlete_did,
    });
    res.json({ removed: true, id: rows[0].id });
  }));

  // Athlete account links
  // An athlete login sees a credential only because an administrator linked
  // the account to a registered athlete DID. Linking writes users.did and
  // records an audit entry, mirroring guardian links above.
  router.post('/athlete-links', requireRole('admin'), asyncHandler(async (req, res) => {
    const { athleteEmail, athleteDid } = req.body || {};
    if (!athleteEmail || !athleteDid) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'athleteEmail and athleteDid are required' } });
    }
    const user = await container.db.query(
      `SELECT u.id, r.name AS role FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.email = $1`,
      [athleteEmail]
    );
    if (user.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No user with that email' } });
    }
    if (user.rows[0].role !== 'athlete') {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Linked account must have the athlete role' } });
    }
    const athlete = await container.athleteRepo.findByDid(athleteDid);
    if (!athlete) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No athlete with that DID' } });
    }
    await container.db.query('UPDATE users SET did = $1 WHERE id = $2', [athleteDid, user.rows[0].id]);
    await container.logRepo.save({
      action: `Athlete account link recorded: ${athleteEmail} -> ${athleteDid}`,
      actor: req.user.email || 'admin',
      did: athleteDid,
      payload: { linkedUserId: user.rows[0].id },
    });
    res.status(201).json({ athleteEmail, athleteDid, linked: true });
  }));

  // Document tamper check
  // At enrolment the birth certificate is stored encrypted under a
  // content-addressed key (the SHA-512 of its bytes). A presented document
  // is checked by hashing its bytes the same way and comparing against
  // the stored hash inside the athlete metadata object. Any altered byte
  // produces a different hash, so a tampered certificate mismatches while
  // the genuine document matches exactly. Every check is audit logged.
  router.post(
    '/document-check',
    requireRole('field_operator', 'registrar', 'admin'),
    upload.single('document'),
    asyncHandler(async (req, res) => {
      const did = req.body?.did;
      if (!did) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'did is required' } });
      }
      if (!req.file) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'document file is required' } });
      }
      if (!container.documentStore || !container.encryptionService) {
        return res.status(503).json({ error: { code: 'DOCUMENT_STORE_UNAVAILABLE', message: 'Encrypted document store is not configured on this deployment' } });
      }
      const athlete = await container.athleteRepo.findByDid(did);
      if (!athlete) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No athlete for that DID' } });
      }
      const presentedHash = container.encryptionService.contentHash(req.file.buffer);
      let storedHash = null;
      if (athlete.ipfsHash) {
        try {
          const metadata = await container.documentStore.retrieveJson(athlete.ipfsHash);
          storedHash = metadata.birthCertificateHash || null;
        } catch (err) {
          return res.status(503).json({ error: { code: 'DOCUMENT_STORE_UNAVAILABLE', message: 'Stored document metadata could not be read' } });
        }
      }
      const match = storedHash !== null && presentedHash === storedHash;
      await container.logRepo.save({
        action: `Document tamper check for DID ${did}: ${match ? 'MATCH' : 'MISMATCH'}`,
        actor: req.user.email || 'official',
        did,
        payload: { match, presentedHash, storedHash },
      });
      res.json({
        did,
        match,
        tampered: !match,
        presentedHash,
        storedHash,
        checkedAt: new Date().toISOString(),
      });
    })
  );

  // Teams
  // A school representative registers a squad as one team, then enrols
  // each athlete against the team id. The team passport at /team/:id is
  // what a field operator opens at the gate: the full registered squad
  // with a link to each child individual game card and public check.
  router.post('/teams', requireRole('registrar', 'admin'), asyncHandler(async (req, res) => {
    const { name, schoolId, school_id, sport, season, coachName, coach_name } = req.body || {};
    if (!name || !(schoolId || school_id) || !sport) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'name, schoolId and sport are required' } });
    }
    const { rows } = await container.db.query(
      `INSERT INTO teams (name, school_id, sport, season, coach_name, created_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [String(name), Number(schoolId || school_id), String(sport), String(season || new Date().getFullYear()), coachName || coach_name || null, req.user.id]
    );
    await container.logRepo.save({
      action: `Team registered: ${rows[0].name} (${rows[0].sport})`,
      actor: req.user.email || 'registrar',
      did: null,
      payload: { teamId: rows[0].id, schoolId: rows[0].school_id },
    });
    res.status(201).json(rows[0]);
  }));

  router.get('/teams', requireRole('registrar', 'admin', 'field_operator'), asyncHandler(async (req, res) => {
    const { rows } = await container.db.query(
      `SELECT t.*, s.name AS school_name, COUNT(a.id)::int AS athlete_count
       FROM teams t
       LEFT JOIN schools s ON s.id = t.school_id
       LEFT JOIN athletes a ON a.team_id = t.id
       GROUP BY t.id, s.name
       ORDER BY t.created_at DESC LIMIT 100`
    );
    res.json(rows);
  }));

  router.get('/teams/:id', requireRole('registrar', 'admin', 'field_operator'), asyncHandler(async (req, res) => {
    if (!/^\d+$/.test(req.params.id)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Team id must be numeric' } });
    }
    const teamRes = await container.db.query(
      `SELECT t.*, s.name AS school_name FROM teams t LEFT JOIN schools s ON s.id = t.school_id WHERE t.id = $1`,
      [req.params.id]
    );
    if (teamRes.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No team with that id' } });
    }
    const athletesRes = await container.db.query(
      `SELECT id, name, dob, gender, sport, school_id, did, status FROM athletes WHERE team_id = $1 ORDER BY name ASC`,
      [req.params.id]
    );
    const athletes = athletesRes.rows.map((row) => ({
      ...row,
      dob: row.dob ? new Date(row.dob).toISOString().split('T')[0] : null,
    }));
    res.json({ ...teamRes.rows[0], athletes });
  }));

  // Appeals
  // A guardian or athlete appeal is persisted with the submitting account,
  // and the adjudication panel reads them through GET /appeals. Submission
  // is an authenticated act, so actor identity comes from the session.
  router.post('/appeals', requireRole('athlete', 'guardian'), asyncHandler(async (req, res) => {
    const { reason, evidence, contactEmail } = req.body || {};
    if (!reason || !evidence || !contactEmail) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'reason, evidence and contactEmail are required' } });
    }
    const { rows } = await container.db.query(
      `INSERT INTO appeals (submitted_by, reason, evidence, contact_email, status)
       VALUES ($1, $2, $3, $4, 'submitted') RETURNING id, reason, status, created_at`,
      [req.user.id, String(reason), String(evidence), String(contactEmail)]
    );
    await container.logRepo.save({
      action: `Appeal submitted by ${req.user.email || req.user.id}`,
      actor: req.user.email || 'appeal',
      did: req.user.did || null,
      payload: { appealId: rows[0].id, reason: String(reason) },
    });
    res.status(201).json({ id: rows[0].id, reason: rows[0].reason, status: rows[0].status, createdAt: rows[0].created_at });
  }));

  router.get('/appeals', requireRole('adjudicator', 'admin'), asyncHandler(async (req, res) => {
    const { rows } = await container.db.query(
      `SELECT a.id, a.reason, a.evidence, a.contact_email, a.status, a.created_at,
              u.display_name AS submitted_by_name, u.email AS submitted_by_email, r.name AS submitted_by_role
       FROM appeals a
       JOIN users u ON u.id = a.submitted_by
       LEFT JOIN roles r ON r.id = u.role_id
       ORDER BY (a.status = 'submitted') DESC, a.created_at DESC LIMIT 100`
    );
    res.json(rows.map((row) => ({
      id: row.id,
      reason: row.reason,
      evidence: row.evidence,
      contactEmail: row.contact_email,
      status: row.status,
      createdAt: row.created_at,
      submittedByName: row.submitted_by_name,
      submittedByEmail: row.submitted_by_email,
      submittedByRole: row.submitted_by_role,
    })));
  }));

  // ---------------------------------------------------------------------------
  // Adjudication cases
  // A case is the durable record behind a contested registration. The
  // adjudicator decides, but a revoke-both decision only queues a revocation
  // request: enforcement still needs the dual-control approval above, so no
  // single adjudicator can revoke a credential alone.
  // ---------------------------------------------------------------------------
  const CASE_DECISIONS = ['issue-a', 'freeze-both', 'revoke-both', 'request-evidence'];

  const CASE_SELECT = `
    SELECT c.*, u.display_name AS decided_by_name, a.name AS athlete_name, a.status AS athlete_status
    FROM adjudication_cases c
    LEFT JOIN users u ON c.decided_by = u.id
    LEFT JOIN athletes a ON c.athlete_did = a.did
  `;

  const shapeCase = (row) => ({
    id: row.id,
    caseRef: row.case_ref,
    athleteDid: row.athlete_did,
    athleteName: row.athlete_name || null,
    athleteStatus: row.athlete_status || null,
    signal: row.signal,
    score: row.score === null ? null : Number(row.score),
    policyVersion: row.policy_version,
    status: row.status,
    decision: row.decision,
    rationale: row.rationale,
    decidedByName: row.decided_by_name || null,
    createdAt: row.created_at,
    decidedAt: row.decided_at,
    dueAt: row.due_at,
    daysLeft: row.due_at ? Math.max(0, Math.ceil((new Date(row.due_at) - Date.now()) / 86400000)) : null,
  });

  router.get('/cases', requireRole('adjudicator', 'admin'), asyncHandler(async (req, res) => {
    const { rows } = await container.db.query(
      `${CASE_SELECT} ORDER BY (c.status = 'open') DESC, c.created_at DESC LIMIT 100`
    );
    res.json(rows.map(shapeCase));
  }));

  router.get('/cases/:caseId', requireRole('adjudicator', 'admin'), asyncHandler(async (req, res) => {
    if (!/^\d+$/.test(req.params.caseId)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Case id must be numeric' } });
    }
    const { rows } = await container.db.query(`${CASE_SELECT} WHERE c.id = $1`, [req.params.caseId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Case not found' } });
    }
    res.json(shapeCase(rows[0]));
  }));

  router.post('/cases', requireRole('adjudicator', 'admin'), asyncHandler(async (req, res) => {
    const { athleteDid, signal = 'Medium', score = null, policyVersion = 'v2.3', dueInDays = 7 } = req.body || {};
    if (!athleteDid) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'athleteDid is required' } });
    }
    const athlete = await container.athleteRepo.findByDid(athleteDid);
    if (!athlete) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No athlete for that DID' } });
    }
    const sig = ['Decisive', 'High', 'Medium', 'Low'].includes(signal) ? signal : 'Medium';
    const { rows } = await container.db.query(
      `INSERT INTO adjudication_cases (athlete_did, signal, score, policy_version, due_at)
       VALUES ($1, $2, $3, $4, now() + ($5 || ' days')::interval) RETURNING id`,
      [athleteDid, sig, score, policyVersion, String(dueInDays)]
    );
    await container.logRepo.save({
      action: `Adjudication case opened for DID ${athleteDid}`,
      actor: req.user.email || 'adjudicator',
      did: athleteDid,
      payload: { signal: sig, policy: policyVersion },
    });
    const created = await container.db.query(`${CASE_SELECT} WHERE c.id = $1`, [rows[0].id]);
    res.status(201).json(shapeCase(created.rows[0]));
  }));

  router.post('/cases/:caseId/decide', requireRole('adjudicator', 'admin'), asyncHandler(async (req, res) => {
    const { decision, rationale } = req.body || {};
    if (!/^\d+$/.test(req.params.caseId)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Case id must be numeric' } });
    }
    if (!CASE_DECISIONS.includes(decision)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: `decision must be one of ${CASE_DECISIONS.join(', ')}` } });
    }
    if (!rationale || !rationale.trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'rationale is required' } });
    }

    const { rows } = await container.db.query(
      `UPDATE adjudication_cases
       SET status = 'decided', decision = $1, rationale = $2, decided_by = $3, decided_at = now()
       WHERE id = $4 AND status = 'open'
       RETURNING *`,
      [decision, rationale.trim(), req.user.id, req.params.caseId]
    );
    if (rows.length === 0) {
      return res.status(409).json({ error: { code: 'CONFLICT', message: 'Case not found or already decided' } });
    }
    const c = rows[0];

    let revocationRequestId = null;
    if (decision === 'revoke-both') {
      const rr = await container.db.query(
        `INSERT INTO revocation_requests (athlete_did, requested_by, reason, rationale, status, created_at)
         VALUES ($1, $2, $3, $4, 'pending', NOW()) RETURNING id`,
        [c.athlete_did, req.user.id, `Adjudication ${c.case_ref}: ${rationale.trim()}`, `case:${c.case_ref}`]
      );
      revocationRequestId = rr.rows[0].id;
    }

    await container.logRepo.save({
      action: `Adjudication decision ${decision} on ${c.case_ref}`,
      actor: req.user.email || 'adjudicator',
      did: c.athlete_did,
      payload: { rationale: rationale.trim(), revocation_request_id: revocationRequestId },
    });

    const fresh = await container.db.query(`${CASE_SELECT} WHERE c.id = $1`, [c.id]);
    res.json({ ...shapeCase(fresh.rows[0]), revocationRequestId });
  }));

  return router;
};

module.exports = { createRouter };