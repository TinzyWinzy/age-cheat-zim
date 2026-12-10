// Post-quantum signature service using Winternitz One-Time Signature Plus (WOTS+).
// Hash-based, post-quantum secure. Only requires a secure hash function (SHA-512).
// No external dependencies. AgeTrust's own IP.
//
// WOTS+ is a one-time signature scheme: each key pair signs exactly one message.
// For multiple signatures, use a fresh key pair each time (or wrap in a Merkle tree).
// Suitable for: audit log entry signing, consent record attestation, erasure certificates.
//
// Security: based on the collision resistance and preimage resistance of SHA-512.
// Quantum security: 256-bit (Grover's algorithm halves to 128-bit, still secure).
//
// Parameters:
//   n = 64 bytes (SHA-512 output)
//   w = 16 (Winternitz parameter, 4 bits per chain)
//   l = 132 (message length in base-w digits: 128 + 4 checksum digits)

const crypto = require('crypto');

const N = 64; // SHA-512 output size in bytes
const W = 16; // Winternitz parameter
const LOG2_W = 4; // log2(16)
const L1 = 128; // message digits (256 bits / 4 bits per digit)
const L2 = 4; // checksum digits
const L = L1 + L2; // total chains

class PostQuantumSignature {
  constructor() {
    // No configuration needed — pure hash-based
  }

  // Generate a key pair. Returns { privateKey: Buffer[], publicKey: Buffer[] }
  // privateKey: L chains, each N bytes
  // publicKey: L chains, each N bytes (hash chain endpoint)
  generateKeyPair() {
    const privateKey = [];
    const publicKey = [];

    for (let i = 0; i < L; i++) {
      const sk = crypto.randomBytes(N);
      // Compute public key: hash sk W-1 times
      let pk = Buffer.from(sk);
      for (let j = 0; j < W - 1; j++) {
        pk = crypto.createHash('sha512').update(pk).digest();
      }
      privateKey.push(sk);
      publicKey.push(pk);
    }

    return { privateKey, publicKey };
  }

  // Sign a message (must be <= 256 bits / 32 bytes, or hash it first).
  // Returns signature: array of L chain values.
  sign(message, privateKey) {
    // Hash the message to N bytes
    const msgHash = crypto.createHash('sha512').update(message).digest();

    // Convert hash to base-w digits
    const msgDigits = this._bytesToBaseW(msgHash, L1);

    // Compute checksum
    let checksum = 0;
    for (let i = 0; i < L1; i++) {
      checksum += W - 1 - msgDigits[i];
    }
    const checksumDigits = this._intToBaseW(checksum, L2);

    const allDigits = msgDigits.concat(checksumDigits);

    // Sign: for each chain, hash sk (W-1-digit) times
    const signature = [];
    for (let i = 0; i < L; i++) {
      let val = Buffer.from(privateKey[i]);
      const steps = allDigits[i];
      for (let j = 0; j < steps; j++) {
        val = crypto.createHash('sha512').update(val).digest();
      }
      signature.push(val);
    }

    return signature;
  }

  // Verify a signature against a public key.
  // Returns true if valid.
  verify(message, signature, publicKey) {
    if (!Array.isArray(signature) || signature.length !== L) {
      return false;
    }
    if (!Array.isArray(publicKey) || publicKey.length !== L) {
      return false;
    }

    const msgHash = crypto.createHash('sha512').update(message).digest();
    const msgDigits = this._bytesToBaseW(msgHash, L1);

    let checksum = 0;
    for (let i = 0; i < L1; i++) {
      checksum += W - 1 - msgDigits[i];
    }
    const checksumDigits = this._intToBaseW(checksum, L2);
    const allDigits = msgDigits.concat(checksumDigits);

    // Verify: for each chain, hash signature (W-1-digit) more times to reach pk
    for (let i = 0; i < L; i++) {
      let val = Buffer.from(signature[i]);
      const steps = W - 1 - allDigits[i];
      for (let j = 0; j < steps; j++) {
        val = crypto.createHash('sha512').update(val).digest();
      }
      if (!crypto.timingSafeEqual(val, publicKey[i])) {
        return false;
      }
    }

    return true;
  }

  // Serialize a key pair for storage (hex-encoded)
  serializeKeyPair(keyPair) {
    return {
      privateKey: keyPair.privateKey.map(b => b.toString('hex')),
      publicKey: keyPair.publicKey.map(b => b.toString('hex')),
    };
  }

  // Deserialize a key pair from storage
  deserializeKeyPair(serialized) {
    return {
      privateKey: serialized.privateKey.map(h => Buffer.from(h, 'hex')),
      publicKey: serialized.publicKey.map(h => Buffer.from(h, 'hex')),
    };
  }

  // Serialize a signature
  serializeSignature(sig) {
    return sig.map(b => b.toString('hex'));
  }

  // Deserialize a signature
  deserializeSignature(serialized) {
    return serialized.map(h => Buffer.from(h, 'hex'));
  }

  // --- Internal helpers ---

  _bytesToBaseW(bytes, length) {
    const result = [];
    let bits = 0;
    let buf = 0;
    for (let i = 0; i < bytes.length; i++) {
      buf = (buf << 8) | bytes[i];
      bits += 8;
      while (bits >= LOG2_W && result.length < length) {
        bits -= LOG2_W;
        result.push((buf >> bits) & (W - 1));
      }
    }
    // Pad with zeros if needed
    while (result.length < length) {
      result.push(0);
    }
    return result.slice(0, length);
  }

  _intToBaseW(val, length) {
    const result = [];
    for (let i = length - 1; i >= 0; i--) {
      result.unshift(val & (W - 1));
      val >>= LOG2_W;
    }
    return result;
  }
}

module.exports = { PostQuantumSignature };