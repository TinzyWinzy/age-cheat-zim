// Settings Page
use leptos::*;
use crate::services::storage::*;
use crate::utils::*;

#[component]
pub fn SettingsPage() -> impl IntoView {
    let (theme, set_theme_signal) = create_signal(get_theme());
    let (offline_mode, set_offline_mode_signal) = create_signal(get_offline_mode());
    let (auto_verify, set_auto_verify_signal) = create_signal(get_auto_verify());
    
    let handle_theme_change = move |new_theme: Theme| {
        set_theme_signal(new_theme);
        set_theme(new_theme);
    };
    
    let handle_offline_mode = move |enabled: bool| {
        set_offline_mode_signal(enabled);
        set_offline_mode(enabled);
    };
    
    let handle_auto_verify = move |enabled: bool| {
        set_auto_verify_signal(enabled);
        set_auto_verify(enabled);
    };
    
    let handle_clear_cache = move |_| {
        // Clear IndexedDB cache
        if let Some(window) = web_sys::window() {
            if let Ok(Some(indexed_db)) = window.indexed_db() {
                let _ = indexed_db.delete_database("agetrust-offline");
            }
        }
        // Clear localStorage
        let _ = remove_local_storage("agetrust.last_sync");
        web_sys::console::log_1(&"Cache cleared".into());
    };
    
    view! {
        <div class="max-w-3xl mx-auto px-4 py-8">
            <div class="mb-8">
                <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Settings</h1>
                <p class="text-gray-600 dark:text-gray-300">Customize your AgeTrust experience</p>
            </div>
            
            <!-- Appearance -->
            <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
                <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center space-x-2">
                    <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17a.002.002 0 01-.002-.002L7 17z"/>
                    </svg>
                    <span>Appearance</span>
                </h2>
                
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">Theme</label>
                        <div class="grid grid-cols-3 gap-3">
                            {[
                                (Theme::Light, "Light", "☀️"),
                                (Theme::Dark, "Dark", "🌙"),
                                (Theme::System, "System", "💻"),
                            ].into_iter().map(|(t, label, icon)| {
                                let is_selected = theme.get() == t;
                                view! {
                                    <button
                                        type="button"
                                        on:click=move |_| handle_theme_change(t)
                                        class=format!(
                                            "p-4 rounded-lg border-2 text-left transition-all {}",
                                            if is_selected {
                                                "border-blue-500 bg-blue-50 dark:bg-blue-900/30"
                                            } else {
                                                "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"
                                            }
                                        }
                                    >
                                        <div class="text-2xl mb-1">{icon}</div>
                                        <div class="font-medium text-gray-900 dark:text-white">{label}</div>
                                    </button>
                                }
                            }).collect_view()}
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Verification -->
            <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
                <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center space-x-2">
                    <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    <span>Verification</span>
                </h2>
                
                <div class="space-y-4">
                    <div class="flex items-center justify-between">
                        <div>
                            <p class="font-medium text-gray-900 dark:text-white">Auto-verify on DID paste</p>
                            <p class="text-sm text-gray-500 dark:text-gray-400">Automatically verify when a DID is pasted or scanned</p>
                        </div>
                        <label class="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked=auto_verify
                                on:change=move |ev| handle_auto_verify(event_target_checked(&ev))
                                class="sr-only peer"
                            />
                            <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                    </div>
                    
                    <div class="flex items-center justify-between">
                        <div>
                            <p class="font-medium text-gray-900 dark:text-white">Offline mode indicator</p>
                            <p class="text-sm text-gray-500 dark:text-gray-400">Show banner when offline (always enabled for PWA)</p>
                        </div>
                        <span class="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 text-xs font-medium rounded-full">Always On</span>
                    </div>
                </div>
            </div>
            
            <!-- Data & Privacy -->
            <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
                <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center space-x-2">
                    <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                    </svg>
                    <span>Data & Privacy</span>
                </h2>
                
                <div class="space-y-4">
                    <div class="flex items-center justify-between">
                        <div>
                            <p class="font-medium text-gray-900 dark:text-white">Local verification cache</p>
                            <p class="text-sm text-gray-500 dark:text-gray-400">Encrypted IndexedDB storage for offline verification</p>
                        </div>
                        <span class="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 text-xs font-medium rounded-full">Enabled</span>
                    </div>
                    
                    <div class="flex items-center justify-between">
                        <div>
                            <p class="font-medium text-gray-900 dark:text-white">Analytics & telemetry</p>
                            <p class="text-sm text-gray-500 dark:text-gray-400">Anonymous usage statistics (disabled by default)</p>
                        </div>
                        <span class="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-xs font-medium rounded-full">Disabled</span>
                    </div>
                    
                    <button
                        type="button"
                        on:click=handle_clear_cache
                        class="w-full px-4 py-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg font-medium hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors flex items-center justify-center space-x-2"
                    >
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                        <span>Clear Local Cache</span>
                    </button>
                </div>
            </div>
            
            <!-- About -->
            <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">About</h2>
                <div class="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <p><span class="font-medium text-gray-900 dark:text-white">Version:</span> 1.0.0</p>
                    <p><span class="font-medium text-gray-900 dark:text-white">Build:</span> Stage 2 — Rust + Leptos PWA</p>
                    <p><span class="font-medium text-gray-900 dark:text-white">Ontology:</span> ATO v1.0.0</p>
                    <p><span class="font-medium text-gray-900 dark:text-white">Policy:</span> agetrust-default v1.0.0</p>
                    <p><span class="font-medium text-gray-900 dark:text-white">Tree:</span> age-eligibility v1.0.0</p>
                    <p><span class="font-medium text-gray-900 dark:text-white">Model:</span> facenet-512 v1.0.0</p>
                </div>
            </div>
        </div>
    }
}