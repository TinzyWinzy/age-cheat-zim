// Types module - shared types for the web app
use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerificationResult {
    pub did: String,
    pub verdict: String,
    pub confidence: f64,
    pub reason: String,
    pub path: Vec<String>,
    pub evidence_hash: String,
    pub policy_sha256: String,
    pub tree_sha256: String,
    pub stale: bool,
    pub stale_age_seconds: u64,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AthleteSummary {
    pub id: i32,
    pub did: String,
    pub name: String,
    pub dob: chrono::NaiveDate,
    pub gender: Option<String>,
    pub sport: Option<String>,
    pub school_name: Option<String>,
    pub status: String,
    pub age: u8,
    pub biometric_hash: Option<String>,
    pub nft_token_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FraudAlert {
    pub id: String,
    pub severity: String,
    pub title: String,
    pub description: String,
    pub timestamp: DateTime<Utc>,
    pub athlete_did: Option<String>,
    pub action_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RegisterRequest {
    pub name: String,
    pub dob: String,
    pub gender: String,
    pub school_id: i32,
    pub sport: String,
    pub birth_certificate_file: Option<String>, // base64 encoded
    pub selfie_file: Option<String>, // base64 encoded
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RegisterResponse {
    pub athlete_did: String,
    pub credential_id: String,
    pub nft_token_id: Option<String>,
    pub verification_result: VerificationResult,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DashboardStats {
    pub total_athletes: u64,
    pub eligible_athletes: u64,
    pub ineligible_athletes: u64,
    pub revoked_athletes: u64,
    pub expired_athletes: u64,
    pub amber_athletes: u64,
    pub total_verifications_today: u64,
    pub fraud_alerts_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct School {
    pub id: i32,
    pub name: String,
    pub province: Option<String>,
    pub zimsec_code: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct User {
    pub id: i64,
    pub did: String,
    pub role: String,
    pub display_name: String,
    pub school_id: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ApiError {
    pub code: String,
    pub message: String,
    pub details: Option<serde_json::Value>,
}