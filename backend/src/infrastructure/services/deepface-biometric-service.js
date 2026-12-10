const FormData = require('form-data');
const fetch = require('node-fetch');
const { BiometricService } = require('../../domain/ports/biometric-service');

class DeepFaceBiometricService extends BiometricService {
  constructor(config) {
    super();
    this.extractUrl = config.extractUrl || 'http://localhost:5001/extract-embedding';
    this.compareUrl = config.compareUrl || 'http://localhost:5001/compare-embedding';
  }

  async extractEmbedding(imageBuffer) {
    const formData = new FormData();
    formData.append('image', imageBuffer, { filename: 'selfie.jpg' });
    const response = await fetch(this.extractUrl, {
      method: 'POST',
      body: formData,
      headers: formData.getHeaders(),
    });
    if (!response.ok) {
      throw new Error(`Face service returned ${response.status}`);
    }
    const data = await response.json();
    if (!data.embedding) {
      throw new Error(data.error || 'No embedding returned');
    }
    return data.embedding;
  }

  async compareEmbeddings(newEmbedding, existing, threshold = 10.0) {
    const response = await fetch(this.compareUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        new_embedding: newEmbedding,
        existing_embeddings: existing.map(e => e.embedding),
        threshold,
      }),
    });
    if (!response.ok) {
      throw new Error(`Face compare service returned ${response.status}`);
    }
    return await response.json();
  }
}

module.exports = { DeepFaceBiometricService };
