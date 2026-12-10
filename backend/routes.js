const express = require('express');
const multer = require('multer');
const { body, param, validationResult } = require('express-validator');
const router = express.Router();
const db = require('./db');
const { uploadToIPFS, uploadTeamCardMetadataToIPFS } = require('./ipfs');
const { generateAthleteIdentity, createAthleteVC } = require('./identity');
const fetch = require('node-fetch');
const FormData = require('form-data');
const crypto = require('crypto');
const { getValidPolygonAddressFromDID } = require('./utils');
const { ethers } = require('ethers');
const pino = require('pino');

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

let athleteCredential = null;
const TEAM_CARD_NFT_ADDRESS = process.env.TEAM_CARD_NFT_ADDRESS;
if (TEAM_CARD_NFT_ADDRESS) {
  if (!ethers.isAddress(TEAM_CARD_NFT_ADDRESS)) {
    throw new Error('TEAM_CARD_NFT_ADDRESS is not a valid Ethereum address.');
  }
  const ATHLETE_CREDENTIAL_ABI = require('./contracts/AthleteCredential.json').abi;
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const signerPk = process.env.SIGNER_PRIVATE_KEY;
  if (!signerPk || !signerPk.startsWith('0x')) {
    throw new Error('SIGNER_PRIVATE_KEY must be set to a 0x-prefixed hex string for blockchain transactions.');
  }
  const wallet = new ethers.Wallet(signerPk, provider);
  athleteCredential = new ethers.Contract(TEAM_CARD_NFT_ADDRESS, ATHLETE_CREDENTIAL_ABI, wallet);
  logger.info({ address: TEAM_CARD_NFT_ADDRESS }, 'Blockchain contract initialized');
} else {
  logger.warn('TEAM_CARD_NFT_ADDRESS not set - blockchain features disabled');
}

// Helper to get face embedding from Python service
async function getFaceEmbedding(imageBuffer) {
  const formData = new FormData();
  formData.append('image', imageBuffer, { filename: 'selfie.jpg' });
  const response = await fetch(process.env.FACE_SERVICE_URL || 'http://localhost:5001/extract-embedding', {
    method: 'POST',
    body: formData,
    headers: formData.getHeaders(),
  });
  if (!response.ok) { throw new Error('Face service error'); }
  const data = await response.json();
  if (!data.embedding) { throw new Error(data.error || 'No embedding returned'); }
  return data.embedding;
}

// Helper to compare embeddings
async function compareEmbeddings(newEmbedding, existingEmbeddings) {
  const response = await fetch(process.env.FACE_SERVICE_URL_COMPARE || 'http://localhost:5001/compare-embedding', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      new_embedding: newEmbedding,
      existing_embeddings: existingEmbeddings,
      threshold: 10.0,
    }),
  });
  if (!response.ok) { throw new Error('Face service error'); }
  return await response.json();
}

// Helper to hash and pin log to IPFS
async function hashAndPinLog(logObj) {
  const logString = JSON.stringify(logObj);
  const hash = crypto.createHash('sha256').update(logString).digest('hex');
  let ipfs_cid = null;
  try {
    ipfs_cid = await uploadTeamCardMetadataToIPFS({ ...logObj, hash });
  } catch (err) {
    logger.error(err, 'IPFS log pin error');
  }
  return { hash, ipfs_cid };
}

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: errors.array() } });
  }
  next();
};

// POST /register-athlete
router.post(
  '/register-athlete',
  upload.fields([
    { name: 'birthCertificate', maxCount: 1 },
    { name: 'selfie', maxCount: 1 },
  ]),
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 255 }),
    body('dob').isISO8601().withMessage('DOB must be a valid ISO 8601 date'),
    body('gender').optional().isIn(['male', 'female', 'other']).withMessage('Gender must be male, female, or other'),
    body('school_id').isInt({ min: 1 }).withMessage('School ID must be a positive integer'),
    body('sport').trim().notEmpty().withMessage('Sport is required').isLength({ max: 100 }),
  ],
  validate,
  async (req, res) => {
    const { name, dob, gender, school_id, sport } = req.body;
    const files = req.files;
    const log = req.log || logger;

    if (!files || !files.birthCertificate || !files.selfie) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Birth certificate and selfie files are required.' } });
    }

    try {
      // 1. Upload files to IPFS
      let ipfsHashes;
      try {
        ipfsHashes = await uploadToIPFS(files);
      } catch (ipfsErr) {
        log.error(ipfsErr, 'IPFS upload error');
        return res.status(502).json({ error: { code: 'IPFS_ERROR', message: 'Failed to upload files to IPFS' } });
      }

      // 2. Extract face embedding
      let embedding;
      try {
        embedding = await getFaceEmbedding(files.selfie[0].buffer);
      } catch (err) {
        log.error(err, 'Biometric service error');
        return res.status(502).json({ error: { code: 'FACE_SERVICE_ERROR', message: 'Biometric service error', detail: err.message } });
      }

      // 3. Fetch existing embeddings for dedup
      let existingAthletes = [];
      let existingEmbeddings = [];
      try {
        const { rows } = await db.query('SELECT id, name, biometric_hash FROM athletes WHERE biometric_hash IS NOT NULL');
        existingAthletes = rows;
        existingEmbeddings = rows.map(a => {
          try { return JSON.parse(a.biometric_hash); } catch { return null; }
        }).filter(e => { return Array.isArray(e); });
      } catch (dbErr) {
        log.error(dbErr, 'DB fetch error');
        return res.status(500).json({ error: { code: 'DB_ERROR', message: 'Failed to fetch existing biometric hashes' } });
      }

      // 4. Compare new embedding to existing
      if (existingEmbeddings.length > 0) {
        let compareResult;
        try {
          compareResult = await compareEmbeddings(embedding, existingEmbeddings);
        } catch (err) {
          log.error(err, 'Biometric compare error');
          return res.status(502).json({ error: { code: 'FACE_SERVICE_ERROR', message: 'Biometric compare error' } });
        }
        if (compareResult.match) {
          const matchedAthlete = existingAthletes[compareResult.best_idx];
          return res.status(409).json({
            error: { code: 'DUPLICATE_BIOMETRIC', message: 'This face is already registered.' },
            match_score: compareResult.best_score,
            matched_athlete: { id: matchedAthlete.id, name: matchedAthlete.name }
          });
        }
      }

      // 5. Generate DID
      let did, privateKey;
      try {
        const identity = generateAthleteIdentity();
        did = identity.did;
        privateKey = identity.privateKey;
      } catch (idErr) {
        log.error(idErr, 'DID generation error');
        return res.status(500).json({ error: { code: 'DID_ERROR', message: 'Failed to generate athlete identity' } });
      }

      // 6. Create Verifiable Credential
      const vcPayload = { name, dob, gender, sport, school_id, ipfsHash: ipfsHashes.metadataHash };
      let vcJwt;
      try {
        vcJwt = await createAthleteVC(vcPayload, did);
      } catch (vcErr) {
        log.error(vcErr, 'VC creation error');
        return res.status(500).json({ error: { code: 'VC_ERROR', message: 'Failed to create verifiable credential' } });
      }

      // 7. Save athlete to DB
      let result;
      try {
        result = await db.query(
          'INSERT INTO athletes (name, dob, gender, school_id, sport, did, ipfs_hash, selfie_ipfs_hash, private_key, biometric_hash) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *',
          [name, dob, gender, school_id, sport, did, ipfsHashes.metadataHash, ipfsHashes.selfieHash, privateKey, JSON.stringify(embedding)]
        );
      } catch (dbErr) {
        log.error(dbErr, 'DB insert error');
        return res.status(500).json({ error: { code: 'DB_ERROR', message: 'Failed to save athlete to database' } });
      }

      // 8. Log registration + consent
      const regLog = { action: `Registered athlete ${name} with DID ${did}`, actor: 'registration-api', timestamp: new Date().toISOString() };
      const regPin = await hashAndPinLog(regLog);
      await db.query('INSERT INTO vc_logs (action, actor, timestamp, ipfs_cid) VALUES ($1, $2, $3, $4)', [regLog.action, regLog.actor, regLog.timestamp, regPin.ipfs_cid]);

      const consentLog = { action: `consent_given for DID ${did}`, actor: 'user', did, timestamp: new Date().toISOString() };
      const consentPin = await hashAndPinLog(consentLog);
      await db.query('INSERT INTO vc_logs (action, actor, timestamp, ipfs_cid) VALUES ($1, $2, $3, $4)', [consentLog.action, consentLog.actor, consentLog.timestamp, consentPin.ipfs_cid]);

      // 9. NFT minting (optional — only if contract configured)
      let nftTokenId = null;
      if (athleteCredential) {
        const teamCardMetadata = {
          athlete_did: did, name, team: school_id, season: new Date().getFullYear().toString(), sport,
          vc_ipfs_hash: ipfsHashes.metadataHash,
          photo_url: ipfsHashes.selfieHash ? `ipfs://${ipfsHashes.selfieHash}` : '',
          status: 'Active', issued_at: new Date().toISOString()
        };
        let nftMetadataHash;
        try {
          nftMetadataHash = await uploadTeamCardMetadataToIPFS(teamCardMetadata);
        } catch (err) {
          log.error(err, 'NFT metadata IPFS upload error');
        }
        if (nftMetadataHash) {
          try {
            const athleteWalletAddress = getValidPolygonAddressFromDID(did);
            if (!ethers.isAddress(athleteWalletAddress)) {
              throw new Error('Invalid athlete wallet address: ' + athleteWalletAddress);
            }
            const tx = await athleteCredential.mintCredential(
              athleteWalletAddress, did, ipfsHashes.metadataHash,
              ethers.encodeBytes32String('biohash'),
              `ipfs://${nftMetadataHash}`
            );
            const receipt = await tx.wait();
            nftTokenId = receipt && receipt.events && receipt.events[0] ? receipt.events[0].args.tokenId.toString() : null;
            await db.query('UPDATE athletes SET nft_token_id = $1, nft_metadata_uri = $2 WHERE did = $3', [nftTokenId, `ipfs://${nftMetadataHash}`, did]);
          } catch (err) {
            log.error(err, 'NFT minting error');
          }
        }
      }

      res.status(201).json({ ...result.rows[0], vc_jwt: vcJwt });
    } catch (err) {
      log.error(err, 'Error registering athlete');
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error registering athlete' } });
    }
  }
);

// GET /verify/:did
router.get('/verify/:did',
  [param('did').trim().notEmpty().withMessage('DID is required')],
  validate,
  async (req, res) => {
    const { did } = req.params;
    const log = req.log || logger;

    try {
      const result = await db.query('SELECT * FROM athletes WHERE did = $1', [did]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No athlete found with that DID.' } });
      }

      const athlete = result.rows[0];
      const dob = new Date(athlete.dob);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) { age--; }

      let eligibility = 'Eligible';
      let revocationReason = null;
      if (athlete.status && athlete.status.toLowerCase() === 'revoked') {
        eligibility = 'Revoked';
        const logResult = await db.query(
          "SELECT reason FROM vc_logs WHERE action LIKE $1 AND reason IS NOT NULL ORDER BY timestamp DESC LIMIT 1",
          [`Revoked athlete with DID ${did}`]
        );
        if (logResult.rows.length > 0) { revocationReason = logResult.rows[0].reason; }
      } else if (age < 10 || age > 18) {
        eligibility = 'Ineligible';
      }

      const verLog = { action: `Verified DID ${did} for athlete ${athlete.name}`, actor: 'verification-api', timestamp: new Date().toISOString() };
      const verPin = await hashAndPinLog(verLog);
      await db.query('INSERT INTO vc_logs (action, actor, timestamp, ipfs_cid) VALUES ($1, $2, $3, $4)', [verLog.action, verLog.actor, verLog.timestamp, verPin.ipfs_cid]);

      const consentLog = { action: `consent_given for DID ${did}`, actor: 'user', did, timestamp: new Date().toISOString() };
      const consentPin = await hashAndPinLog(consentLog);
      await db.query('INSERT INTO vc_logs (action, actor, timestamp, ipfs_cid) VALUES ($1, $2, $3, $4)', [consentLog.action, consentLog.actor, consentLog.timestamp, consentPin.ipfs_cid]);

      res.json({ ...athlete, age, eligibility, revocationReason, status: athlete.status });
    } catch (err) {
      log.error(err, 'Error verifying athlete');
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error verifying athlete' } });
    }
  }
);

// GET /schools
router.get('/schools', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM schools ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    req.log.error(err, 'Error fetching schools');
    res.status(500).json({ error: { code: 'DB_ERROR', message: 'Error fetching schools' } });
  }
});

// GET /dashboard-stats
router.get('/dashboard-stats', async (req, res) => {
    try {
        const [athletesCount, schoolsCount, logsCount] = await Promise.all([
            db.query('SELECT COUNT(*) FROM athletes'),
            db.query('SELECT COUNT(*) FROM schools'),
            db.query("SELECT COUNT(*) FROM vc_logs WHERE action LIKE 'Verified DID%'"),
        ]);
        res.json({
            totalAthletes: parseInt(athletesCount.rows[0].count, 10),
            totalSchools: parseInt(schoolsCount.rows[0].count, 10),
            totalVerifications: parseInt(logsCount.rows[0].count, 10),
        });
    } catch (err) {
        req.log.error(err, 'Error fetching dashboard stats');
        res.status(500).json({ error: { code: 'DB_ERROR', message: 'Error fetching dashboard stats' } });
    }
});

// GET /activity-log
router.get('/activity-log', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM vc_logs ORDER BY timestamp DESC LIMIT 10');
        res.json(result.rows);
    } catch (err) {
        req.log.error(err, 'Error fetching activity log');
        res.status(500).json({ error: { code: 'DB_ERROR', message: 'Error fetching activity log' } });
    }
});

// POST /flag-athlete/:did
router.post('/flag-athlete/:did',
  param('did').trim().notEmpty().withMessage('DID is required'),
  validate,
  async (req, res) => {
    const { did } = req.params;
    const { reason, evidence_url, actor_id } = req.body;
    const log = req.log || logger;
    if (!reason || !actor_id) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Reason and actor_id are required.' } });
    }
    try {
      const updateResult = await db.query(
        "UPDATE athletes SET status = 'Revoked' WHERE did = $1 RETURNING *",
        [did]
      );
      if (updateResult.rows.length === 0) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Athlete not found.' } });
      }
      const revLog = { action: `Revoked athlete with DID ${did}`, reason, evidence_url, actor_id, timestamp: new Date().toISOString() };
      const revPin = await hashAndPinLog(revLog);
      await db.query(
        'INSERT INTO vc_logs (action, reason, evidence_url, actor_id, timestamp, ipfs_cid) VALUES ($1, $2, $3, $4, $5, $6)',
        [revLog.action, revLog.reason, revLog.evidence_url, revLog.actor_id, revLog.timestamp, revPin.ipfs_cid]
      );
      res.json({ message: 'Athlete credential revoked.', athlete: updateResult.rows[0] });
    } catch (err) {
      log.error(err, 'Error flagging athlete');
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to revoke athlete.' } });
    }
  }
);

// GET /revoked-athletes
router.get('/revoked-athletes', async (req, res) => {
  try {
    const { rows: athletes } = await db.query("SELECT * FROM athletes WHERE status = 'Revoked'");
    if (athletes.length === 0) { return res.json([]); }
    const results = await Promise.all(athletes.map(async (athlete) => {
      const logResult = await db.query(
        "SELECT reason, evidence_url, actor_id, timestamp FROM vc_logs WHERE action LIKE $1 AND reason IS NOT NULL ORDER BY timestamp DESC LIMIT 1",
        [`Revoked athlete with DID ${athlete.did}`]
      );
      const log = logResult.rows[0] || {};
      return { name: athlete.name, did: athlete.did, reason: log.reason || null, evidence_url: log.evidence_url || null, actor_id: log.actor_id || null, timestamp: log.timestamp || null };
    }));
    res.json(results);
  } catch (err) {
    req.log.error(err, 'Error fetching revoked athletes');
    res.status(500).json({ error: { code: 'DB_ERROR', message: 'Failed to fetch revoked athletes.' } });
  }
});

// GET /athletes
router.get('/athletes', async (req, res) => {
  try {
    const result = await db.query('SELECT name, did, nft_token_id, nft_metadata_uri, status, sport, school_id, ipfs_hash, registered_at FROM athletes ORDER BY registered_at DESC');
    res.json(result.rows);
  } catch (err) {
    req.log.error(err, 'Error fetching athletes');
    res.status(500).json({ error: { code: 'DB_ERROR', message: 'Failed to fetch athletes.' } });
  }
});

// GET /athlete/:did
router.get('/athlete/:did',
  param('did').trim().notEmpty().withMessage('DID is required'),
  validate,
  async (req, res) => {
    try {
      const { did } = req.params;
      const result = await db.query('SELECT * FROM athletes WHERE did = $1', [did]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Athlete not found.' } });
      }
      res.json(result.rows[0]);
    } catch (err) {
      req.log.error(err, 'Error fetching athlete');
      res.status(500).json({ error: { code: 'DB_ERROR', message: 'Failed to fetch athlete.' } });
    }
  }
);

// GET /logs/:did
router.get('/logs/:did',
  param('did').trim().notEmpty().withMessage('DID is required'),
  validate,
  async (req, res) => {
    const { did } = req.params;
    try {
      const result = await db.query(
        'SELECT * FROM vc_logs WHERE action LIKE $1 ORDER BY timestamp DESC',
        [`%${did}%`]
      );
      res.json(result.rows);
    } catch (err) {
      req.log.error(err, 'Error fetching logs');
      res.status(500).json({ error: { code: 'DB_ERROR', message: 'Failed to fetch logs for DID.' } });
    }
  }
);

module.exports = router;
