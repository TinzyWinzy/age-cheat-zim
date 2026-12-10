const pinataSDK = require('@pinata/sdk');
const { Readable } = require('stream');
require('dotenv').config();

const pinataApiKey = process.env.PINATA_API_KEY;
const pinataApiSecret = process.env.PINATA_API_SECRET;
const pinataConfigured = !!(pinataApiKey && pinataApiSecret);
let pinata = null;

const getPinata = () => {
  if (!pinataConfigured) {
    throw new Error('Pinata credentials are not set. Set PINATA_API_KEY and PINATA_API_SECRET in your .env file.');
  }
  if (!pinata) {
    pinata = new pinataSDK(pinataApiKey, pinataApiSecret);
  }
  return pinata;
};

const uploadToIPFS = async (files) => {
  const p = getPinata();

  const birthCertificateStream = Readable.from(files.birthCertificate[0].buffer);
  const selfieStream = Readable.from(files.selfie[0].buffer);

  const birthCertificateOptions = {
    pinataMetadata: { name: files.birthCertificate[0].originalname },
  };
  const selfieOptions = {
    pinataMetadata: { name: files.selfie[0].originalname },
  };

  const birthCertificateResult = await p.pinFileToIPFS(birthCertificateStream, birthCertificateOptions);
  const selfieResult = await p.pinFileToIPFS(selfieStream, selfieOptions);

  const metadata = {
    name: 'Athlete Verifiable Credential Documents',
    description: 'Contains the source documents for age verification.',
    birthCertificate: `ipfs://${birthCertificateResult.IpfsHash}`,
    selfie: `ipfs://${selfieResult.IpfsHash}`,
  };

  const metadataResult = await p.pinJSONToIPFS(metadata);

  return {
    metadataHash: metadataResult.IpfsHash,
    selfieHash: selfieResult.IpfsHash,
    birthCertificateHash: birthCertificateResult.IpfsHash,
  };
};

const uploadTeamCardMetadataToIPFS = async (metadata) => {
  const p = getPinata();
  const result = await p.pinJSONToIPFS(metadata);
  return result.IpfsHash;
};

module.exports = { uploadToIPFS, uploadTeamCardMetadataToIPFS };
