const pinataSDK = require('@pinata/sdk');
const { Readable } = require('stream');
const { IpfsService } = require('../../domain/ports/ipfs-service');

class PinataIpfsService extends IpfsService {
  constructor(config) {
    super();
    this.config = config;
    this.pinata = new pinataSDK(config.apiKey, config.apiSecret);
  }

  async uploadFiles(files) {
    const birthCertificateStream = Readable.from(files.birthCertificate);
    const selfieStream = Readable.from(files.selfie);

    const [birthCertificateResult, selfieResult] = await Promise.all([
      this.pinata.pinFileToIPFS(birthCertificateStream, {
        pinataMetadata: { name: 'birth_certificate' },
      }),
      this.pinata.pinFileToIPFS(selfieStream, {
        pinataMetadata: { name: 'selfie' },
      }),
    ]);

    const metadata = {
      name: 'Athlete Verifiable Credential Documents',
      description: 'Contains the source documents for age verification.',
      birthCertificate: `ipfs://${birthCertificateResult.IpfsHash}`,
      selfie: `ipfs://${selfieResult.IpfsHash}`,
    };

    const metadataResult = await this.pinata.pinJSONToIPFS(metadata);

    return {
      metadataHash: metadataResult.IpfsHash,
      selfieHash: selfieResult.IpfsHash,
      birthCertificateHash: birthCertificateResult.IpfsHash,
    };
  }

  async uploadJson(metadata) {
    const result = await this.pinata.pinJSONToIPFS(metadata);
    return result.IpfsHash;
  }
}

module.exports = { PinataIpfsService };
