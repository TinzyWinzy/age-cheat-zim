const { ethers } = require('ethers');
const { CredentialService } = require('../../domain/ports/credential-service');

class DidJwtCredentialService extends CredentialService {
  constructor(config) {
    super();
    this.issuerPrivateKey = (config.issuerPrivateKey || config.privateKey || '').trim();
    if (!this.issuerPrivateKey) {
      throw new Error('Issuer private key is not configured (ISSUER_PRIVATE_KEY)');
    }
    this.issuerWallet = new ethers.Wallet(this.issuerPrivateKey);
    this.didIssuer = null;
  }

  getDidIssuer() {
    if (this.didIssuer) {return this.didIssuer;}
    const { createVerifiableCredentialJwt } = require('did-jwt-vc');
    this.didIssuer = {
      did: `did:ethr:${this.issuerWallet.address}`,
      signer: this.issuerWallet.signMessage.bind(this.issuerWallet),
      alg: 'ES256K',
    };
    this.didIssuer._createVC = createVerifiableCredentialJwt;
    return this.didIssuer;
  }

  generateIdentity() {
    const athleteWallet = ethers.Wallet.createRandom();
    return {
      did: `did:ethr:${athleteWallet.address}`,
      privateKey: athleteWallet.privateKey,
    };
  }

  async createVC(payload, subjectDid) {
    const issuer = this.getDidIssuer();
    const vcPayload = {
      sub: subjectDid,
      nbf: Math.floor(Date.now() / 1000),
      vc: {
        '@context': ['https://www.w3.org/2018/credentials/v1'],
        type: ['VerifiableCredential', 'SportsCredential'],
        credentialSubject: payload,
      },
    };
    return await issuer._createVC(vcPayload, issuer);
  }
}

module.exports = { DidJwtCredentialService };
