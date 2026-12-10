//! Blockchain integration for AgeTrust.
//!
//! Provides adapters for different blockchain backends:
//! - Demo/In-memory adapter for testing
//! - Alloy adapter for Ethereum-compatible chains
//! - RPC port trait for abstracting blockchain operations

use agetrust_crypto::{sha256_hex, VerifyingKeyWrapper};
use agetrust_eventlog::{Event, MerkleAnchor};
use agetrust_ontology::Verdict;
use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use thiserror::Error;

/// Errors for chain operations.
#[derive(Debug, Error)]
pub enum ChainError {
    #[error("RPC error: {0}")]
    Rpc(String),
    #[error("Transaction failed: {0}")]
    TxFailed(String),
    #[error("Contract error: {0}")]
    Contract(String),
    #[error("Not found: {0}")]
    NotFound(String),
    #[error("Invalid input: {0}")]
    InvalidInput(String),
}

/// Trait for blockchain RPC operations.
#[async_trait]
pub trait RpcPort: Send + Sync {
    /// Mint a soulbound NFT for an athlete credential.
    async fn mint_credential(
        &self,
        athlete_did: &str,
        token_id: &str,
        metadata_uri: &str,
    ) -> Result<String, ChainError>;

    /// Revoke a credential NFT.
    async fn revoke_credential(&self, token_id: &str) -> Result<String, ChainError>;

    /// Get the status of a credential NFT.
    async fn get_credential_status(&self, token_id: &str) -> Result<CredentialStatus, ChainError>;

    /// Anchor a Merkle root on-chain.
    async fn anchor_merkle_root(&self, merkle_root: &str) -> Result<String, ChainError>;

    /// Get the latest anchored Merkle root.
    async fn get_latest_anchor(&self) -> Result<Option<OnChainAnchor>, ChainError>;

    /// Verify a credential's on-chain status matches off-chain.
    async fn verify_credential(&self, token_id: &str, expected_did: &str) -> Result<bool, ChainError>;
}

/// Status of a credential on-chain.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum CredentialStatus {
    Pending,
    Minted,
    Revoked,
    Failed,
}

/// On-chain anchor record.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OnChainAnchor {
    pub merkle_root: String,
    pub from_sequence: u64,
    pub to_sequence: u64,
    pub tx_hash: String,
    pub block_number: u64,
    pub timestamp_ns: u64,
}

/// Demo in-memory RPC adapter for testing.
pub struct DemoRpcAdapter {
    mints: HashMap<String, DemoMint>,
    anchors: Vec<OnChainAnchor>,
}

#[derive(Debug, Clone)]
struct DemoMint {
    token_id: String,
    athlete_did: String,
    metadata_uri: String,
    status: CredentialStatus,
    tx_hash: String,
}

impl DemoRpcAdapter {
    pub fn new() -> Self {
        Self {
            mints: HashMap::new(),
            anchors: Vec::new(),
        }
    }
}

#[async_trait]
impl RpcPort for DemoRpcAdapter {
    async fn mint_credential(
        &self,
        athlete_did: &str,
        token_id: &str,
        metadata_uri: &str,
    ) -> Result<String, ChainError> {
        let tx_hash = format!("0x{:x}", rand::random::<u64>());
        // In real impl, would send tx and wait for receipt
        Ok(tx_hash)
    }

    async fn revoke_credential(&self, token_id: &str) -> Result<String, ChainError> {
        let tx_hash = format!("0x{:x}", rand::random::<u64>());
        Ok(tx_hash)
    }

    async fn get_credential_status(&self, token_id: &str) -> Result<CredentialStatus, ChainError> {
        Ok(CredentialStatus::Minted)
    }

    async fn anchor_merkle_root(&self, merkle_root: &str) -> Result<String, ChainError> {
        let tx_hash = format!("0x{:x}", rand::random::<u64>());
        let anchor = OnChainAnchor {
            merkle_root: merkle_root.to_string(),
            from_sequence: 0,
            to_sequence: 0,
            tx_hash: tx_hash.clone(),
            block_number: rand::random::<u64>() % 1000000,
            timestamp_ns: std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos() as u64,
        };
        // In real impl, would store this
        Ok(tx_hash)
    }

    async fn get_latest_anchor(&self) -> Result<Option<OnChainAnchor>, ChainError> {
        Ok(None)
    }

    async fn verify_credential(&self, token_id: &str, expected_did: &str) -> Result<bool, ChainError> {
        Ok(true)
    }
}

/// Alloy-based Ethereum RPC adapter (for production).
#[cfg(feature = "alloy")]
pub mod alloy_adapter {
    use super::*;
    use alloy::{
        network::EthereumWallet,
        primitives::{Address, Bytes, U256},
        providers::{Provider, ProviderBuilder},
        signers::local::PrivateKeySigner,
        sol,
        transports::http::reqwest::Client,
    };
    use std::str::FromStr;

    sol! {
        #[allow(missing_docs)]
        #[sol(rpc)]
        contract TeamCardNFT {
            function mintCredential(address to, string calldata tokenId, string calldata metadataUri) external returns (uint256);
            function revokeCredential(uint256 tokenId) external;
            function getCredentialStatus(uint256 tokenId) external view returns (uint8);
            function anchorMerkleRoot(bytes32 merkleRoot) external returns (bytes32);
            function getLatestAnchor() external view returns (bytes32 merkleRoot, uint256 fromSeq, uint256 toSeq, uint256 timestamp);
            function verifyCredential(uint256 tokenId, string calldata expectedDid) external view returns (bool);
        }
    }

    pub struct AlloyRpcAdapter {
        provider: alloy::providers::RootProvider<alloy::transports::http::Http<Client>>,
        contract_address: Address,
        wallet: EthereumWallet,
    }

    impl AlloyRpcAdapter {
        pub async fn new(rpc_url: &str, contract_address: &str, private_key: &str) -> Result<Self, ChainError> {
            let provider = ProviderBuilder::new()
                .on_http(rpc_url.parse().map_err(|e| ChainError::Rpc(e.to_string()))?);
            
            let signer: PrivateKeySigner = private_key.parse().map_err(|e| ChainError::Rpc(e.to_string()))?;
            let wallet = EthereumWallet::from(signer);
            
            let contract_address = Address::from_str(contract_address)
                .map_err(|e| ChainError::InvalidInput(e.to_string()))?;

            Ok(Self {
                provider,
                contract_address,
                wallet,
            })
        }
    }

    #[async_trait]
    impl RpcPort for AlloyRpcAdapter {
        async fn mint_credential(
            &self,
            athlete_did: &str,
            token_id: &str,
            metadata_uri: &str,
        ) -> Result<String, ChainError> {
            let contract = TeamCardNFT::new(self.contract_address, self.provider.clone());
            
            // Convert DID to address (simplified)
            let to_address = Address::from_str(&athlete_did.replace("did:ethr:", ""))
                .map_err(|e| ChainError::InvalidInput(e.to_string()))?;

            let call = contract.mintCredential(to_address, token_id.to_string(), metadata_uri.to_string());
            let tx = call.send().await.map_err(|e| ChainError::TxFailed(e.to_string()))?;
            let receipt = tx.get_receipt().await.map_err(|e| ChainError::TxFailed(e.to_string()))?;
            
            Ok(format!("0x{}", hex::encode(receipt.transaction_hash.as_slice())))
        }

        async fn revoke_credential(&self, token_id: &str) -> Result<String, ChainError> {
            let contract = TeamCardNFT::new(self.contract_address, self.provider.clone());
            let token_id_u256 = U256::from_str_radix(token_id.trim_start_matches("0x"), 16)
                .map_err(|e| ChainError::InvalidInput(e.to_string()))?;
            
            let call = contract.revokeCredential(token_id_u256);
            let tx = call.send().await.map_err(|e| ChainError::TxFailed(e.to_string()))?;
            let receipt = tx.get_receipt().await.map_err(|e| ChainError::TxFailed(e.to_string()))?;
            
            Ok(format!("0x{}", hex::encode(receipt.transaction_hash.as_slice())))
        }

        async fn get_credential_status(&self, token_id: &str) -> Result<CredentialStatus, ChainError> {
            let contract = TeamCardNFT::new(self.contract_address, self.provider.clone());
            let token_id_u256 = U256::from_str_radix(token_id.trim_start_matches("0x"), 16)
                .map_err(|e| ChainError::InvalidInput(e.to_string()))?;
            
            let status = contract.getCredentialStatus(token_id_u256)
                .call()
                .await
                .map_err(|e| ChainError::Contract(e.to_string()))?;
            
            match status._0 {
                0 => Ok(CredentialStatus::Pending),
                1 => Ok(CredentialStatus::Minted),
                2 => Ok(CredentialStatus::Revoked),
                3 => Ok(CredentialStatus::Failed),
                _ => Ok(CredentialStatus::Failed),
            }
        }

        async fn anchor_merkle_root(&self, merkle_root: &str) -> Result<String, ChainError> {
            let contract = TeamCardNFT::new(self.contract_address, self.provider.clone());
            let root_bytes = alloy::primitives::FixedBytes::<32>::from_str(merkle_root)
                .map_err(|e| ChainError::InvalidInput(e.to_string()))?;
            
            let call = contract.anchorMerkleRoot(root_bytes);
            let tx = call.send().await.map_err(|e| ChainError::TxFailed(e.to_string()))?;
            let receipt = tx.get_receipt().await.map_err(|e| ChainError::TxFailed(e.to_string()))?;
            
            Ok(format!("0x{}", hex::encode(receipt.transaction_hash.as_slice())))
        }

        async fn get_latest_anchor(&self) -> Result<Option<OnChainAnchor>, ChainError> {
            let contract = TeamCardNFT::new(self.contract_address, self.provider.clone());
            let result = contract.getLatestAnchor()
                .call()
                .await
                .map_err(|e| ChainError::Contract(e.to_string()))?;
            
            if result.merkleRoot == alloy::primitives::FixedBytes::<32>::ZERO {
                return Ok(None);
            }
            
            Ok(Some(OnChainAnchor {
                merkle_root: format!("0x{}", hex::encode(result.merkleRoot.as_slice())),
                from_sequence: result.fromSeq.to::<u64>(),
                to_sequence: result.toSeq.to::<u64>(),
                tx_hash: "0x".to_string(), // Would need event log to get actual tx
                block_number: 0,
                timestamp_ns: result.timestamp.to::<u64>() * 1_000_000_000,
            }))
        }

        async fn verify_credential(&self, token_id: &str, expected_did: &str) -> Result<bool, ChainError> {
            let contract = TeamCardNFT::new(self.contract_address, self.provider.clone());
            let token_id_u256 = U256::from_str_radix(token_id.trim_start_matches("0x"), 16)
                .map_err(|e| ChainError::InvalidInput(e.to_string()))?;
            
            let result = contract.verifyCredential(token_id_u256, expected_did.to_string())
                .call()
                .await
                .map_err(|e| ChainError::Contract(e.to_string()))?;
            
            Ok(result._0)
        }
    }
}

/// Factory for creating RPC adapters.
pub fn create_rpc_adapter(adapter_type: &str) -> Result<Box<dyn RpcPort>, ChainError> {
    match adapter_type {
        "demo" => Ok(Box::new(DemoRpcAdapter::new())),
        #[cfg(feature = "alloy")]
        "alloy" => {
            // Would read from env/config
            Err(ChainError::InvalidInput("Alloy adapter requires runtime config".into()))
        }
        _ => Err(ChainError::InvalidInput(format!("Unknown adapter: {}", adapter_type))),
    }
}

/// Chain service that coordinates on-chain operations.
pub struct ChainService {
    rpc: Box<dyn RpcPort>,
}

impl ChainService {
    pub fn new(rpc: Box<dyn RpcPort>) -> Self {
        Self { rpc }
    }

    /// Mint a credential NFT for an athlete.
    pub async fn mint_credential(
        &self,
        athlete_did: &str,
        token_id: &str,
        metadata_uri: &str,
    ) -> Result<String, ChainError> {
        self.rpc.mint_credential(athlete_did, token_id, metadata_uri).await
    }

    /// Revoke a credential NFT.
    pub async fn revoke_credential(&self, token_id: &str) -> Result<String, ChainError> {
        self.rpc.revoke_credential(token_id).await
    }

    /// Anchor the current event log Merkle root.
    pub async fn anchor_event_log(&self, anchor: &MerkleAnchor) -> Result<String, ChainError> {
        self.rpc.anchor_merkle_root(&anchor.merkle_root).await
    }

    /// Verify a credential's on-chain status.
    pub async fn verify_credential(&self, token_id: &str, expected_did: &str) -> Result<bool, ChainError> {
        self.rpc.verify_credential(token_id, expected_did).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_demo_adapter_mint() {
        let adapter = DemoRpcAdapter::new();
        let tx_hash = adapter.mint_credential("did:key:test", "token1", "ipfs://meta").await.unwrap();
        assert!(tx_hash.starts_with("0x"));
    }

    #[tokio::test]
    async fn test_demo_adapter_anchor() {
        let adapter = DemoRpcAdapter::new();
        let tx_hash = adapter.anchor_merkle_root("abc123").await.unwrap();
        assert!(tx_hash.starts_with("0x"));
    }

    #[tokio::test]
    async fn test_chain_service() {
        let adapter = DemoRpcAdapter::new();
        let service = ChainService::new(Box::new(adapter));
        
        let tx_hash = service.mint_credential("did:key:test", "token1", "ipfs://meta").await.unwrap();
        assert!(tx_hash.starts_with("0x"));
    }
}