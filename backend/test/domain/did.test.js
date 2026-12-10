const { expect } = require('chai');
const { DID } = require('../../src/domain/value-objects/did');

describe('DID Value Object', () => {
  it('should create a valid DID', () => {
    const did = new DID('did:ethr:0x1234567890abcdef');
    expect(did.value).to.equal('did:ethr:0x1234567890abcdef');
  });

  it('should extract eth address', () => {
    const did = new DID('did:ethr:0xABC');
    expect(did.ethAddress).to.equal('0xABC');
  });

  it('should return method', () => {
    const did = new DID('did:ethr:0xABC');
    expect(did.method).to.equal('ethr');
  });

  it('should throw on invalid DID format', () => {
    expect(() => new DID('not-a-did')).to.throw('Invalid DID format');
  });

  it('should throw on empty string', () => {
    expect(() => new DID('')).to.throw('Invalid DID format');
  });

  it('should throw on null', () => {
    expect(() => new DID(null)).to.throw('Invalid DID format');
  });

  it('should create from ethereum address', () => {
    const did = DID.fromEthAddress('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');
    expect(did.value).to.include('did:ethr:0x');
  });

  it('should throw from invalid address', () => {
    expect(() => DID.fromEthAddress('not-an-address')).to.throw('Invalid DID format');
  });

  it('should compare equality', () => {
    const a = new DID('did:ethr:0xABC');
    const b = new DID('did:ethr:0xABC');
    const c = new DID('did:ethr:0xDEF');
    expect(a.equals(b)).to.be.true;
    expect(a.equals(c)).to.be.false;
  });
});
