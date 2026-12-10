/**
 * @typedef {import('../value-objects/biometric-hash').BiometricHash} BiometricHash
 */

/**
 * Service interface for biometric face recognition.
 * Implementations: DeepFaceBiometricService
 */
class BiometricService {
  /**
   * Extract face embedding from an image buffer.
   * @param {Buffer} imageBuffer
   * @returns {Promise<number[]>} 512-dimension embedding vector
   */
  async extractEmbedding(imageBuffer) { throw new Error('Not implemented'); }

  /**
   * Compare a new embedding against a list of existing embeddings.
   * @param {number[]} newEmbedding
   * @param {Array<{id: number, name: string, embedding: number[]}>} existing
   * @param {number} threshold
   * @returns {Promise<{match: boolean, bestScore: number, bestIdx: number}>}
   */
  async compareEmbeddings(newEmbedding, existing, threshold) { throw new Error('Not implemented'); }
}

module.exports = { BiometricService };
