/**
 * Service interface for decentralized storage (IPFS via Pinata).
 * Implementations: PinataIpfsService
 */
class IpfsService {
  /**
   * Upload files (birth certificate + selfie) to IPFS.
   * @param {{birthCertificate: Buffer, selfie: Buffer}} files
   * @returns {Promise<{metadataHash: string, selfieHash: string, birthCertificateHash: string}>}
   */
  async uploadFiles(files) { throw new Error('Not implemented'); }

  /**
   * Upload arbitrary JSON metadata to IPFS.
   * @param {object} metadata
   * @returns {Promise<string>} IPFS hash
   */
  async uploadJson(metadata) { throw new Error('Not implemented'); }
}

module.exports = { IpfsService };
