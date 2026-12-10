const { ethers } = require('ethers');
require('dotenv').config();

const issuerPrivateKey = process.env.ISSUER_PRIVATE_KEY;
let didIssuer = null;

const getDidIssuer = () => {
  if (didIssuer) { return didIssuer; }
  if (!issuerPrivateKey || !issuerPrivateKey.startsWith('0x')) {
    throw new Error('ISSUER_PRIVATE_KEY is not set correctly in the .env file.');
  }
  const { createVerifiableCredentialJwt } = require('did-jwt-vc');
  const issuerWallet = new ethers.Wallet(issuerPrivateKey);
  console.log('Issuer wallet address:', issuerWallet.address);
  didIssuer = {
    did: `did:ethr:${issuerWallet.address}`,
    signer: issuerWallet.signMessage.bind(issuerWallet),
    alg: 'ES256K',
  };
  didIssuer._createVC = createVerifiableCredentialJwt;
  return didIssuer;
};

const generateAthleteIdentity = () => {
  const athleteWallet = ethers.Wallet.createRandom();
  const did = `did:ethr:${athleteWallet.address}`;
  return { did, privateKey: athleteWallet.privateKey };
};

const createAthleteVC = async (payload, subjectDid) => {
  const issuer = getDidIssuer();
  const vcPayload = {
    sub: subjectDid,
    nbf: Math.floor(Date.now() / 1000),
    vc: {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      type: ['VerifiableCredential', 'SportsCredential'],
      credentialSubject: payload,
    },
  };
  const vcJwt = await issuer._createVC(vcPayload, issuer);
  return vcJwt;
};

module.exports = { generateAthleteIdentity, createAthleteVC, getDidIssuer };
