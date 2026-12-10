//! Database storage layer for AgeTrust.
//!
//! Uses SQLx with Postgres for async, type-safe database operations.
//! Implements repositories for all domain entities.

use agetrust_crypto::VerifyingKeyWrapper;
use agetrust_engine::{DecideInput, DecideOutput, Engine};
use agetrust_eventlog::{Event, EventLog, MerkleAnchor};
use agetrust_ontology::{Verdict, Lifecycle};
use async_trait::async_trait;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{PgPool, Postgres, Transaction, Row, FromRow};
use std::collections::HashMap;
use thiserror::Error;
use uuid::Uuid;

/// Errors for store operations.
#[derive(Debug, Error)]
pub enum StoreError {
    #[error("Database error: {0}")]
    Database(#[from] sqlx::Error),
    #[error("Not found: {0}")]
    NotFound(String),
    #[error("Serialization error: {0}")]
    Serialization(#[from] serde_json::Error),
    #[error("Engine error: {0}")]
    Engine(#[from] agetrust_engine::EngineError),
    #[error("Invalid input: {0}")]
    InvalidInput(String),
}

/// Database connection pool wrapper.
pub struct Store {
    pool: PgPool,
}

impl Store {
    /// Create a new store with the given connection pool.
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Get a reference to the pool.
    pub fn pool(&self) -> &PgPool {
        &self.pool
    }

    /// Begin a new transaction.
    pub async fn begin(&self) -> Result<Transaction<'_, Postgres>, StoreError> {
        Ok(self.pool.begin().await?)
    }

    // ==================== Athlete Repository ====================

    /// Insert a new athlete.
    pub async fn insert_athlete(&self, athlete: &AthleteRow) -> Result<(), StoreError> {
        sqlx::query(
            r#"
            INSERT INTO athletes (did, name, dob, gender, school_id, sport, biometric_hash, status, nft_token_id, nft_metadata_uri)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            ON CONFLICT (did) DO UPDATE SET
                name = EXCLUDED.name,
                dob = EXCLUDED.dob,
                gender = EXCLUDED.gender,
                school_id = EXCLUDED.school_id,
                sport = EXCLUDED.sport,
                biometric_hash = EXCLUDED.biometric_hash,
                status = EXCLUDED.status,
                nft_token_id = EXCLUDED.nft_token_id,
                nft_metadata_uri = EXCLUDED.nft_metadata_uri
            "#,
        )
        .bind(&athlete.did)
        .bind(&athlete.name)
        .bind(athlete.dob)
        .bind(&athlete.gender)
        .bind(athlete.school_id)
        .bind(&athlete.sport)
        .bind(&athlete.biometric_hash)
        .bind(athlete.status.as_str())
        .bind(&athlete.nft_token_id)
        .bind(&athlete.nft_metadata_uri)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// Get athlete by DID.
    pub async fn get_athlete_by_did(&self, did: &str) -> Result<Option<AthleteRow>, StoreError> {
        let row = sqlx::query(
            r#"
            SELECT id, did, name, dob, gender, school_id, sport, ipfs_hash, selfie_ipfs_hash, 
                   biometric_hash, status, nft_token_id, nft_metadata_uri, registered_at
            FROM athletes WHERE did = $1
            "#,
        )
        .bind(did)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| AthleteRow {
            id: r.get("id"),
            did: r.get("did"),
            name: r.get("name"),
            dob: r.get("dob"),
            gender: r.get("gender"),
            school_id: r.get("school_id"),
            sport: r.get("sport"),
            ipfs_hash: r.get("ipfs_hash"),
            selfie_ipfs_hash: r.get("selfie_ipfs_hash"),
            biometric_hash: r.get("biometric_hash"),
            status: Lifecycle::parse(&r.get::<String, _>("status")).unwrap_or(Lifecycle::Registered),
            nft_token_id: r.get("nft_token_id"),
            nft_metadata_uri: r.get("nft_metadata_uri"),
            registered_at: r.get("registered_at"),
        }))
    }

    /// Update athlete status.
    pub async fn update_athlete_status(&self, did: &str, status: Lifecycle) -> Result<(), StoreError> {
        sqlx::query("UPDATE athletes SET status = $1 WHERE did = $2")
            .bind(status.as_str())
            .bind(did)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    // ==================== Credential Repository ====================

    /// Insert a credential.
    pub async fn insert_credential(&self, cred: &CredentialRow) -> Result<(), StoreError> {
        sqlx::query(
            r#"
            INSERT INTO credentials (athlete_id, issuer_did, vc_jwt, vc_hash, status, policy_sha256, tree_sha256, issued_at, expires_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (vc_hash) DO UPDATE SET
                status = EXCLUDED.status,
                revoked_at = EXCLUDED.revoked_at,
                revocation_reason = EXCLUDED.revocation_reason
            "#,
        )
        .bind(cred.athlete_id)
        .bind(&cred.issuer_did)
        .bind(&cred.vc_jwt)
        .bind(&cred.vc_hash)
        .bind(cred.status.as_str())
        .bind(&cred.policy_sha256)
        .bind(&cred.tree_sha256)
        .bind(cred.issued_at)
        .bind(cred.expires_at)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// Get credential by athlete ID.
    pub async fn get_credential_by_athlete(&self, athlete_id: i32) -> Result<Option<CredentialRow>, StoreError> {
        let row = sqlx::query(
            r#"
            SELECT id, athlete_id, issuer_did, vc_jwt, vc_hash, status, policy_sha256, tree_sha256, issued_at, expires_at, revoked_at, revocation_reason
            FROM credentials WHERE athlete_id = $1 AND status != 'Revoked'
            ORDER BY issued_at DESC LIMIT 1
            "#,
        )
        .bind(athlete_id)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| CredentialRow {
            id: r.get("id"),
            athlete_id: r.get("athlete_id"),
            issuer_did: r.get("issuer_did"),
            vc_jwt: r.get("vc_jwt"),
            vc_hash: r.get("vc_hash"),
            status: Lifecycle::parse(&r.get::<String, _>("status")).unwrap_or(Lifecycle::Registered),
            policy_sha256: r.get("policy_sha256"),
            tree_sha256: r.get("tree_sha256"),
            issued_at: r.get("issued_at"),
            expires_at: r.get("expires_at"),
            revoked_at: r.get("revoked_at"),
            revocation_reason: r.get("revocation_reason"),
        }))
    }

    // ==================== Biometric Template Repository ====================

    /// Insert biometric template.
    pub async fn insert_biometric_template(&self, template: &BiometricTemplateRow) -> Result<(), StoreError> {
        sqlx::query(
            r#"
            INSERT INTO biometric_templates (athlete_id, template_hash, embedding_version, modality)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (athlete_id, modality) DO UPDATE SET
                template_hash = EXCLUDED.template_hash,
                embedding_version = EXCLUDED.embedding_version
            "#,
        )
        .bind(template.athlete_id)
        .bind(&template.template_hash)
        .bind(&template.embedding_version)
        .bind(&template.modality)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// Get biometric template by athlete ID.
    pub async fn get_biometric_template(&self, athlete_id: i32, modality: &str) -> Result<Option<BiometricTemplateRow>, StoreError> {
        let row = sqlx::query(
            r#"
            SELECT id, athlete_id, template_hash, embedding_version, modality, created_at
            FROM biometric_templates WHERE athlete_id = $1 AND modality = $2
            "#,
        )
        .bind(athlete_id)
        .bind(modality)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| BiometricTemplateRow {
            id: r.get("id"),
            athlete_id: r.get("athlete_id"),
            template_hash: r.get("template_hash"),
            embedding_version: r.get("embedding_version"),
            modality: r.get("modality"),
            created_at: r.get("created_at"),
        }))
    }

    // ==================== Verification Event Repository ====================

    /// Insert verification event.
    pub async fn insert_verification_event(&self, event: &VerificationEventRow) -> Result<(), StoreError> {
        sqlx::query(
            r#"
            INSERT INTO verification_events (athlete_id, did, verdict, confidence, policy_sha256, tree_sha256, evidence_hash, actor)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            "#,
        )
        .bind(event.athlete_id)
        .bind(&event.did)
        .bind(event.verdict.as_str())
        .bind(event.confidence)
        .bind(&event.policy_sha256)
        .bind(&event.tree_sha256)
        .bind(&event.evidence_hash)
        .bind(&event.actor)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// Get verification events for DID.
    pub async fn get_verification_events(&self, did: &str, limit: i64) -> Result<Vec<VerificationEventRow>, StoreError> {
        let rows = sqlx::query(
            r#"
            SELECT id, athlete_id, did, verdict, confidence, policy_sha256, tree_sha256, evidence_hash, actor, created_at
            FROM verification_events WHERE did = $1 ORDER BY created_at DESC LIMIT $2
            "#,
        )
        .bind(did)
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| VerificationEventRow {
            id: r.get("id"),
            athlete_id: r.get("athlete_id"),
            did: r.get("did"),
            verdict: Verdict::parse(&r.get::<String, _>("verdict")).unwrap_or(Verdict::Amber),
            confidence: r.get("confidence"),
            policy_sha256: r.get("policy_sha256"),
            tree_sha256: r.get("tree_sha256"),
            evidence_hash: r.get("evidence_hash"),
            actor: r.get("actor"),
            created_at: r.get("created_at"),
        }).collect())
    }

    // ==================== VC Log Repository ====================

    /// Insert VC log entry.
    pub async fn insert_vc_log(&self, log: &VcLogRow) -> Result<(), StoreError> {
        sqlx::query(
            r#"
            INSERT INTO vc_logs (sequence_num, prev_hash, entry_hash, timestamp_ns, policy_sha256, action, actor, actor_id, reason, evidence_url, did, payload, ipfs_cid)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            ON CONFLICT (sequence_num) DO NOTHING
            "#,
        )
        .bind(log.sequence_num as i64)
        .bind(&log.prev_hash)
        .bind(&log.entry_hash)
        .bind(log.timestamp_ns as i64)
        .bind(&log.policy_sha256)
        .bind(&log.action)
        .bind(&log.actor)
        .bind(&log.actor_id)
        .bind(&log.reason)
        .bind(&log.evidence_url)
        .bind(&log.did)
        .bind(&log.payload)
        .bind(&log.ipfs_cid)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// Get latest VC log sequence number.
    pub async fn get_latest_vc_log_sequence(&self) -> Result<Option<i64>, StoreError> {
        let row = sqlx::query("SELECT MAX(sequence_num) as max_seq FROM vc_logs")
            .fetch_one(&self.pool)
            .await?;
        Ok(row.get("max_seq"))
    }

    // ==================== Audit Anchor Repository ====================

    /// Insert audit anchor.
    pub async fn insert_audit_anchor(&self, anchor: &AuditAnchorRow) -> Result<(), StoreError> {
        sqlx::query(
            r#"
            INSERT INTO audit_anchors (merkle_root, from_sequence, to_sequence, tx_hash, chain_id, block_number, anchored_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            "#,
        )
        .bind(&anchor.merkle_root)
        .bind(anchor.from_sequence as i64)
        .bind(anchor.to_sequence as i64)
        .bind(&anchor.tx_hash)
        .bind(anchor.chain_id.map(|v| v as i64))
        .bind(anchor.block_number.map(|v| v as i64))
        .bind(anchor.anchored_at)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// Get audit anchors in range.
    pub async fn get_audit_anchors(&self, from_seq: u64, to_seq: u64) -> Result<Vec<AuditAnchorRow>, StoreError> {
        let rows = sqlx::query(
            r#"
            SELECT id, merkle_root, from_sequence, to_sequence, tx_hash, chain_id, block_number, anchored_at, created_at
            FROM audit_anchors WHERE from_sequence >= $1 AND to_sequence <= $2 ORDER BY from_sequence
            "#,
        )
        .bind(from_seq as i64)
        .bind(to_seq as i64)
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| AuditAnchorRow {
            id: r.get("id"),
            merkle_root: r.get("merkle_root"),
            from_sequence: r.get::<i64, _>("from_sequence") as u64,
            to_sequence: r.get::<i64, _>("to_sequence") as u64,
            tx_hash: r.get("tx_hash"),
            chain_id: r.get::<Option<i64>, _>("chain_id").map(|v| v as u64),
            block_number: r.get::<Option<i64>, _>("block_number").map(|v| v as u64),
            anchored_at: r.get("anchored_at"),
            created_at: r.get("created_at"),
        }).collect())
    }

    // ==================== Consent Repository ====================

    /// Insert consent record.
    pub async fn insert_consent(&self, consent: &ConsentRow) -> Result<(), StoreError> {
        sqlx::query(
            r#"
            INSERT INTO consent_records (athlete_id, purpose, policy_version, granted_by)
            VALUES ($1, $2, $3, $4)
            "#,
        )
        .bind(consent.athlete_id)
        .bind(&consent.purpose)
        .bind(&consent.policy_version)
        .bind(&consent.granted_by)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// Get consent for athlete.
    pub async fn get_consent(&self, athlete_id: i32, purpose: &str) -> Result<Option<ConsentRow>, StoreError> {
        let row = sqlx::query(
            r#"
            SELECT id, athlete_id, purpose, policy_version, granted_by, granted_at, withdrawn_at
            FROM consent_records WHERE athlete_id = $1 AND purpose = $2 AND withdrawn_at IS NULL
            "#,
        )
        .bind(athlete_id)
        .bind(purpose)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| ConsentRow {
            id: r.get("id"),
            athlete_id: r.get("athlete_id"),
            purpose: r.get("purpose"),
            policy_version: r.get("policy_version"),
            granted_by: r.get("granted_by"),
            granted_at: r.get("granted_at"),
            withdrawn_at: r.get("withdrawn_at"),
        }))
    }

    // ==================== School/User Repository ====================

    /// Get school by ZIMSEC code.
    pub async fn get_school_by_zimsec(&self, zimsec_code: &str) -> Result<Option<SchoolRow>, StoreError> {
        let row = sqlx::query(
            "SELECT id, name, province, zimsec_code, created_at FROM schools WHERE zimsec_code = $1",
        )
        .bind(zimsec_code)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| SchoolRow {
            id: r.get("id"),
            name: r.get("name"),
            province: r.get("province"),
            zimsec_code: r.get("zimsec_code"),
            created_at: r.get("created_at"),
        }))
    }

    /// Get user by DID.
    pub async fn get_user_by_did(&self, did: &str) -> Result<Option<UserRow>, StoreError> {
        let row = sqlx::query(
            r#"
            SELECT id, did, role_id, school_id, display_name, email, status, created_at
            FROM users WHERE did = $1
            "#,
        )
        .bind(did)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| UserRow {
            id: r.get("id"),
            did: r.get("did"),
            role_id: r.get("role_id"),
            school_id: r.get("school_id"),
            display_name: r.get("display_name"),
            email: r.get("email"),
            status: r.get("status"),
            created_at: r.get("created_at"),
        }))
    }

    /// Get role by name.
    pub async fn get_role_by_name(&self, name: &str) -> Result<Option<RoleRow>, StoreError> {
        let row = sqlx::query(
            "SELECT id, name, description, created_at FROM roles WHERE name = $1",
        )
        .bind(name)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| RoleRow {
            id: r.get("id"),
            name: r.get("name"),
            description: r.get("description"),
            created_at: r.get("created_at"),
        }))
    }
}

/// Athlete database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AthleteRow {
    pub id: i32,
    pub did: String,
    pub name: String,
    pub dob: chrono::NaiveDate,
    pub gender: Option<String>,
    pub school_id: Option<i32>,
    pub sport: Option<String>,
    pub ipfs_hash: Option<String>,
    pub selfie_ipfs_hash: Option<String>,
    pub biometric_hash: Option<String>,
    pub status: Lifecycle,
    pub nft_token_id: Option<String>,
    pub nft_metadata_uri: Option<String>,
    pub registered_at: DateTime<Utc>,
}

/// Credential database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CredentialRow {
    pub id: i64,
    pub athlete_id: i32,
    pub issuer_did: String,
    pub vc_jwt: Option<String>,
    pub vc_hash: String,
    pub status: Lifecycle,
    pub policy_sha256: Option<String>,
    pub tree_sha256: Option<String>,
    pub issued_at: DateTime<Utc>,
    pub expires_at: Option<DateTime<Utc>>,
    pub revoked_at: Option<DateTime<Utc>>,
    pub revocation_reason: Option<String>,
}

/// Biometric template database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BiometricTemplateRow {
    pub id: i64,
    pub athlete_id: i32,
    pub template_hash: String,
    pub embedding_version: String,
    pub modality: String,
    pub created_at: DateTime<Utc>,
}

/// Verification event database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerificationEventRow {
    pub id: i64,
    pub athlete_id: Option<i32>,
    pub did: String,
    pub verdict: Verdict,
    pub confidence: Option<f64>,
    pub policy_sha256: String,
    pub tree_sha256: String,
    pub evidence_hash: String,
    pub actor: Option<String>,
    pub created_at: DateTime<Utc>,
}

/// VC log database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VcLogRow {
    pub sequence_num: u64,
    pub prev_hash: String,
    pub entry_hash: String,
    pub timestamp_ns: u64,
    pub policy_sha256: Option<String>,
    pub action: String,
    pub actor: Option<String>,
    pub actor_id: Option<String>,
    pub reason: Option<String>,
    pub evidence_url: Option<String>,
    pub did: Option<String>,
    pub payload: Option<serde_json::Value>,
    pub ipfs_cid: Option<String>,
}

/// Audit anchor database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditAnchorRow {
    pub id: i64,
    pub merkle_root: String,
    pub from_sequence: u64,
    pub to_sequence: u64,
    pub tx_hash: Option<String>,
    pub chain_id: Option<u64>,
    pub block_number: Option<u64>,
    pub anchored_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

/// Consent record database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConsentRow {
    pub id: i64,
    pub athlete_id: i32,
    pub purpose: String,
    pub policy_version: String,
    pub granted_by: Option<String>,
    pub granted_at: DateTime<Utc>,
    pub withdrawn_at: Option<DateTime<Utc>>,
}

/// School database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SchoolRow {
    pub id: i32,
    pub name: String,
    pub province: Option<String>,
    pub zimsec_code: String,
    pub created_at: DateTime<Utc>,
}

/// User database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserRow {
    pub id: i64,
    pub did: String,
    pub role_id: Option<i16>,
    pub school_id: Option<i32>,
    pub display_name: String,
    pub email: Option<String>,
    pub status: String,
    pub created_at: DateTime<Utc>,
}

/// Role database row.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RoleRow {
    pub id: i16,
    pub name: String,
    pub description: Option<String>,
    pub created_at: DateTime<Utc>,
}

/// Repository trait for DECIDE operations.
#[async_trait]
pub trait DecideRepository: Send + Sync {
    async fn get_athlete_for_decision(&self, did: &str) -> Result<Option<DecideAthlete>, StoreError>;
    async fn get_biometric_for_dedup(&self, athlete_id: i32) -> Result<Vec<BiometricTemplateRow>, StoreError>;
    async fn record_decision(&self, output: &DecideOutput) -> Result<(), StoreError>;
}

/// Athlete data needed for DECIDE.
#[derive(Debug, Clone)]
pub struct DecideAthlete {
    pub id: i32,
    pub did: String,
    pub name: String,
    pub dob: chrono::NaiveDate,
    pub status: Lifecycle,
    pub biometric_hash: Option<String>,
    pub biometric_templates: Vec<BiometricTemplateRow>,
    pub credentials: Vec<CredentialRow>,
    pub consent: Vec<ConsentRow>,
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::PgPool;

    // Integration tests would require a running database
    // These are compile-time checks

    #[test]
    fn test_athlete_row_serialization() {
        let athlete = AthleteRow {
            id: 1,
            did: "did:key:test".to_string(),
            name: "Test Athlete".to_string(),
            dob: chrono::NaiveDate::from_ymd_opt(2010, 1, 1).unwrap(),
            gender: Some("M".to_string()),
            school_id: Some(1),
            sport: Some("Athletics".to_string()),
            ipfs_hash: None,
            selfie_ipfs_hash: None,
            biometric_hash: Some("abc123".to_string()),
            status: Lifecycle::Active,
            nft_token_id: None,
            nft_metadata_uri: None,
            registered_at: Utc::now(),
        };
        let json = serde_json::to_string(&athlete).unwrap();
        assert!(json.contains("Test Athlete"));
    }
}