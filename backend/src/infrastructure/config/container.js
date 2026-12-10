const env = require('./environment');
const db = require('../../../db');

// Repositories
const { PostgresAthleteRepository } = require('../repositories/postgres-athlete-repository');
const { PostgresSchoolRepository } = require('../repositories/postgres-school-repository');
const { ChainedLogRepository } = require('../repositories/chained-log-repository');

// Services
let pinataIpfsService = null;
let deepFaceBiometricService = null;
let ethersBlockchainService = null;
let didJwtCredentialService = null;
let encryptionService = null;
let documentStore = null;
let biometricCommitmentService = null;
let postQuantumSignature = null;

// Privacy services (built-in crypto, no external dependencies)
if (env.encryption && env.encryption.masterKey) {
  const { EncryptionService } = require('../services/encryption-service');
  encryptionService = new EncryptionService(env.encryption.masterKey);

  // Prefer S3-compatible object storage (durable on serverless); fall back to
  // the encrypted local store for development.
  if (env.s3 && env.s3.bucket && env.s3.accessKeyId && env.s3.secretAccessKey) {
    const { S3DocumentStore } = require('../services/s3-document-store');
    documentStore = new S3DocumentStore(encryptionService, env.s3);
  } else {
    const { SecureDocumentStore } = require('../services/secure-document-store');
    documentStore = new SecureDocumentStore(encryptionService, env.encryption.storageDir);
  }

  const { BiometricCommitmentService } = require('../services/biometric-commitment-service');
  biometricCommitmentService = new BiometricCommitmentService(encryptionService);

  const { PostQuantumSignature } = require('../services/post-quantum-signature');
  postQuantumSignature = new PostQuantumSignature();
}

if (env.pinata.apiKey && env.pinata.apiSecret) {
  const { PinataIpfsService } = require('../services/pinata-ipfs-service');
  pinataIpfsService = new PinataIpfsService(env.pinata);
}

if (env.faceService.extractUrl) {
  const { DeepFaceBiometricService } = require('../services/deepface-biometric-service');
  deepFaceBiometricService = new DeepFaceBiometricService(env.faceService);
}

if (env.blockchain.contractAddress && env.blockchain.rpcUrl && env.blockchain.signerPrivateKey) {
  const { EthersBlockchainService } = require('../services/ethers-blockchain-service');
  ethersBlockchainService = new EthersBlockchainService(env.blockchain);
}

if (env.issuer.privateKey) {
  const { DidJwtCredentialService } = require('../services/did-jwt-credential-service');
  didJwtCredentialService = new DidJwtCredentialService(env.issuer);
}

// Repositories
const athleteRepo = new PostgresAthleteRepository(db);
const schoolRepo = new PostgresSchoolRepository(db);
const logRepo = encryptionService
  ? new ChainedLogRepository(db, encryptionService)
  : new (require('../repositories/postgres-log-repository').PostgresLogRepository)(db);

// Use Cases
const { RegisterAthleteUseCase } = require('../../application/use-cases/register-athlete');
const { VerifyAthleteUseCase } = require('../../application/use-cases/verify-athlete');
const { FlagAthleteUseCase } = require('../../application/use-cases/flag-athlete');
const { ListAthletesUseCase } = require('../../application/use-cases/list-athletes');
const { GetAthleteByDidUseCase } = require('../../application/use-cases/get-athlete-by-did');
const { ListSchoolsUseCase } = require('../../application/use-cases/list-schools');
const { GetDashboardStatsUseCase } = require('../../application/use-cases/get-dashboard-stats');
const { GetRevokedAthletesUseCase } = require('../../application/use-cases/get-revoked-athletes');
const { GetActivityLogUseCase } = require('../../application/use-cases/get-activity-log');
const { GetLogsByDidUseCase } = require('../../application/use-cases/get-logs-by-did');
const { EraseAthleteUseCase } = require('../../application/use-cases/erase-athlete');

const registerAthleteUseCase = new RegisterAthleteUseCase({
  athleteRepo, schoolRepo,
  ipfsService: documentStore || pinataIpfsService,
  biometricService: deepFaceBiometricService,
  biometricCommitmentService: biometricCommitmentService,
  credentialService: didJwtCredentialService,
  blockchainService: ethersBlockchainService,
  logRepo,
  encryptionService: encryptionService,
  postQuantumSignature: postQuantumSignature,
});

const verifyAthleteUseCase = new VerifyAthleteUseCase({ athleteRepo, logRepo });
const flagAthleteUseCase = new FlagAthleteUseCase({ athleteRepo, logRepo, blockchainService: ethersBlockchainService });
const listAthletesUseCase = new ListAthletesUseCase({ athleteRepo });
const getAthleteByDidUseCase = new GetAthleteByDidUseCase({ athleteRepo });
const listSchoolsUseCase = new ListSchoolsUseCase({ schoolRepo });
const getDashboardStatsUseCase = new GetDashboardStatsUseCase({ athleteRepo, schoolRepo, logRepo });
const getRevokedAthletesUseCase = new GetRevokedAthletesUseCase({ athleteRepo, logRepo });
const getActivityLogUseCase = new GetActivityLogUseCase({ logRepo });
const getLogsByDidUseCase = new GetLogsByDidUseCase({ logRepo });
const eraseAthleteUseCase = new EraseAthleteUseCase({ athleteRepo, logRepo, encryptionService, documentStore });

// Controllers
const { AthleteController } = require('../../interface/controllers/athlete-controller');
const { VerificationController } = require('../../interface/controllers/verification-controller');
const { AdminController } = require('../../interface/controllers/admin-controller');
const { SchoolController } = require('../../interface/controllers/school-controller');
const { LogController } = require('../../interface/controllers/log-controller');

const athleteController = new AthleteController({ registerAthleteUseCase, listAthletesUseCase, getAthleteByDidUseCase });
const verificationController = new VerificationController({ verifyAthleteUseCase });
const adminController = new AdminController({ flagAthleteUseCase, getRevokedAthletesUseCase, getDashboardStatsUseCase, getActivityLogUseCase });
const schoolController = new SchoolController({ listSchoolsUseCase });
const logController = new LogController({ getLogsByDidUseCase });

const container = {
  athleteController,
  verificationController,
  adminController,
  schoolController,
  logController,
  env,
  db,
  athleteRepo,
  schoolRepo,
  logRepo,
  eraseAthleteUseCase,
  postQuantumSignature,
  documentStore,
  encryptionService,
};

module.exports = container;
