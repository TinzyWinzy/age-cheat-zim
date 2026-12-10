//! Decision tree loader and evaluator for AgeTrust governance data.
//!
//! Loads versioned JSON trees from `private/trees/` and evaluates them
//! deterministically against evidence. Trees are pure data — no code.
//! The engine pins `tree_sha256` on every verdict (A4).

use agetrust_ontology::{Verdict};
use serde::{Deserialize, Serialize};
use sha2::Digest;
use std::collections::HashMap;
use thiserror::Error;

/// Errors that can occur during tree loading or evaluation.
#[derive(Debug, Error)]
pub enum TreeError {
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("JSON parse error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("Tree not found: {0}")]
    NotFound(String),
    #[error("Invalid tree structure: {0}")]
    InvalidStructure(String),
    #[error("Evaluation error: {0}")]
    Evaluation(String),
    #[error("Missing fact: {0}")]
    MissingFact(String),
}

/// A fact value that can be compared in tree checks.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum FactValue {
    Bool(bool),
    Number(f64),
    String(String),
}

impl FactValue {
    /// Check if a boolean fact is true.
    pub fn as_bool(&self) -> Option<bool> {
        match self {
            FactValue::Bool(b) => Some(*b),
            _ => None,
        }
    }

    /// Check if a numeric fact.
    pub fn as_f64(&self) -> Option<f64> {
        match self {
            FactValue::Number(n) => Some(*n),
            _ => None,
        }
    }

    /// Check if a string fact.
    pub fn as_str(&self) -> Option<&str> {
        match self {
            FactValue::String(s) => Some(s),
            _ => None,
        }
    }
}

/// Evidence presented to the decision engine.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Evidence {
    pub facts: HashMap<String, FactValue>,
}

impl Evidence {
    pub fn new() -> Self {
        Self { facts: HashMap::new() }
    }

    pub fn with_fact(mut self, name: &str, value: FactValue) -> Self {
        self.facts.insert(name.to_string(), value);
        self
    }

    pub fn get_fact(&self, name: &str) -> Result<&FactValue, TreeError> {
        self.facts.get(name).ok_or_else(|| TreeError::MissingFact(name.to_string()))
    }
}

/// A single node in the decision tree.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind")]
pub enum TreeNode {
    /// A check node that branches on a fact.
    Check {
        /// The fact to check (e.g., "revoked", "age_years", "confidence")
        fact: String,
        /// The operation: "is_true", "is_false", "gte", "lte", "within", "eq"
        op: String,
        /// Arguments for the operation (e.g., [10, 18] for "within")
        #[serde(default)]
        args: Vec<f64>,
        /// Node ID to go to if the check passes
        on_true: String,
        /// Node ID to go to if the check fails
        on_false: String,
    },
    /// A leaf node that produces a verdict.
    Leaf {
        verdict: Verdict,
        reason: String,
    },
}

/// A complete decision tree.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DecisionTree {
    pub tree_id: String,
    pub version: String,
    pub description: String,
    pub ontology: String,
    pub entry: String,
    pub nodes: HashMap<String, TreeNode>,
}

impl DecisionTree {
    /// Load a tree from a JSON file.
    pub fn load(path: &str) -> Result<Self, TreeError> {
        let content = std::fs::read_to_string(path)?;
        let tree: DecisionTree = serde_json::from_str(&content)?;
        tree.validate()?;
        Ok(tree)
    }

    /// Validate the tree structure.
    fn validate(&self) -> Result<(), TreeError> {
        // Check entry node exists
        if !self.nodes.contains_key(&self.entry) {
            return Err(TreeError::InvalidStructure(format!("Entry node '{}' not found", self.entry)));
        }

        // Check all referenced nodes exist
        for (id, node) in &self.nodes {
            if let TreeNode::Check { on_true, on_false, .. } = node {
                if !self.nodes.contains_key(on_true) {
                    return Err(TreeError::InvalidStructure(format!("Node '{}' references missing on_true '{}'", id, on_true)));
                }
                if !self.nodes.contains_key(on_false) {
                    return Err(TreeError::InvalidStructure(format!("Node '{}' references missing on_false '{}'", id, on_false)));
                }
            }
        }

        // Check for cycles (simple DFS from entry)
        let mut visited = std::collections::HashSet::new();
        let mut stack = vec![self.entry.clone()];
        while let Some(node_id) = stack.pop() {
            if !visited.insert(node_id.clone()) {
                return Err(TreeError::InvalidStructure(format!("Cycle detected at node '{}'", node_id)));
            }
            if let Some(TreeNode::Check { on_true, on_false, .. }) = self.nodes.get(&node_id) {
                stack.push(on_true.clone());
                stack.push(on_false.clone());
            }
        }

        Ok(())
    }

    /// Compute the SHA-256 hash of this tree's JSON representation.
    pub fn sha256(&self) -> String {
        let canonical = serde_json::to_string(self).expect("tree serializes");
        let mut hasher = sha2::Sha256::new();
        hasher.update(canonical.as_bytes());
        let hash = hasher.finalize();
        hex::encode(hash)
    }

    /// Evaluate the tree against evidence, returning the verdict and the path taken.
    pub fn evaluate(&self, evidence: &Evidence) -> Result<TreeEvaluation, TreeError> {
        let mut path = Vec::new();
        let mut current = self.entry.clone();

        loop {
            path.push(current.clone());
            let node = self.nodes.get(&current).ok_or_else(|| {
                TreeError::InvalidStructure(format!("Node '{}' not found during evaluation", current))
            })?;

            match node {
                TreeNode::Leaf { verdict, reason } => {
                    return Ok(TreeEvaluation {
                        verdict: *verdict,
                        reason: reason.clone(),
                        path,
                        tree_id: self.tree_id.clone(),
                        tree_version: self.version.clone(),
                        tree_sha256: self.sha256(),
                    });
                }
                TreeNode::Check { fact, op, args, on_true, on_false } => {
                    let fact_value = evidence.get_fact(fact)?;
                    let result = Self::evaluate_check(fact_value, op, args)?;
                    current = if result { on_true.clone() } else { on_false.clone() };
                }
            }
        }
    }

    fn evaluate_check(fact: &FactValue, op: &str, args: &[f64]) -> Result<bool, TreeError> {
        match op {
            "is_true" => Ok(fact.as_bool() == Some(true)),
            "is_false" => Ok(fact.as_bool() == Some(false)),
            "gte" => {
                let val = fact.as_f64().ok_or_else(|| TreeError::Evaluation("Expected number for gte".into()))?;
                let threshold = args.first().copied().ok_or_else(|| TreeError::Evaluation("gte needs threshold".into()))?;
                Ok(val >= threshold)
            }
            "lte" => {
                let val = fact.as_f64().ok_or_else(|| TreeError::Evaluation("Expected number for lte".into()))?;
                let threshold = args.first().copied().ok_or_else(|| TreeError::Evaluation("lte needs threshold".into()))?;
                Ok(val <= threshold)
            }
            "within" => {
                let val = fact.as_f64().ok_or_else(|| TreeError::Evaluation("Expected number for within".into()))?;
                if args.len() != 2 {
                    return Err(TreeError::Evaluation("within needs [min, max]".into()));
                }
                Ok(val >= args[0] && val <= args[1])
            }
            "eq" => {
                let val = fact.as_f64().ok_or_else(|| TreeError::Evaluation("Expected number for eq".into()))?;
                let target = args.first().copied().ok_or_else(|| TreeError::Evaluation("eq needs target".into()))?;
                Ok((val - target).abs() < f64::EPSILON)
            }
            _ => Err(TreeError::Evaluation(format!("Unknown op: {}", op))),
        }
    }
}

/// Result of evaluating a decision tree.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TreeEvaluation {
    pub verdict: Verdict,
    pub reason: String,
    pub path: Vec<String>,
    pub tree_id: String,
    pub tree_version: String,
    pub tree_sha256: String,
}

impl TreeEvaluation {
    /// Compute the evidence hash (SHA-256 of the path + verdict + reason).
    pub fn evidence_hash(&self) -> String {
        let material = format!("{}:{}:{}", self.path.join("|"), self.verdict.as_str(), self.reason);
        let mut hasher = sha2::Sha256::new();
        hasher.update(material.as_bytes());
        let hash = hasher.finalize();
        hex::encode(hash)
    }
}

/// Load all trees from a directory.
pub fn load_trees(dir: &str) -> Result<HashMap<String, DecisionTree>, TreeError> {
    let mut trees = HashMap::new();
    for entry in std::fs::read_dir(dir)? {
        let entry = entry?;
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) == Some("json") {
            let tree = DecisionTree::load(path.to_str().unwrap())?;
            trees.insert(tree.tree_id.clone(), tree);
        }
    }
    Ok(trees)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_load_age_eligibility_tree() {
        let tree = DecisionTree::load("private/trees/age-eligibility.v1.json").unwrap();
        assert_eq!(tree.tree_id, "age-eligibility");
        assert_eq!(tree.version, "1.0.0");
    }

    #[test]
    fn test_evaluate_eligible() {
        let tree = DecisionTree::load("private/trees/age-eligibility.v1.json").unwrap();
        let evidence = Evidence::new()
            .with_fact("revoked", FactValue::Bool(false))
            .with_fact("expired", FactValue::Bool(false))
            .with_fact("policy_hash_matches", FactValue::Bool(true))
            .with_fact("age_years", FactValue::Number(15.0))
            .with_fact("confidence", FactValue::Number(0.9))
            .with_fact("document_verified", FactValue::Bool(true));
        let eval = tree.evaluate(&evidence).unwrap();
        assert_eq!(eval.verdict, Verdict::Eligible);
        assert_eq!(eval.reason, "age_in_range_and_evidence_sufficient");
    }

    #[test]
    fn test_evaluate_ineligible_over_age() {
        let tree = DecisionTree::load("private/trees/age-eligibility.v1.json").unwrap();
        let evidence = Evidence::new()
            .with_fact("revoked", FactValue::Bool(false))
            .with_fact("expired", FactValue::Bool(false))
            .with_fact("policy_hash_matches", FactValue::Bool(true))
            .with_fact("age_years", FactValue::Number(25.0))
            .with_fact("confidence", FactValue::Number(0.9))
            .with_fact("document_verified", FactValue::Bool(true));
        let eval = tree.evaluate(&evidence).unwrap();
        assert_eq!(eval.verdict, Verdict::Ineligible);
        assert_eq!(eval.reason, "age_out_of_range");
    }

    #[test]
    fn test_evaluate_revoked() {
        let tree = DecisionTree::load("private/trees/age-eligibility.v1.json").unwrap();
        let evidence = Evidence::new()
            .with_fact("revoked", FactValue::Bool(true))
            .with_fact("expired", FactValue::Bool(false))
            .with_fact("policy_hash_matches", FactValue::Bool(true))
            .with_fact("age_years", FactValue::Number(15.0))
            .with_fact("confidence", FactValue::Number(0.9))
            .with_fact("document_verified", FactValue::Bool(true));
        let eval = tree.evaluate(&evidence).unwrap();
        assert_eq!(eval.verdict, Verdict::Revoked);
        assert_eq!(eval.reason, "credential_revoked");
    }

    #[test]
    fn test_evaluate_amber_low_confidence() {
        let tree = DecisionTree::load("private/trees/age-eligibility.v1.json").unwrap();
        let evidence = Evidence::new()
            .with_fact("revoked", FactValue::Bool(false))
            .with_fact("expired", FactValue::Bool(false))
            .with_fact("policy_hash_matches", FactValue::Bool(true))
            .with_fact("age_years", FactValue::Number(15.0))
            .with_fact("confidence", FactValue::Number(0.5))
            .with_fact("document_verified", FactValue::Bool(true));
        let eval = tree.evaluate(&evidence).unwrap();
        assert_eq!(eval.verdict, Verdict::Amber);
        assert_eq!(eval.reason, "low_confidence");
    }

    #[test]
    fn test_evaluate_amber_policy_mismatch() {
        let tree = DecisionTree::load("private/trees/age-eligibility.v1.json").unwrap();
        let evidence = Evidence::new()
            .with_fact("revoked", FactValue::Bool(false))
            .with_fact("expired", FactValue::Bool(false))
            .with_fact("policy_hash_matches", FactValue::Bool(false))
            .with_fact("age_years", FactValue::Number(15.0))
            .with_fact("confidence", FactValue::Number(0.9))
            .with_fact("document_verified", FactValue::Bool(true));
        let eval = tree.evaluate(&evidence).unwrap();
        assert_eq!(eval.verdict, Verdict::Amber);
        assert_eq!(eval.reason, "policy_hash_mismatch");
    }

    #[test]
    fn test_tree_sha256_stable() {
        let tree = DecisionTree::load("private/trees/age-eligibility.v1.json").unwrap();
        let hash1 = tree.sha256();
        let hash2 = tree.sha256();
        assert_eq!(hash1, hash2);
        assert_eq!(hash1, "0a12f2c506296c05dde822e5b9ce415650c0235769dc2f420fb89ecf669792fd");
    }

    #[test]
    fn test_evidence_hash_deterministic() {
        let tree = DecisionTree::load("private/trees/age-eligibility.v1.json").unwrap();
        let evidence = Evidence::new()
            .with_fact("revoked", FactValue::Bool(false))
            .with_fact("expired", FactValue::Bool(false))
            .with_fact("policy_hash_matches", FactValue::Bool(true))
            .with_fact("age_years", FactValue::Number(15.0))
            .with_fact("confidence", FactValue::Number(0.9))
            .with_fact("document_verified", FactValue::Bool(true));
        let eval1 = tree.evaluate(&evidence).unwrap();
        let eval2 = tree.evaluate(&evidence).unwrap();
        assert_eq!(eval1.evidence_hash(), eval2.evidence_hash());
    }

    proptest::proptest! {
        #[test]
        fn test_evaluation_deterministic(tree_json in proptest::collection::vec(
            proptest::sample::select(
                vec![
                    r#"{"kind":"leaf","verdict":"Eligible","reason":"test"}"#.to_string(),
                    r#"{"kind":"leaf","verdict":"Ineligible","reason":"test"}"#.to_string(),
                ]
            ), 1..5
        )) {
            // This is a placeholder - real proptest would generate valid trees
        }
    }
}