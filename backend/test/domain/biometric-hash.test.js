const { expect } = require('chai');
const { BiometricHash, DEFAULT_THRESHOLD } = require('../../src/domain/value-objects/biometric-hash');

describe('BiometricHash Value Object', () => {
  it('should create from array and L2-normalise the embedding', () => {
    const hash = BiometricHash.fromArray([3, 4]);
    expect(hash.embedding).to.deep.equal([0.6, 0.8]);
  });

  it('should be scale invariant so magnitude cannot force a false duplicate', () => {
    const a = BiometricHash.fromArray([1, 2, 3]);
    const b = BiometricHash.fromArray([10, 20, 30]);
    expect(a.distance(b)).to.be.closeTo(0, 1e-9);
    expect(a.matches(b)).to.be.true;
  });

  it('should compute distance (same vectors = 0)', () => {
    const a = BiometricHash.fromArray([1, 2, 3]);
    const b = BiometricHash.fromArray([1, 2, 3]);
    expect(a.distance(b)).to.equal(0);
  });

  it('should compute distance on normalised vectors (opposite vectors = 2)', () => {
    const a = BiometricHash.fromArray([1, 0]);
    const b = BiometricHash.fromArray([-2, 0]);
    expect(a.distance(b)).to.equal(2);
  });

  it('should detect match below the default threshold', () => {
    const a = BiometricHash.fromArray([1, 0]);
    const b = BiometricHash.fromArray([0.9, 0.1]);
    expect(a.threshold).to.equal(DEFAULT_THRESHOLD);
    expect(a.matches(b)).to.be.true;
  });

  it('should detect no match for orthogonal vectors above the default threshold', () => {
    const a = BiometricHash.fromArray([1, 0]);
    const b = BiometricHash.fromArray([0, 1]);
    expect(a.matches(b)).to.be.false;
  });

  it('should respect an explicit threshold', () => {
    const a = BiometricHash.fromArray([1, 0], 1.5);
    const b = BiometricHash.fromArray([0, 1], 1.5);
    expect(a.matches(b)).to.be.true;
  });

  it('should serialize the normalised embedding to JSON', () => {
    const hash = BiometricHash.fromArray([0, 5]);
    const parsed = JSON.parse(hash.toJSON());
    expect(parsed).to.deep.equal([0, 1]);
  });

  it('should deserialize legacy raw JSON and normalise on load', () => {
    const hash = BiometricHash.fromJSON('[3, 4]');
    expect(hash.embedding).to.deep.equal([0.6, 0.8]);
  });

  it('should throw on empty array', () => {
    expect(() => BiometricHash.fromArray([])).to.throw('non-empty array');
  });

  it('should throw on a zero vector', () => {
    expect(() => BiometricHash.fromArray([0, 0])).to.throw('non-zero finite norm');
  });

  it('should throw on dimension mismatch during distance', () => {
    const a = BiometricHash.fromArray([1, 2, 3]);
    const b = BiometricHash.fromArray([1, 2]);
    expect(() => a.distance(b)).to.throw('dimension mismatch');
  });
});
