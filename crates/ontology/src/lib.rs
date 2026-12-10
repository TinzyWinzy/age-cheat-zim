//! AgeTrust Trust Ontology (ATO) — typed vocabulary and invariants.
//!
//! This crate is the Rust mirror of `ontology/ato.jsonld`. It contains no
//! private thresholds or logic; those live in `private/` and are pinned by
//! hash. Everything here is public and deterministic.

use serde::{Deserialize, Serialize};
use std::fmt;

/// The closed verdict set. `Amber` is a first-class, graduated outcome.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "PascalCase")]
pub enum Verdict {
    Eligible,
    Ineligible,
    Revoked,
    Expired,
    Amber,
}

impl Verdict {
    pub const ALL: [Verdict; 5] = [
        Verdict::Eligible,
        Verdict::Ineligible,
        Verdict::Revoked,
        Verdict::Expired,
        Verdict::Amber,
    ];

    pub fn as_str(&self) -> &'static str {
        match self {
            Verdict::Eligible => "Eligible",
            Verdict::Ineligible => "Ineligible",
            Verdict::Revoked => "Revoked",
            Verdict::Expired => "Expired",
            Verdict::Amber => "Amber",
        }
    }

    /// A verdict that blocks entry (as opposed to `Amber`, which escalates).
    pub fn is_denial(&self) -> bool {
        matches!(self, Verdict::Ineligible | Verdict::Revoked | Verdict::Expired)
    }

    pub fn is_amber(&self) -> bool {
        matches!(self, Verdict::Amber)
    }

    /// Parse a verdict from a string (case-insensitive).
    pub fn parse(s: &str) -> Option<Verdict> {
        match s.to_lowercase().as_str() {
            "eligible" => Some(Verdict::Eligible),
            "ineligible" => Some(Verdict::Ineligible),
            "revoked" => Some(Verdict::Revoked),
            "expired" => Some(Verdict::Expired),
            "amber" => Some(Verdict::Amber),
            _ => None,
        }
    }
}

impl fmt::Display for Verdict {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

/// Guarded credential lifecycle. Terminal states have no outgoing edges.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "PascalCase")]
pub enum Lifecycle {
    Registered,
    Active,
    Revoked,
    Ineligible,
    Expired,
}

impl Lifecycle {
    pub fn as_str(&self) -> &'static str {
        match self {
            Lifecycle::Registered => "Registered",
            Lifecycle::Active => "Active",
            Lifecycle::Revoked => "Revoked",
            Lifecycle::Ineligible => "Ineligible",
            Lifecycle::Expired => "Expired",
        }
    }

    pub fn is_terminal(&self) -> bool {
        matches!(
            self,
            Lifecycle::Revoked | Lifecycle::Ineligible | Lifecycle::Expired
        )
    }

    /// The guarded transition table (plan §7).
    pub fn can_transition(self, to: Lifecycle) -> bool {
        use Lifecycle::*;
        matches!(
            (self, to),
            (Registered, Active)
                | (Active, Revoked)
                | (Active, Ineligible)
                | (Active, Expired)
                // Self-transitions are no-ops and allowed.
                | (Registered, Registered)
                | (Active, Active)
                | (Revoked, Revoked)
                | (Ineligible, Ineligible)
                | (Expired, Expired)
        )
    }

    /// Map a lifecycle state to the verdict it implies for verification.
    pub fn implied_verdict(self) -> Verdict {
        match self {
            Lifecycle::Registered | Lifecycle::Active => Verdict::Eligible,
            Lifecycle::Revoked => Verdict::Revoked,
            Lifecycle::Ineligible => Verdict::Ineligible,
            Lifecycle::Expired => Verdict::Expired,
        }
    }

    pub fn parse(s: &str) -> Option<Lifecycle> {
        match s {
            "Registered" => Some(Lifecycle::Registered),
            "Active" => Some(Lifecycle::Active),
            "Revoked" => Some(Lifecycle::Revoked),
            "Ineligible" => Some(Lifecycle::Ineligible),
            "Expired" => Some(Lifecycle::Expired),
            _ => None,
        }
    }
}

impl fmt::Display for Lifecycle {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

/// A named invariant the engine must always satisfy.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Invariant {
    pub id: &'static str,
    pub title: &'static str,
    pub statement: &'static str,
}

pub const INVARIANTS: [Invariant; 8] = [
    Invariant {
        id: "A1",
        title: "Determinism",
        statement: "DECIDE(tree, ontology, evidence) is pure: identical inputs yield a bit-identical verdict, path and evidence_hash.",
    },
    Invariant {
        id: "A2",
        title: "Totality",
        statement: "Every well-formed input terminates in exactly one verdict from the closed set; Amber absorbs uncertainty.",
    },
    Invariant {
        id: "A3",
        title: "No raw biometrics",
        statement: "Evidence carries commitments only; the engine rejects raw templates or pixels.",
    },
    Invariant {
        id: "A4",
        title: "Policy pinning",
        statement: "Every verdict records policy_sha256 and tree_sha256; a hash mismatch yields Amber, never Eligible.",
    },
    Invariant {
        id: "A5",
        title: "Fail-closed",
        statement: "Missing, stale or invalid evidence can never produce Eligible.",
    },
    Invariant {
        id: "A6",
        title: "Monotonic revocation",
        statement: "A Revoked status is terminal: no other evidence upgrades it to Eligible.",
    },
    Invariant {
        id: "A7",
        title: "Append-only evidence",
        statement: "The event log is a hash chain; any tamper breaks AUDIT.",
    },
    Invariant {
        id: "A8",
        title: "No PII anchored",
        statement: "Anchored Merkle roots and on-chain data contain hashes only.",
    },
];

pub fn invariant(id: &str) -> Option<Invariant> {
    INVARIANTS.iter().copied().find(|i| i.id == id)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lifecycle_terminal_states_have_no_forward_edges() {
        for terminal in [Lifecycle::Revoked, Lifecycle::Ineligible, Lifecycle::Expired] {
            for to in [
                Lifecycle::Registered,
                Lifecycle::Active,
                Lifecycle::Revoked,
                Lifecycle::Ineligible,
                Lifecycle::Expired,
            ] {
                if to != terminal {
                    assert!(!terminal.can_transition(to), "{terminal:?} -> {to:?} must be blocked");
                }
            }
        }
    }

    #[test]
    fn lifecycle_happy_path() {
        assert!(Lifecycle::Registered.can_transition(Lifecycle::Active));
        assert!(Lifecycle::Active.can_transition(Lifecycle::Revoked));
    }

    #[test]
    fn verdict_roundtrips_json() {
        for v in Verdict::ALL {
            let s = serde_json::to_string(&v).unwrap();
            let back: Verdict = serde_json::from_str(&s).unwrap();
            assert_eq!(v, back);
        }
    }

    #[test]
    fn eight_invariants_are_declared() {
        assert_eq!(INVARIANTS.len(), 8);
        assert_eq!(invariant("A3").unwrap().title, "No raw biometrics");
    }
}
