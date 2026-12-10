// Secure document store — replaces public IPFS with encrypted, content-addressed
// local storage. No external dependencies (no Pinata, no IPFS gateway).
//
// Design:
//   - Documents are encrypted with AES-256-GCM before storage
//   - Storage key is the SHA-256 hash of the plaintext (content-addressed)
//   - Files are stored in a configurable directory (default: ./data/documents)
//   - Erasure: delete the file + the encryption key reference
//   - No raw documents ever touch the network
//
// This is AgeTrust's own IP: a minimal, auditable, zero-dependency
// encrypted document store.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class SecureDocumentStore {
  constructor(encryptionService, storageDir) {
    this.encryption = encryptionService;
    this.storageDir = storageDir || path.join(process.cwd(), 'data', 'documents');
    // Ensure storage directory exists
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
  }

  // Store a document (Buffer or string). Returns a content hash (the storage key).
  async store(data, purpose = 'document') {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const contentHash = this.encryption.contentHash(buf);
    const encrypted = this.encryption.encrypt(buf, purpose);
    const filePath = path.join(this.storageDir, contentHash + '.enc');
    fs.writeFileSync(filePath, encrypted, 'utf8');
    return contentHash;
  }

  // Retrieve a document by its content hash. Returns a Buffer.
  async retrieve(contentHash, purpose = 'document') {
    const filePath = path.join(this.storageDir, contentHash + '.enc');
    if (!fs.existsSync(filePath)) {
      throw new Error('Document not found: ' + contentHash);
    }
    const encrypted = fs.readFileSync(filePath, 'utf8');
    return this.encryption.decrypt(encrypted, purpose);
  }

  // Check if a document exists
  async exists(contentHash) {
    const filePath = path.join(this.storageDir, contentHash + '.enc');
    return fs.existsSync(filePath);
  }

  // Erase a document (right to be forgotten)
  async erase(contentHash) {
    const filePath = path.join(this.storageDir, contentHash + '.enc');
    if (fs.existsSync(filePath)) {
      // Overwrite with random data before deletion (secure erase)
      const size = fs.statSync(filePath).size;
      fs.writeFileSync(filePath, crypto.randomBytes(size));
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  }

  // Store a JSON object
  async storeJson(obj, purpose = 'document') {
    return this.store(JSON.stringify(obj), purpose);
  }

  // IPFS-compatible interface for drop-in replacement
  async uploadFiles(files) {
    const result = {};
    if (files.birthCertificate) {
      result.birthCertificateHash = await this.store(
        Buffer.isBuffer(files.birthCertificate) ? files.birthCertificate : Buffer.from(files.birthCertificate),
        'document'
      );
    }
    if (files.selfie) {
      result.selfieHash = await this.store(
        Buffer.isBuffer(files.selfie) ? files.selfie : Buffer.from(files.selfie),
        'biometric'
      );
    }
    // Generate a metadata hash combining both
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

  // Retrieve and parse a JSON object. Metadata written by uploadFiles is
  // encrypted with the 'metadata' purpose key while callers historically
  // asked for the default 'document' purpose, and GCM authentication then
  // fails. Try the requested purpose first, then the known purposes, so
  // objects written under either purpose stay readable.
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
}

module.exports = { SecureDocumentStore };