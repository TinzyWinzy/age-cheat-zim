// S3-backed encrypted document store.
//
// Same contract as SecureDocumentStore (uploadFiles / uploadJson), but the
// ciphertext lives in S3-compatible object storage instead of the local disk.
// This is the production store for Vercel: the serverless filesystem is
// ephemeral, so a local file written during one invocation is gone by the next.
//
// Design:
//   - Documents are encrypted with AES-256-GCM (EncryptionService) before upload
//   - The object key is the content hash of the plaintext (content-addressed)
//   - Erasure deletes the object; the ciphertext never exists unencrypted at rest
//   - Credentials come from the standard AWS_* environment variables

const { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

class S3DocumentStore {
  constructor(encryption, config) {
    this.encryption = encryption;
    this.bucket = config.bucket;
    this.client = new S3Client({
      endpoint: config.endpoint,
      region: config.region || 'us-east-1',
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  // Store a document (Buffer or string). Returns the content hash (object key).
  async store(data, purpose = 'document') {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const contentHash = this.encryption.contentHash(buf);
    const encrypted = this.encryption.encrypt(buf, purpose);
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: contentHash + '.enc',
      Body: encrypted,
      ContentType: 'application/octet-stream',
    }));
    return contentHash;
  }

  // Retrieve a document by its content hash. Returns a Buffer.
  async retrieve(contentHash, purpose = 'document') {
    const res = await this.client.send(new GetObjectCommand({
      Bucket: this.bucket,
      Key: contentHash + '.enc',
    }));
    const encrypted = await res.Body.transformToString();
    return this.encryption.decrypt(encrypted, purpose);
  }

  async exists(contentHash) {
    try {
      await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: contentHash + '.enc' }));
      return true;
    } catch (err) {
      if (err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) return false;
      throw err;
    }
  }

  // Erase a document (right to be forgotten)
  async erase(contentHash) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: contentHash + '.enc' }));
    return true;
  }

  async storeJson(obj, purpose = 'document') {
    return this.store(JSON.stringify(obj), purpose);
  }

  async retrieveJson(contentHash, purpose = 'document') {
    const purposes = [...new Set([purpose, 'metadata', 'document'])];
    let lastErr;
    for (const p of purposes) {
      try {
        const buf = await this.retrieve(contentHash, p);
        return JSON.parse(buf.toString('utf8'));
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr;
  }

  // IPFS-compatible interface (drop-in for the registration use case)
  async uploadFiles(files) {
    const result = {};
    if (files.birthCertificate) {
      result.birthCertificateHash = await this.store(files.birthCertificate, 'document');
    }
    if (files.selfie) {
      result.selfieHash = await this.store(files.selfie, 'biometric');
    }
    const metadata = {
      birthCertificateHash: result.birthCertificateHash || null,
      selfieHash: result.selfieHash || null,
      uploadedAt: new Date().toISOString(),
    };
    result.metadataHash = await this.storeJson(metadata, 'metadata');
    return {
      metadataHash: result.metadataHash,
      selfieHash: result.selfieHash,
      birthCertificateHash: result.birthCertificateHash,
    };
  }

  async uploadJson(obj) {
    return this.storeJson(obj, 'metadata');
  }
}

module.exports = { S3DocumentStore };
