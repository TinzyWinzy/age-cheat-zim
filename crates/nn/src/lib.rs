//! Neural network / biometric model configuration for AgeTrust.
//!
//! Loads private model weights configuration from `private/weights/`.
//! The actual model inference runs in a separate service; this crate
//! only handles the deterministic configuration and thresholds.

use agetrust_ontology::Invariant;
use serde::{Deserialize, Serialize};
use sha2::Digest;
use std::collections::HashMap;
use thiserror::Error;

/// Errors for NN operations.
#[derive(Debug, Error)]
pub enum NNError {
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("JSON parse error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("Model not found: {0}")]
    NotFound(String),
    #[error("Invalid configuration: {0}")]
    InvalidConfig(String),
}

/// Biometric model configuration (e.g., FaceNet-512).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BiometricModelConfig {
    pub model_id: String,
    pub version: String,
    pub embedding_dim: usize,
    pub distance: DistanceMetric,
    pub match_threshold: f64,
    pub duplicate_threshold: f64,
    pub liveness_required: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DistanceMetric {
    Cosine,
    Euclidean,
}

impl DistanceMetric {
    pub fn compute(&self, a: &[f32], b: &[f32]) -> f64 {
        match self {
            DistanceMetric::Cosine => {
                let dot: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
                let norm_a: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
                let norm_b: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();
                1.0 - (dot / (norm_a * norm_b)) as f64
            }
            DistanceMetric::Euclidean => {
                let sum: f32 = a.iter().zip(b.iter()).map(|(x, y)| (x - y).powi(2)).sum();
                sum.sqrt() as f64
            }
        }
    }
}

/// A biometric embedding (output of the model).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Embedding {
    pub vector: Vec<f32>,
    pub model_id: String,
    pub version: String,
}

impl Embedding {
    pub fn new(vector: Vec<f32>, model_id: String, version: String) -> Self {
        Self { vector, model_id, version }
    }

    pub fn dim(&self) -> usize {
        self.vector.len()
    }

    /// Compute distance to another embedding (must be same model).
    pub fn distance(&self, other: &Embedding, metric: DistanceMetric) -> Result<f64, NNError> {
        if self.vector.len() != other.vector.len() {
            return Err(NNError::InvalidConfig("Embedding dimension mismatch".into()));
        }
        if self.model_id != other.model_id {
            return Err(NNError::InvalidConfig("Model ID mismatch".into()));
        }
        Ok(metric.compute(&self.vector, &other.vector))
    }

    /// Check if this embedding matches another (within threshold).
    pub fn matches(&self, other: &Embedding, config: &BiometricModelConfig) -> Result<bool, NNError> {
        let dist = self.distance(other, config.distance)?;
        Ok(dist <= config.match_threshold)
    }

    /// Check if this embedding is a duplicate of another (stricter threshold).
    pub fn is_duplicate(&self, other: &Embedding, config: &BiometricModelConfig) -> Result<bool, NNError> {
        let dist = self.distance(other, config.distance)?;
        Ok(dist <= config.duplicate_threshold)
    }
}

/// Load model config from file.
pub fn load_model_config(path: &str) -> Result<BiometricModelConfig, NNError> {
    let content = std::fs::read_to_string(path)?;
    let config: BiometricModelConfig = serde_json::from_str(&content)?;
    config.validate()?;
    Ok(config)
}

impl BiometricModelConfig {
    fn validate(&self) -> Result<(), NNError> {
        if self.embedding_dim == 0 {
            return Err(NNError::InvalidConfig("embedding_dim must be > 0".into()));
        }
        if !(0.0..=1.0).contains(&self.match_threshold) {
            return Err(NNError::InvalidConfig("match_threshold must be in [0, 1]".into()));
        }
        if !(0.0..=1.0).contains(&self.duplicate_threshold) {
            return Err(NNError::InvalidConfig("duplicate_threshold must be in [0, 1]".into()));
        }
        if self.duplicate_threshold > self.match_threshold {
            return Err(NNError::InvalidConfig("duplicate_threshold must be <= match_threshold".into()));
        }
        Ok(())
    }

    /// Compute SHA-256 of the config.
    pub fn sha256(&self) -> String {
        let canonical = serde_json::to_string(self).expect("config serializes");
        let mut hasher = sha2::Sha256::new();
        hasher.update(canonical.as_bytes());
        let hash = hasher.finalize();
        hex::encode(hash)
    }
}

/// Load all model configs from a directory.
pub fn load_model_configs(dir: &str) -> Result<HashMap<String, BiometricModelConfig>, NNError> {
    let mut configs = HashMap::new();
    for entry in std::fs::read_dir(dir)? {
        let entry = entry?;
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) == Some("json") {
            let config = load_model_config(path.to_str().unwrap())?;
            configs.insert(config.model_id.clone(), config);
        }
    }
    Ok(configs)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_load_facenet_config() {
        let config = load_model_config("private/weights/facenet-512.v1.json").unwrap();
        assert_eq!(config.model_id, "facenet-512");
        assert_eq!(config.version, "1.0.0");
        assert_eq!(config.embedding_dim, 512);
        assert_eq!(config.distance, DistanceMetric::Cosine);
        assert_eq!(config.match_threshold, 0.72);
        assert_eq!(config.duplicate_threshold, 0.85);
        assert!(config.liveness_required);
    }

    #[test]
    fn test_embedding_distance_cosine() {
        let config = load_model_config("private/weights/facenet-512.v1.json").unwrap();
        let e1 = Embedding::new(vec![1.0; 512], "facenet-512".to_string(), "1.0.0".to_string());
        let e2 = Embedding::new(vec![1.0; 512], "facenet-512".to_string(), "1.0.0".to_string());
        let dist = e1.distance(&e2, config.distance).unwrap();
        assert!((dist - 0.0).abs() < 0.001);
    }

    #[test]
    fn test_embedding_match() {
        let config = load_model_config("private/weights/facenet-512.v1.json").unwrap();
        let e1 = Embedding::new(vec![1.0; 512], "facenet-512".to_string(), "1.0.0".to_string());
        let e2 = Embedding::new(vec![1.0; 512], "facenet-512".to_string(), "1.0.0".to_string());
        assert!(e1.matches(&e2, &config).unwrap());
    }

    #[test]
    fn test_model_config_sha256_stable() {
        let config = load_model_config("private/weights/facenet-512.v1.json").unwrap();
        let hash1 = config.sha256();
        let hash2 = config.sha256();
        assert_eq!(hash1, hash2);
        assert_eq!(hash1, "a83afbaf160147d4e3596db641e872cb1cc9e8c979c1b2cd4aca3dad9d8e8d71");
    }

    proptest::proptest! {
        #[test]
        fn test_cosine_distance_symmetric(
            a in proptest::collection::vec(proptest::arbitrary::any::<f32>(), 10..20),
            b in proptest::collection::vec(proptest::arbitrary::any::<f32>(), 10..20)
        ) {
            let e1 = Embedding::new(a.clone(), "test".to_string(), "1".to_string());
            let e2 = Embedding::new(b.clone(), "test".to_string(), "1".to_string());
            let d1 = DistanceMetric::Cosine.compute(&e1.vector, &e2.vector);
            let d2 = DistanceMetric::Cosine.compute(&e2.vector, &e1.vector);
            prop_assert!((d1 - d2).abs() < 0.0001);
        }
    }
}