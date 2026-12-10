const { expect } = require('chai');
const {
  DomainError,
  AthleteNotFoundError,
  DuplicateBiometricError,
  InvalidDIDError,
  CredentialRevokedError,
  ServiceUnavailableError,
  ValidationError,
} = require('../../src/domain/errors');

describe('Domain Errors', () => {
  it('DomainError is base class', () => {
    const err = new DomainError('test', 'CODE', 400);
    expect(err).to.be.instanceOf(Error);
    expect(err.code).to.equal('CODE');
    expect(err.status).to.equal(400);
    expect(err.message).to.equal('test');
  });

  it('AthleteNotFoundError', () => {
    const err = new AthleteNotFoundError('did:ethr:0xABC');
    expect(err.code).to.equal('NOT_FOUND');
    expect(err.status).to.equal(404);
    expect(err.message).to.include('did:ethr:0xABC');
  });

  it('DuplicateBiometricError', () => {
    const err = new DuplicateBiometricError(1, 'John', 3.5);
    expect(err.code).to.equal('DUPLICATE_BIOMETRIC');
    expect(err.status).to.equal(409);
    expect(err.matchedAthlete).to.deep.equal({ id: 1, name: 'John' });
    expect(err.matchScore).to.equal(3.5);
  });

  it('InvalidDIDError', () => {
    const err = new InvalidDIDError('bad-did');
    expect(err.code).to.equal('INVALID_DID');
    expect(err.status).to.equal(400);
  });

  it('CredentialRevokedError', () => {
    const err = new CredentialRevokedError('did:ethr:0xABC', 'Age fraud');
    expect(err.code).to.equal('CREDENTIAL_REVOKED');
    expect(err.status).to.equal(403);
    expect(err.revocationReason).to.equal('Age fraud');
  });

  it('ServiceUnavailableError', () => {
    const err = new ServiceUnavailableError('IPFS', 'timeout');
    expect(err.code).to.equal('IPFS_ERROR');
    expect(err.status).to.equal(502);
    expect(err.message).to.include('IPFS');
    expect(err.message).to.include('timeout');
  });

  it('ValidationError', () => {
    const err = new ValidationError([{ field: 'name', msg: 'Required' }]);
    expect(err.code).to.equal('VALIDATION_ERROR');
    expect(err.status).to.equal(400);
    expect(err.details).to.have.lengthOf(1);
  });
});
