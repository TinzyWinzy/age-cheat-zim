//! Tamper-evident event log with hash chain for AgeTrust.
//!
//! Implements A7 (Append-only evidence): each entry hashes the previous
//! entry's hash, forming a chain. Any tampering breaks the chain and
//! is detected by AUDIT.

use agetrust_crypto::{sha256, sha256_hex, VerifyingKeyWrapper};
use agetrust_ontology::Verdict;
use ed25519_dalek::Signature;
use serde::{Deserialize, Serialize};
use sha2::Digest;
use std::collections::VecDeque;
use thiserror::Error;

/// Errors for event log operations.
#[derive(Debug, Error)]
pub enum EventLogError {
    #[error("Chain broken at index {index}: expected {expected}, got {actual}")]
    ChainBroken { index: usize, expected: String, actual: String },
    #[error("Empty log")]
    EmptyLog,
    #[error("Invalid index: {0}")]
    InvalidIndex(usize),
    #[error("Crypto error: {0}")]
    Crypto(#[from] agetrust_crypto::CryptoError),
    #[error("Serialization error: {0}")]
    Serialization(#[from] serde_json::Error),
}

/// A single event in the log.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Event {
    /// Monotonically increasing sequence number.
    pub sequence: u64,
    /// SHA-256 of the previous event's entry_hash (or 32 zero bytes for genesis).
    pub prev_hash: String,
    /// SHA-256 of this event's payload (canonical JSON).
    pub entry_hash: String,
    /// Nanosecond timestamp.
    pub timestamp_ns: u64,
    /// Policy SHA-256 in force for this event.
    pub policy_sha256: String,
    /// Tree SHA-256 used for this event.
    pub tree_sha256: String,
    /// The DID this event concerns.
    pub did: String,
    /// The verdict.
    pub verdict: Verdict,
    /// Confidence score (0.0-1.0).
    pub confidence: f64,
    /// Evidence hash from the tree evaluation.
    pub evidence_hash: String,
    /// Actor who triggered this event.
    pub actor: String,
    /// Optional signature by the actor's key.
    pub signature: Option<String>,
    /// Optional verifying key for the signature.
    pub verifying_key: Option<VerifyingKeyWrapper>,
}

impl Event {
    /// Create a new event, computing its hashes.
    pub fn new(
        sequence: u64,
        prev_hash: String,
        policy_sha256: String,
        tree_sha256: String,
        did: String,
        verdict: Verdict,
        confidence: f64,
        evidence_hash: String,
        actor: String,
    ) -> Self {
        let timestamp_ns = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos() as u64;

        // Create the payload for hashing (without entry_hash and signature)
        let payload = EventPayload {
            sequence,
            prev_hash: prev_hash.clone(),
            timestamp_ns,
            policy_sha256: policy_sha256.clone(),
            tree_sha256: tree_sha256.clone(),
            did: did.clone(),
            verdict: verdict.clone(),
            confidence,
            evidence_hash: evidence_hash.clone(),
            actor: actor.clone(),
        };

        let entry_hash = sha256_hex(&payload.canonical_bytes());

        Self {
            sequence,
            prev_hash,
            entry_hash,
            timestamp_ns,
            policy_sha256,
            tree_sha256,
            did,
            verdict,
            confidence,
            evidence_hash,
            actor,
            signature: None,
            verifying_key: None,
        }
    }

    /// Sign this event with a signing key.
    pub fn sign(&mut self, signing_key: &agetrust_crypto::SigningKeyPair) -> Result<(), EventLogError> {
        let message = self.canonical_bytes_for_signing();
        let sig_hex = signing_key.sign_hex(&message)?;
        self.signature = Some(sig_hex);
        self.verifying_key = Some(signing_key.verifying_key().into());
        Ok(())
    }

    /// Verify the event's signature (if present).
    pub fn verify_signature(&self) -> Result<(), EventLogError> {
        if let (Some(sig), Some(vk)) = (&self.signature, &self.verifying_key) {
            let message = self.canonical_bytes_for_signing();
            vk.verify_hex(&message, sig)?;
        }
        Ok(())
    }

    /// Canonical bytes for hashing (excludes signature and verifying_key).
    pub fn canonical_bytes(&self) -> Vec<u8> {
        let payload = EventPayload {
            sequence: self.sequence,
            prev_hash: self.prev_hash.clone(),
            timestamp_ns: self.timestamp_ns,
            policy_sha256: self.policy_sha256.clone(),
            tree_sha256: self.tree_sha256.clone(),
            did: self.did.clone(),
            verdict: self.verdict.clone(),
            confidence: self.confidence,
            evidence_hash: self.evidence_hash.clone(),
            actor: self.actor.clone(),
        };
        payload.canonical_bytes()
    }

    /// Canonical bytes for signing (same as hashing).
    pub fn canonical_bytes_for_signing(&self) -> Vec<u8> {
        self.canonical_bytes()
    }

    /// Recompute and verify the entry hash.
    pub fn verify_hash(&self) -> bool {
        let expected = sha256_hex(&self.canonical_bytes());
        expected == self.entry_hash
    }
}

/// The payload used for hashing (excludes entry_hash and signature).
#[derive(Serialize)]
struct EventPayload {
    sequence: u64,
    prev_hash: String,
    timestamp_ns: u64,
    policy_sha256: String,
    tree_sha256: String,
    did: String,
    verdict: Verdict,
    confidence: f64,
    evidence_hash: String,
    actor: String,
}

impl EventPayload {
    pub fn canonical_bytes(&self) -> Vec<u8> {
        serde_json::to_vec(self).expect("event payload serializes")
    }
}

/// The event log with hash chain.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct EventLog {
    events: Vec<Event>,
}

impl EventLog {
    /// Create a new empty event log.
    pub fn new() -> Self {
        Self { events: Vec::new() }
    }

    /// Append an event to the log, verifying the chain.
    pub fn append(&mut self, mut event: Event) -> Result<(), EventLogError> {
        // Verify chain continuity
        let expected_prev_hash = if let Some(last) = self.events.last() {
            last.entry_hash.clone()
        } else {
            "0".repeat(64) // Genesis prev_hash
        };

        if event.prev_hash != expected_prev_hash {
            return Err(EventLogError::ChainBroken {
                index: self.events.len(),
                expected: expected_prev_hash,
                actual: event.prev_hash,
            });
        }

        // Verify the event's own hash
        if !event.verify_hash() {
            return Err(EventLogError::ChainBroken {
                index: self.events.len(),
                expected: event.entry_hash.clone(),
                actual: sha256_hex(&event.canonical_bytes()),
            });
        }

        // Verify signature if present
        event.verify_signature()?;

        self.events.push(event);
        Ok(())
    }

    /// Verify the entire chain from genesis.
    pub fn verify_chain(&self) -> Result<(), EventLogError> {
        let mut expected_prev = "0".repeat(64);
        for (i, event) in self.events.iter().enumerate() {
            if event.prev_hash != expected_prev {
                return Err(EventLogError::ChainBroken {
                    index: i,
                    expected: expected_prev,
                    actual: event.prev_hash.clone(),
                });
            }
            if !event.verify_hash() {
                return Err(EventLogError::ChainBroken {
                    index: i,
                    expected: event.entry_hash.clone(),
                    actual: sha256_hex(&event.canonical_bytes()),
                });
            }
            event.verify_signature()?;
            expected_prev = event.entry_hash.clone();
        }
        Ok(())
    }

    /// Get the latest event.
    pub fn latest(&self) -> Option<&Event> {
        self.events.last()
    }

    /// Get an event by sequence number.
    pub fn get(&self, sequence: u64) -> Option<&Event> {
        self.events.iter().find(|e| e.sequence == sequence)
    }

    /// Get all events for a DID.
    pub fn events_for_did(&self, did: &str) -> Vec<&Event> {
        self.events.iter().filter(|e| e.did == did).collect()
    }

    /// Get the current head hash (for anchoring).
    pub fn head_hash(&self) -> Option<String> {
        self.events.last().map(|e| e.entry_hash.clone())
    }

    /// Get all events.
    pub fn all(&self) -> &[Event] {
        &self.events
    }

    /// Number of events.
    pub fn len(&self) -> usize {
        self.events.len()
    }

    /// Check if empty.
    pub fn is_empty(&self) -> bool {
        self.events.is_empty()
    }
}

/// Merkle tree for anchoring batches of events on-chain.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MerkleAnchor {
    pub merkle_root: String,
    pub from_sequence: u64,
    pub to_sequence: u64,
    pub event_hashes: Vec<String>,
    pub timestamp_ns: u64,
}

impl MerkleAnchor {
    /// Create a Merkle anchor for a range of events.
    pub fn create(events: &[Event], from_seq: u64, to_seq: u64) -> Self {
        let event_hashes: Vec<String> = events.iter().map(|e| e.entry_hash.clone()).collect();
        let merkle_root = compute_merkle_root(&event_hashes);
        let timestamp_ns = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos() as u64;

        Self {
            merkle_root,
            from_sequence: from_seq,
            to_sequence: to_seq,
            event_hashes,
            timestamp_ns,
        }
    }

    /// Verify the Merkle root against the event hashes.
    pub fn verify(&self) -> bool {
        compute_merkle_root(&self.event_hashes) == self.merkle_root
    }
}

/// Compute Merkle root from a list of hashes.
fn compute_merkle_root(hashes: &[String]) -> String {
    if hashes.is_empty() {
        return "0".repeat(64);
    }

    let mut level: Vec<String> = hashes.to_vec();
    while level.len() > 1 {
        let mut next = Vec::new();
        for chunk in level.chunks(2) {
            let combined = if chunk.len() == 2 {
                format!("{}{}", chunk[0], chunk[1])
            } else {
                chunk[0].clone()
            };
            next.push(sha256_hex(combined.as_bytes()));
        }
        level = next;
    }
    level[0].clone()
}

#[cfg(test)]
mod tests {
    use super::*;
    use agetrust_crypto::SigningKeyPair;

    #[test]
    fn test_genesis_event() {
        let event = Event::new(
            1,
            "0".repeat(64),
            "policy123".to_string(),
            "tree123".to_string(),
            "did:key:test".to_string(),
            Verdict::Eligible,
            0.95,
            "evidence123".to_string(),
            "official:1".to_string(),
        );
        assert_eq!(event.sequence, 1);
        assert_eq!(event.prev_hash, "0".repeat(64));
        assert!(event.verify_hash());
    }

    #[test]
    fn test_chain_append() {
        let mut log = EventLog::new();
        let event1 = Event::new(
            1,
            "0".repeat(64),
            "policy123".to_string(),
            "tree123".to_string(),
            "did:key:test".to_string(),
            Verdict::Eligible,
            0.95,
            "evidence123".to_string(),
            "official:1".to_string(),
        );
        log.append(event1).unwrap();

        let event2 = Event::new(
            2,
            log.latest().unwrap().entry_hash.clone(),
            "policy123".to_string(),
            "tree123".to_string(),
            "did:key:test2".to_string(),
            Verdict::Ineligible,
            0.90,
            "evidence456".to_string(),
            "official:1".to_string(),
        );
        log.append(event2).unwrap();

        assert_eq!(log.len(), 2);
        log.verify_chain().unwrap();
    }

    #[test]
    fn test_chain_broken_detection() {
        let mut log = EventLog::new();
        let event1 = Event::new(
            1,
            "0".repeat(64),
            "policy123".to_string(),
            "tree123".to_string(),
            "did:key:test".to_string(),
            Verdict::Eligible,
            0.95,
            "evidence123".to_string(),
            "official:1".to_string(),
        );
        log.append(event1).unwrap();

        // Tamper with the first event
        log.events[0].verdict = Verdict::Ineligible;

        // Verification should fail
        assert!(log.verify_chain().is_err());
    }

    #[test]
    fn test_signed_event() {
        let kp = SigningKeyPair::generate();
        let mut event = Event::new(
            1,
            "0".repeat(64),
            "policy123".to_string(),
            "tree123".to_string(),
            "did:key:test".to_string(),
            Verdict::Eligible,
            0.95,
            "evidence123".to_string(),
            "official:1".to_string(),
        );
        event.sign(&kp).unwrap();
        assert!(event.signature.is_some());
        event.verify_signature().unwrap();
    }

    #[test]
    fn test_merkle_anchor() {
        let mut log = EventLog::new();
        for i in 1..=4 {
            let event = Event::new(
                i,
                if i == 1 { "0".repeat(64) } else { log.latest().unwrap().entry_hash.clone() },
                "policy123".to_string(),
                "tree123".to_string(),
                format!("did:key:test{}", i),
                Verdict::Eligible,
                0.95,
                format!("evidence{}", i),
                "official:1".to_string(),
            );
            log.append(event).unwrap();
        }

        let anchor = MerkleAnchor::create(&log.events, 1, 4);
        assert!(anchor.verify());
        assert_eq!(anchor.from_sequence, 1);
        assert_eq!(anchor.to_sequence, 4);
    }

    proptest::proptest! {
        #[test]
        fn test_chain_integrity(num_events in 1..20u64) {
            let mut log = EventLog::new();
            let mut prev_hash = "0".repeat(64);
            for i in 1..=num_events {
                let event = Event::new(
                    i,
                    prev_hash.clone(),
                    "policy123".to_string(),
                    "tree123".to_string(),
                    format!("did:key:test{}", i),
                    Verdict::Eligible,
                    0.95,
                    format!("evidence{}", i),
                    "official:1".to_string(),
                );
                prev_hash = event.entry_hash.clone();
                log.append(event).unwrap();
            }
            log.verify_chain().unwrap();
        }
    }
}