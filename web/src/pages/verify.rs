// Verify Page
use leptos::*;
use leptos_router::*;
use crate::components::*;
use crate::services::api::{verify_athlete, get_cached_verification};
use crate::services::offline::{cache_verification_result, get_cached_verification as offline_get_cached};
use crate::types::*;
use crate::utils::*;

#[component]
pub fn VerifyPage() -> impl IntoView {
    let params = use_params_map();
    let navigate = use_navigate();
    
    let (did_input, set_did_input) = create_signal(String::new());
    let (result, set_result) = create_signal::<Option<VerificationResult>>(None);
    let (loading, set_loading) = create_signal(false);
    let (error, set_error) = create_signal::<Option<String>>(None);
    let (is_online, set_is_online) = create_signal(true);
    
    // Check online status
    create_effect(move |_| {
        let window = window().unwrap();
        set_is_online(window.navigator().on_line());
    });
    
    // Get DID from URL params
    let did_from_url = move || {
        params.with(|p| p.get("did").cloned()).unwrap_or_default()
    };
    
    // Auto-verify if DID in URL
    create_effect(move |_| {
        let did = did_from_url();
        if !did.is_empty() && did != did_input.get() {
            set_did_input(did.clone());
            verify_did(did);
        }
    });
    
    let verify_did = move |did: String| {
        let did = did.trim().to_string();
        if did.is_empty() {
            set_error(Some("Please enter a DID".into()));
            return;
        }
        
        set_loading(true);
        set_error(None);
        
        // Try cache first if offline
        if !is_online.get() {
            let cached = offline_get_cached(&did);
            if let Some(cached_result) = cached {
                let mut stale_result = cached_result.clone();
                stale_result.stale = true;
                stale_result.stale_age_seconds = (chrono::Utc::now() - cached_result.timestamp).num_seconds() as u64;
                set_result(Some(stale_result));
                set_loading(false);
                return;
            }
        }
        
        // Online verification
        spawn_local(async move {
            match verify_athlete(&did).await {
                Ok(verification) => {
                    set_result(Some(verification.clone()));
                    // Cache for offline use
                    let _ = cache_verification_result(&verification).await;
                    set_loading(false);
                }
                Err(e) => {
                    // Try cache on error
                    let cached = offline_get_cached(&did).await;
                    if let Some(cached_result) = cached {
                        let mut stale_result = cached_result.clone();
                        stale_result.stale = true;
                        stale_result.stale_age_seconds = (chrono::Utc::now() - cached_result.timestamp).num_seconds() as u64;
                        set_result(Some(stale_result));
                    } else {
                        set_error(Some(e.message));
                    }
                    set_loading(false);
                }
            }
        });
    };
    
    let handle_submit = move |ev: leptos::ev::SubmitEvent| {
        ev.prevent_default();
        verify_did(did_input.get());
    };
    
    let handle_reverify = move |_| {
        verify_did(did_input.get());
    };
    
    view! {
        <div class="max-w-3xl mx-auto px-4 py-8">
            <div class="mb-8">
                <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Verify Athlete</h1>
                <p class="text-gray-600 dark:text-gray-300">
                    Enter a DID or scan a team card QR code to verify eligibility
                </p>
            </div>
            
            <!-- Verification Form -->
            <form on:submit=handle_submit class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
                <div class="mb-4">
                    <label for="did-input" class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                        Athlete DID
                    </label>
                    <div class="relative">
                        <input
                            id="did-input"
                            type="text"
                            value=did_input
                            on:input=move |ev| set_did_input(event_target_value(&ev))
                            placeholder="did:key:z6Mk... or paste from QR"
                            class="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                            autocomplete="off"
                        />
                        <button
                            type="button"
                            class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            on:click=move |_| {
                                // TODO: Implement QR scan
                                set_error(Some("QR scanning not yet implemented. Paste DID manually.".into()));
                            }
                            aria-label="Scan QR code"
                        >
                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                            </svg>
                        </button>
                    </div>
                </div>
                
                <button
                    type="submit"
                    disabled=loading.get() || did_input.get().trim().is_empty()
                    class="w-full py-3 px-6 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                >
                    {move || if loading.get() {
                        view! {
                            <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            <span>Verifying...</span>
                        }
                    } else {
                        view! {
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                            <span>Verify</span>
                        }
                    }}
                </button>
            </form>
            
            <!-- Error Banner -->
            <ErrorBanner message=error on_dismiss=move |_| set_error(None) />
            
            <!-- Result Card -->
            <VerificationCard result=result on_reverify=handle_reverify />
            
            <!-- Offline Notice -->
            {move || if !is_online.get() && result.get().is_none() {
                view! {
                    <div class="mt-8 p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-xl">
                        <div class="flex items-center space-x-3">
                            <svg class="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                            </svg>
                            <div>
                                <h3 class="font-medium text-yellow-800 dark:text-yellow-200">Offline Mode</h3>
                                <p class="text-sm text-yellow-700 dark:text-yellow-300">
                                    No cached verification for this DID. Connect to verify.
                                </p>
                            </div>
                        </div>
                    </div>
                }
            } else {
                view! { <div></div> }
            }}
            
            <!-- Quick Actions -->
            <div class="mt-8 grid grid-cols-2 gap-4">
                <A href="/register" class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center hover:border-blue-300 dark:hover:border-blue-600 transition-colors">
                    <svg class="w-8 h-8 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
                    </svg>
                    <h3 class="font-medium text-gray-900 dark:text-white">Register Athlete</h3>
                    <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Enroll a new athlete</p>
                </A>
                <A href="/dashboard" class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center hover:border-blue-300 dark:hover:border-blue-600 transition-colors">
                    <svg class="w-8 h-8 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                    </svg>
                    <h3 class="font-medium text-gray-900 dark:text-white">Dashboard</h3>
                    <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">View statistics</p>
                </A>
            </div>
        </div>
    }
}