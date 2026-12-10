class DomainError extends Error {
  constructor(message, code = 'DOMAIN_ERROR', status = 500) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.status = status;
    Error.captureStackTrace(this, this.constructor);
  }
}

class AthleteNotFoundError extends DomainError {
  constructor(did) {
    super(`No athlete found with DID: ${did}`, 'NOT_FOUND', 404);
  }
}

class DuplicateBiometricError extends DomainError {
  constructor(matchedAthleteId, matchedAthleteName, score) {
    super('This face is already registered.', 'DUPLICATE_BIOMETRIC', 409);
    this.matchedAthlete = { id: matchedAthleteId, name: matchedAthleteName };
    this.matchScore = score;
  }
}

class InvalidDIDError extends DomainError {
  constructor(did) {
    super(`Invalid DID format: ${did}`, 'INVALID_DID', 400);
  }
}

class CredentialRevokedError extends DomainError {
  constructor(did, reason) {
    super(`Credential for ${did} has been revoked.`, 'CREDENTIAL_REVOKED', 403);
    this.revocationReason = reason;
  }
}

class ServiceUnavailableError extends DomainError {
  constructor(service, message) {
    super(`${service} unavailable: ${message}`, `${service.toUpperCase()}_ERROR`, 502);
  }
}

class ValidationError extends DomainError {
  constructor(errors) {
    super('Validation failed', 'VALIDATION_ERROR', 400);
    this.details = errors;
  }
}

module.exports = {
  DomainError,
  AthleteNotFoundError,
  DuplicateBiometricError,
  InvalidDIDError,
  CredentialRevokedError,
  ServiceUnavailableError,
  ValidationError,
};
