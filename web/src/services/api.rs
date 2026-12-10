// API Service
use leptos::*;
use leptos::prelude::*;
use crate::types::*;
use gloo_net::http::Request;
use wasm_bindgen::JsValue;

const API_BASE: &str = option_env!("API_BASE").unwrap_or("/api");

pub async fn verify_athlete(did: &str) -> Result<VerificationResult, ApiError> {
    let url = format!("{}/verify/{}", API_BASE, did);
    let response = Request::get(&url)
        .send()
        .await
        .map_err(|e| ApiError { code: "NETWORK_ERROR".into(), message: e.to_string(), details: None })?;
    
    if response.ok() {
        response.json::<VerificationResult>().await
            .map_err(|e| ApiError { code: "PARSE_ERROR".into(), message: e.to_string(), details: None })
    } else {
        let error: ApiError = response.json().await.unwrap_or(ApiError {
            code: "UNKNOWN".into(),
            message: "Verification failed".into(),
            details: None,
        });
        Err(error)
    }
}

pub async fn register_athlete(request: RegisterRequest) -> Result<RegisterResponse, ApiError> {
    let url = format!("{}/register", API_BASE);
    let response = Request::post(&url)
        .json(&request)
        .map_err(|e| ApiError { code: "SERIALIZE_ERROR".into(), message: e.to_string(), details: None })?
        .send()
        .await
        .map_err(|e| ApiError { code: "NETWORK_ERROR".into(), message: e.to_string(), details: None })?;
    
    if response.ok() {
        response.json::<RegisterResponse>().await
            .map_err(|e| ApiError { code: "PARSE_ERROR".into(), message: e.to_string(), details: None })
    } else {
        let error: ApiError = response.json().await.unwrap_or(ApiError {
            code: "UNKNOWN".into(),
            message: "Registration failed".into(),
            details: None,
        });
        Err(error)
    }
}

pub async fn get_athletes() -> Result<Vec<AthleteSummary>, ApiError> {
    let url = format!("{}/athletes", API_BASE);
    let response = Request::get(&url)
        .send()
        .await
        .map_err(|e| ApiError { code: "NETWORK_ERROR".into(), message: e.to_string(), details: None })?;
    
    if response.ok() {
        response.json::<Vec<AthleteSummary>>().await
            .map_err(|e| ApiError { code: "PARSE_ERROR".into(), message: e.to_string(), details: None })
    } else {
        let error: ApiError = response.json().await.unwrap_or(ApiError {
            code: "UNKNOWN".into(),
            message: "Failed to fetch athletes".into(),
            details: None,
        });
        Err(error)
    }
}

pub async fn get_dashboard_stats() -> Result<DashboardStats, ApiError> {
    let url = format!("{}/dashboard/stats", API_BASE);
    let response = Request::get(&url)
        .send()
        .await
        .map_err(|e| ApiError { code: "NETWORK_ERROR".into(), message: e.to_string(), details: None })?;
    
    if response.ok() {
        response.json::<DashboardStats>().await
            .map_err(|e| ApiError { code: "PARSE_ERROR".into(), message: e.to_string(), details: None })
    } else {
        let error: ApiError = response.json().await.unwrap_or(ApiError {
            code: "UNKNOWN".into(),
            message: "Failed to fetch stats".into(),
            details: None,
        });
        Err(error)
    }
}

pub async fn get_fraud_alerts() -> Result<Vec<FraudAlert>, ApiError> {
    let url = format!("{}/fraud-alerts", API_BASE);
    let response = Request::get(&url)
        .send()
        .await
        .map_err(|e| ApiError { code: "NETWORK_ERROR".into(), message: e.to_string(), details: None })?;
    
    if response.ok() {
        response.json::<Vec<FraudAlert>>().await
            .map_err(|e| ApiError { code: "PARSE_ERROR".into(), message: e.to_string(), details: None })
    } else {
        let error: ApiError = response.json().await.unwrap_or(ApiError {
            code: "UNKNOWN".into(),
            message: "Failed to fetch alerts".into(),
            details: None,
        });
        Err(error)
    }
}

pub async fn get_schools() -> Result<Vec<School>, ApiError> {
    let url = format!("{}/schools", API_BASE);
    let response = Request::get(&url)
        .send()
        .await
        .map_err(|e| ApiError { code: "NETWORK_ERROR".into(), message: e.to_string(), details: None })?;
    
    if response.ok() {
        response.json::<Vec<School>>().await
            .map_err(|e| ApiError { code: "PARSE_ERROR".into(), message: e.to_string(), details: None })
    } else {
        let error: ApiError = response.json().await.unwrap_or(ApiError {
            code: "UNKNOWN".into(),
            message: "Failed to fetch schools".into(),
            details: None,
        });
        Err(error)
    }
}