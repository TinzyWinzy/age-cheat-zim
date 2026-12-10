//! Cryptographic primitives for AgeTrust.
//!
//! Ed25519 signing/verification for decisions and audit chain.
//! All keys are ephemeral per-session; long-term keys are managed
//! by the HSM/KMS layer (out of scope for this crate).

use ed25519_dalek::{SigningKey, VerifyingKey, Signature, Signer, Verifier};
use rand::rngs::OsRng;
use serde::{Deserialize, Serialize};
use sha2::Digest;
use std::fmt;
use thiserror::Error;

/// Errors for cryptographic operations.
#[derive(Debug, Error)]
pub enum CryptoError {
    #[error("Invalid key length: expected 32 bytes, got {0}")]
    InvalidKeyLength(usize),
    #[error("Invalid signature length: expected 64 bytes, got {0}")]
    InvalidSignatureLength(usize),
    #[error("Signing failed: {0}")]
    Signing(String),
    #[error("Verification failed: {0}")]
    Verification(String),
    #[error("Hex decode error: {0}")]
    HexDecode(#[from] hex::FromHexError),
}

/// An Ed25519 signing key (private key).
#[derive(Clone)]
pub struct SigningKeyPair {
    inner: SigningKey,
}

impl SigningKeyPair {
    /// Generate a new random signing key pair.
    pub fn generate() -> Self {
        let mut csprng = OsRng;
        let inner = SigningKey::generate(&mut csprng);
        Self { inner }
    }

    /// Create a signing key from 32 raw bytes.
    pub fn from_bytes(bytes: &[u8]) -> Result<Self, CryptoError> {
        if bytes.len() != 32 {
            return Err(CryptoError::InvalidKeyLength(bytes.len()));
        }
        let mut array = [0u8; 32];
        array.copy_from_slice(bytes);
        let inner = SigningKey::from_bytes(&array);
        Ok(Self { inner })
    }

    /// Create a signing key from hex string.
    pub fn from_hex(hex_str: &str) -> Result<Self, CryptoError> {
        let bytes = hex::decode(hex_str)?;
        Self::from_bytes(&bytes)
    }

    /// Get the verifying key (public key).
    pub fn verifying_key(&self) -> VerifyingKey {
        self.inner.verifying_key()
    }

    /// Get the raw 32-byte private key.
    pub fn to_bytes(&self) -> [u8; 32] {
        self.inner.to_bytes()
    }

    /// Get the private key as hex.
    pub fn to_hex(&self) -> String {
        hex::encode(self.to_bytes())
    }

    /// Sign a message.
    pub fn sign(&self, message: &[u8]) -> Result<Signature, CryptoError> {
        Ok(self.inner.sign(message))
    }

    /// Sign a message and return hex-encoded signature.
    pub fn sign_hex(&self, message: &[u8]) -> Result<String, CryptoError> {
        let sig = self.sign(message)?;
        Ok(hex::encode(sig.to_bytes()))
    }
}

impl fmt::Debug for SigningKeyPair {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("SigningKeyPair")
            .field("public_key_hex", &hex::encode(self.verifying_key().to_bytes()))
            .finish()
    }
}

/// An Ed25519 verifying key (public key).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VerifyingKeyWrapper {
    #[serde(with = "hex_serde_32")]
    inner: [u8; 32],
}

mod hex_serde_32 {
    use serde::{Deserialize, Deserializer, Serialize, Serializer};
    pub fn serialize<S>(bytes: &[u8; 32], s: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        s.serialize_str(&hex::encode(bytes))
    }
    pub fn deserialize<'de, D>(d: D) -> Result<[u8; 32], D::Error>
    where
        D: Deserializer<'de>,
    {
        let s = String::deserialize(d)?;
        let bytes = hex::decode(s).map_err(serde::de::Error::custom)?;
        let mut arr = [0u8; 32];
        arr.copy_from_slice(&bytes);
        Ok(arr)
    }
}

mod hex_serde_64 {
    use serde::{Deserialize, Deserializer, Serialize, Serializer};
    pub fn serialize<S>(bytes: &[u8; 64], s: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        s.serialize_str(&hex::encode(bytes))
    }
    pub fn deserialize<'de, D>(d: D) -> Result<[u8; 64], D::Error>
    where
        D: Deserializer<'de>,
    {
        let s = String::deserialize(d)?;
        let bytes = hex::decode(s).map_err(serde::de::Error::custom)?;
        let mut arr = [0u8; 64];
        arr.copy_from_slice(&bytes);
        Ok(arr)
    }
}

impl VerifyingKeyWrapper {
    /// Create from raw bytes.
    pub fn from_bytes(bytes: &[u8]) -> Result<Self, CryptoError> {
        if bytes.len() != 32 {
            return Err(CryptoError::InvalidKeyLength(bytes.len()));
        }
        let mut array = [0u8; 32];
        array.copy_from_slice(bytes);
        Ok(Self { inner: array })
    }

    /// Create from hex string.
    pub fn from_hex(hex_str: &str) -> Result<Self, CryptoError> {
        let bytes = hex::decode(hex_str)?;
        Self::from_bytes(&bytes)
    }

    /// Get the inner verifying key.
    pub fn as_dalek(&self) -> VerifyingKey {
        VerifyingKey::from_bytes(&self.inner).expect("valid key")
    }

    /// Get as hex string.
    pub fn to_hex(&self) -> String {
        hex::encode(self.inner)
    }

    /// Verify a signature.
    pub fn verify(&self, message: &[u8], signature: &Signature) -> Result<(), CryptoError> {
        self.as_dalek()
            .verify(message, signature)
            .map_err(|e| CryptoError::Verification(e.to_string()))
    }

    /// Verify a hex-encoded signature.
    pub fn verify_hex(&self, message: &[u8], sig_hex: &str) -> Result<(), CryptoError> {
        let sig_bytes = hex::decode(sig_hex)?;
        if sig_bytes.len() != 64 {
            return Err(CryptoError::InvalidSignatureLength(sig_bytes.len()));
        }
        let mut sig_array = [0u8; 64];
        sig_array.copy_from_slice(&sig_bytes);
        let signature = Signature::from_bytes(&sig_array);
        self.verify(message, &signature)
    }
}

impl From<VerifyingKey> for VerifyingKeyWrapper {
    fn from(key: VerifyingKey) -> Self {
        Self { inner: key.to_bytes() }
    }
}

/// A signed decision with Ed25519 signature.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SignedDecision {
    /// The decision payload (verdict, path, evidence_hash, policy/tree hashes)
    pub payload: DecisionPayload,
    /// Ed25519 signature over the canonicalized payload
    #[serde(with = "hex_serde_64")]
    pub signature: [u8; 64],
    /// The verifying key that can verify this signature
    pub verifying_key: VerifyingKeyWrapper,
}

/// The payload that gets signed.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DecisionPayload {
    pub verdict: String,
    pub reason: String,
    pub path: Vec<String>,
    pub evidence_hash: String,
    pub policy_sha256: String,
    pub tree_sha256: String,
    pub timestamp_ns: u64,
}

impl DecisionPayload {
    /// Canonical serialization for signing (deterministic).
    pub fn canonical_bytes(&self) -> Vec<u8> {
        serde_json::to_vec(self).expect("payload serializes")
    }
}

impl SignedDecision {
    /// Create a new signed decision.
    pub fn sign(payload: DecisionPayload, signing_key: &SigningKeyPair) -> Result<Self, CryptoError> {
        let message = payload.canonical_bytes();
        let signature = signing_key.sign(&message)?;
        Ok(Self {
            payload,
            signature: signature.to_bytes(),
            verifying_key: signing_key.verifying_key().into(),
        })
    }

    /// Verify the signature.
    pub fn verify(&self) -> Result<(), CryptoError> {
        let message = self.payload.canonical_bytes();
        self.verifying_key.verify(&message, &Signature::from_bytes(&self.signature))
    }

    /// Get the evidence hash.
    pub fn evidence_hash(&self) -> &str {
        &self.payload.evidence_hash
    }
}

/// Compute SHA-256 hash of data.
pub fn sha256(data: &[u8]) -> [u8; 32] {
    let mut hasher = sha2::Sha256::new();
    hasher.update(data);
    let hash = hasher.finalize();
    let mut out = [0u8; 32];
    out.copy_from_slice(&hash);
    out
}

/// Compute SHA-256 hash and return as hex.
pub fn sha256_hex(data: &[u8]) -> String {
    hex::encode(sha256(data))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_signing_key_generation() {
        let kp = SigningKeyPair::generate();
        let pk = kp.verifying_key();
        assert_eq!(pk.to_bytes().len(), 32);
    }

    #[test]
    fn test_sign_and_verify() {
        let kp = SigningKeyPair::generate();
        let message = b"test message";
        let sig = kp.sign(message).unwrap();
        kp.verifying_key().verify(message, &sig).unwrap();
    }

    #[test]
    fn test_sign_hex_verify_hex() {
        let kp = SigningKeyPair::generate();
        let message = b"test message";
        let sig_hex = kp.sign_hex(message).unwrap();
        kp.verifying_key().verify_hex(message, &sig_hex).unwrap();
    }

    #[test]
    fn test_verifying_key_serialization() {
        let kp = SigningKeyPair::generate();
        let vk = kp.verifying_key();
        let wrapper: VerifyingKeyWrapper = vk.into();
        let json = serde_json::to_string(&wrapper).unwrap();
        let parsed: VerifyingKeyWrapper = serde_json::from_str(&json).unwrap();
        assert_eq!(wrapper, parsed);
    }

    #[test]
    fn test_signed_decision() {
        let kp = SigningKeyPair::generate();
        let payload = DecisionPayload {
            verdict: "Eligible".to_string(),
            reason: "age_in_range_and_evidence_sufficient".to_string(),
            path: vec!["root".to_string(), "check_age".to_string(), "verdict_eligible".to_string()],
            evidence_hash: "abc123".to_string(),
            policy_sha256: "policy123".to_string(),
            tree_sha256: "tree123".to_string(),
            timestamp_ns: 1234567890,
        };
        let signed = SignedDecision::sign(payload.clone(), &kp).unwrap();
        signed.verify().unwrap();
        assert_eq!(signed.payload.verdict, "Eligible");
    }

    #[test]
    fn test_sha256() {
        let hash1 = sha256_hex(b"hello");
        let hash2 = sha256_hex(b"hello");
        assert_eq!(hash1, hash2);
        assert_eq!(hash1.len(), 64);
    }

    proptest::proptest! {
        #[test]
        fn test_sign_verify_roundtrip(msg in proptest::collection::vec(proptest::arbitrary::any::<u8>(), 0..100)) {
            let kp = SigningKeyPair::generate();
            let sig = kp.sign(&msg).unwrap();
            kp.verifying_key().verify(&msg, &sig).unwrap();
        }
    }
}