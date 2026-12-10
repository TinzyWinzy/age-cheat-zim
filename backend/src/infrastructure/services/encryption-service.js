// Self-contained encryption service using Node.js built-in crypto.
// No external dependencies. AES-256-GCM with authenticated encryption.
// Keys are derived from a master secret (ENCRYPTION_MASTER_KEY env var)
// using HKDF-SHA512 (post-quantum safe). Each ciphertext includes a random nonce and auth tag.
//
// Design: the master key never leaves the server. Derived keys are
// purpose-specific (documents, biometrics, audit) so compromise of one
// key does not compromise others.

const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 256 bits
const NONCE_LENGTH = 12; // 96 bits (GCM standard)
const TAG_LENGTH = 16; // 128 bits

class EncryptionService {
  constructor(masterKey) {
    if (!masterKey || masterKey.length < 32) {
      throw new Error('Encryption master key must be at least 32 characters');
    }
    this.masterKey = Buffer.from(masterKey, 'utf8');
  }

  // Derive a purpose-specific key using HKDF-SHA256
  deriveKey(purpose) {
    // SHA-512 for key derivation (256-bit quantum security vs 128-bit with SHA-256)
    return Buffer.from(
      crypto.hkdfSync('sha512', this.masterKey, Buffer.alloc(0), Buffer.from(purpose, 'utf8'), KEY_LENGTH)
    );
  }

  // Encrypt plaintext (string or Buffer) -> base64-encoded ciphertext
  // Format: nonce(12) + tag(16) + ciphertext
  encrypt(plaintext, purpose = 'default') {
    const key = this.deriveKey(purpose);
    const nonce = crypto.randomBytes(NONCE_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, nonce);
    const data = Buffer.isBuffer(plaintext) ? plaintext : Buffer.from(plaintext, 'utf8');
    const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([nonce, tag, encrypted]).toString('base64');
  }

  // Decrypt base64-encoded ciphertext -> Buffer
  decrypt(ciphertextBase64, purpose = 'default') {
    const key = this.deriveKey(purpose);
    const buf = Buffer.from(ciphertextBase64, 'base64');
    const nonce = buf.subarray(0, NONCE_LENGTH);
    const tag = buf.subarray(NONCE_LENGTH, NONCE_LENGTH + TAG_LENGTH);
    const encrypted = buf.subarray(NONCE_LENGTH + TAG_LENGTH);
    const decipher = crypto.createDecipheriv(ALGORITHM, key, nonce);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
  }

  // Encrypt a JSON object
  encryptJson(obj, purpose = 'default') {
    return this.encrypt(JSON.stringify(obj), purpose);
  }

  // Decrypt to a JSON object
  decryptJson(ciphertextBase64, purpose = 'default') {
    const buf = this.decrypt(ciphertextBase64, purpose);
    return JSON.parse(buf.toString('utf8'));
  }

  // Generate a content hash (SHA-256) for content-addressed storage
  contentHash(data) {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    return crypto.createHash('sha512').update(buf).digest('hex');
  }

  // Generate a secure random token (for API keys, session tokens, etc.)
  randomToken(bytes = 32) {
    return crypto.randomBytes(bytes).toString('hex');
  }

  // HMAC-SHA256 for biometric commitments and integrity checks
  hmac(data, purpose = 'default') {
    const key = this.deriveKey(purpose);
    return crypto.createHmac('sha512', key).update(data).digest('hex');
  }
}

module.exports = { EncryptionService };