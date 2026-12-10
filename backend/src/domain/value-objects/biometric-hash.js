// Biometric embedding value object.
//
// Embeddings are L2-normalised on construction and the duplicate threshold
// operates on normalised vectors. The previous raw-euclidean threshold of
// 10.0 was scale dependent: two unrelated synthetic 128-dimension vectors
// sat at distance 9.118 and were falsely rejected as duplicates, because
// raw distance grows with vector magnitude and dimension rather than with
// identity. On normalised vectors distance lies in [0, 2], unrelated faces
// sit near sqrt(2), and the same face under pose and lighting variation
// typically sits below 0.6, which is the face-api matching convention.
// Stored hashes written before normalisation still load correctly because
// fromJSON normalises on the way in.
const DEFAULT_THRESHOLD = 0.6;

class BiometricHash {
  #embedding;
  #threshold;

  constructor(embedding, threshold = DEFAULT_THRESHOLD) {
    if (!Array.isArray(embedding) || embedding.length === 0) {
      throw new Error('Biometric embedding must be a non-empty array');
    }
    const norm = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
    if (!Number.isFinite(norm) || norm === 0) {
      throw new Error('Biometric embedding must have a non-zero finite norm');
    }
    this.#embedding = embedding.map((v) => v / norm);
    this.#threshold = threshold;
  }

  get embedding() {
    return [...this.#embedding];
  }

  get threshold() {
    return this.#threshold;
  }

  distance(other) {
    if (other.#embedding.length !== this.#embedding.length) {
      throw new Error('Embedding dimension mismatch');
    }
    let sum = 0;
    for (let i = 0; i < this.#embedding.length; i++) {
      const diff = this.#embedding[i] - other.#embedding[i];
      sum += diff * diff;
    }
    return Math.sqrt(sum);
  }

  matches(other) {
    return this.distance(other) < this.#threshold;
  }

  toJSON() {
    return JSON.stringify(this.#embedding);
  }

  static fromJSON(json) {
    const parsed = typeof json === 'string' ? JSON.parse(json) : json;
    return new BiometricHash(parsed);
  }

  static fromArray(arr, threshold) {
    return new BiometricHash(arr, threshold);
  }
}

BiometricHash.DEFAULT_THRESHOLD = DEFAULT_THRESHOLD;

module.exports = { BiometricHash, DEFAULT_THRESHOLD };
