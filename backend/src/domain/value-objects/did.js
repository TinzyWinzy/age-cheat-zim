const { ethers } = require('ethers');
const { InvalidDIDError } = require('../errors');

class DID {
  #value;

  constructor(value) {
    if (!value || typeof value !== 'string') {
      throw new InvalidDIDError(value);
    }
    const parts = value.split(':');
    if (parts.length < 3 || parts[0] !== 'did') {
      throw new InvalidDIDError(value);
    }
    this.#value = value;
  }

  static fromEthAddress(address) {
    if (!ethers.isAddress(address)) {
      throw new InvalidDIDError(address);
    }
    return new DID(`did:ethr:${address}`);
  }

  get value() {
    return this.#value;
  }

  get ethAddress() {
    const parts = this.#value.split(':');
    return parts[parts.length - 1];
  }

  get method() {
    const parts = this.#value.split(':');
    return parts[1];
  }

  equals(other) {
    return this.#value === other.value;
  }

  toString() {
    return this.#value;
  }
}

module.exports = { DID };
