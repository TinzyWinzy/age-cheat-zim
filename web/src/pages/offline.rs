// Offline Page
use leptos::*;
use crate::services::offline::get_cached_athletes;
use crate::types::*;
use crate::utils::*;

#[component]
pub fn OfflinePage() -> impl IntoView {
    let (cached_athletes, set_cached_athletes) = create_signal(Vec::<AthleteSummary>::new());
    let (last_sync, set_last_sync) = create_signal::<Option<String>>(None);
    
    // Load cached data on mount
    create_effect(move |_| {
        spawn_local(async move {
            let athletes = get_cached_athletes().await;
            set_cached_athletes(athletes);
        });
        
        // Get last sync time from localStorage
        if let Some(sync) = crate::services::storage::get_local_storage("agetrust.last_sync") {
            set_last_sync(Some(sync));
        }
    });
    
    view! {
        <div class="max-w-3xl mx-auto px-4 py-8 text-center">
            <div class="mb-8">
                <div class="w-24 h-24 mx-auto mb-6 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                    <svg class="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"/>
                    </svg>
                </div>
                <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">You're Offline</h1>
                <p class="text-gray-600 dark:text-gray-300 mb-6 max-w-md mx-auto">
                    No internet connection detected. You can still verify athletes using cached data.
                </p>
                
                {last_sync.get().map(|sync| view! {
                    <p class="text-sm text-gray-500 dark:text-gray-400">
                        Last synced: {sync}
                    </p>
                })}
            </div>
            
            <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 text-left">
                <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <svg class="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"/>
                    </svg>
                    <span>Cached Athletes ({cached_athletes.len()})</span>
                </h2>
                
                {move || if cached_athletes.get().is_empty() {
                    view! {
                        <div class="text-center py-8">
                            <svg class="w-12 h-12 mx-auto text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                            </svg>
                            <p class="text-gray-500 dark:text-gray-400">No cached athletes available</p>
                            <p class="text-sm text-gray-400 dark:text-gray-500 mt-1">Connect to the internet to sync data</p>
                        </div>
                    }
                } else {
                    view! {
                        <div class="space-y-3 max-h-96 overflow-y-auto">
                            {cached_athletes.get().into_iter().map(|athlete| view! {
                                <div class="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center space-x-3">
                                            <div class="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                                                <span class="text-blue-600 dark:text-blue-400 font-semibold">
                                                    {athlete.name.chars().next().unwrap_or('?')}
                                                </span>
                                            </div>
                                            <div>
                                                <h3 class="font-medium text-gray-900 dark:text-white">{athlete.name}</h3>
                                                <p class="text-sm text-gray-500 dark:text-gray-400">
                                                    {athlete.sport.unwrap_or_default()} • Age: {athlete.age}
                                                </p>
                                            </div>
                                        </div>
                                        <span class="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                                            {athlete.status}
                                        </span>
                                    </div>
                                </div>
                            }).collect_view()}
                        </div>
                    }
                }}
            </div>
            
            <div class="mt-8 space-y-3">
                <A href="/verify" class="inline-flex items-center justify-center w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors">
                    <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    Try Verify Anyway
                </A>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                    Verification will use cached data if available, marked as stale.
                </p>
            </div>
        </div>
    }
}