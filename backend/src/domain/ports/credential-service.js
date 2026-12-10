/**
 * Service interface for Decentralized Identity and Verifiable Credentials.
 * Implementations: DidJwtCredentialService
 */
class CredentialService {
  /**
   * Generate a new DID and key pair for an athlete.
   * @returns {{did: string, privateKey: string}}
   */
  async generateIdentity() { throw new Error('Not implemented'); }

  /**
   * Create and sign a Verifiable Credential JWT.
   * @param {object} payload - Claims about the athlete
   * @param {string} subjectDid - The athlete's DID
   * @returns {Promise<string>} Signed JWT
   */
  async createVC(payload, subjectDid) { throw new Error('Not implemented'); }
}

module.exports = { CredentialService };
