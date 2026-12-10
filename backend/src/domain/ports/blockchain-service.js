/**
 * Service interface for blockchain smart contract interactions.
 * Implementations: EthersBlockchainService
 */
class BlockchainService {
  /**
   * Mint a soulbound NFT credential for an athlete.
   * @param {string} athleteAddress
   * @param {string} did
   * @param {string} vcIpfsHash
   * @param {string} biometricHash
   * @param {string} tokenUri
   * @returns {Promise<{tokenId: string}>}
   */
  async mintCredential(athleteAddress, did, vcIpfsHash, biometricHash, tokenUri) { throw new Error('Not implemented'); }

  /**
   * Revoke a credential by token ID.
   * @param {string} tokenId
   * @param {string} reason
   * @returns {Promise<void>}
   */
  async revokeCredential(tokenId, reason) { throw new Error('Not implemented'); }
}

module.exports = { BlockchainService };
