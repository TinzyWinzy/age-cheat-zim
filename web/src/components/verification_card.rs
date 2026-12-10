// Verification Card component
use leptos::*;
use crate::types::VerificationResult;

#[component]
pub fn VerificationCard(
    #[prop(into)] result: Signal<Option<VerificationResult>>,
    #[prop(into)] on_reverify: Callback<()>,
) -> impl IntoView {
    view! {
        {move || result.get().map(|r| {
            let (verdict_class, verdict_icon, verdict_label) = match r.verdict.as_str() {
                "Eligible" => ("bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200", 
                    view! { <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg> },
                    "Eligible"),
                "Ineligible" => ("bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200",
                    view! { <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg> },
                    "Ineligible"),
                "Revoked" => ("bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200",
                    view! { <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg> },
                    "Revoked"),
                "Expired" => ("bg-orange-50 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800 text-orange-800 dark:text-orange-200",
                    view! { <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg> },
                    "Expired"),
                "Amber" => ("bg-yellow-50 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200",
                    view! { <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg> },
                    "Amber"),
                _ => ("bg-gray-50 dark:bg-gray-900/30 border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200",
                    view! { <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg> },
                    "Unknown"),
            };

            view! {
                <div class=format!("rounded-xl border p-6 {} transition-all duration-200", verdict_class)>
                    <div class="flex items-start justify-between">
                        <div class="flex items-center space-x-3">
                            <div class="w-12 h-12 rounded-full flex items-center justify-center" style=format!("background-color: {}20", match r.verdict.as_str() {
                                "Eligible" => "green",
                                "Ineligible" | "Revoked" => "red",
                                "Expired" => "orange",
                                "Amber" => "yellow",
                                _ => "gray",
                            })>
                                {verdict_icon}
                            </div>
                            <div>
                                <h3 class="text-lg font-semibold">Verification Result</h3>
                                <p class="text-sm text-gray-600 dark:text-gray-300">DID: {r.did.clone()}</p>
                            </div>
                        </div>
                        <div class="text-right">
                            <span class=format!("inline-flex items-center px-3 py-1 rounded-full text-sm font-medium {}", 
                                match r.verdict.as_str() {
                                    "Eligible" => "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200",
                                    "Ineligible" | "Revoked" => "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200",
                                    "Expired" => "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200",
                                    "Amber" => "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200",
                                    _ => "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200",
                                }
                            )>
                                {verdict_label}
                            </span>
                            {r.stale.then(|| view! {
                                <p class="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-end space-x-1">
                                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                                    <span>Stale: {r.stale_age_seconds}s old</span>
                                </p>
                            })}
                        </div>
                    </div>

                    <div class="mt-4 pt-4 border-t border-current/20">
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                                <p class="text-gray-500 dark:text-gray-400">Confidence</p>
                                <p class="font-medium">{format!("{:.0}%", r.confidence * 100.0)}</p>
                            </div>
                            <div>
                                <p class="text-gray-500 dark:text-gray-400">Policy</p>
                                <p class="font-medium font-mono text-xs truncate">{&r.policy_sha256[..16]}…</p>
                            </div>
                            <div>
                                <p class="text-gray-500 dark:text-gray-400">Tree</p>
                                <p class="font-medium font-mono text-xs truncate">{&r.tree_sha256[..16]}…</p>
                            </div>
                            <div>
                                <p class="text-gray-500 dark:text-gray-400">Evidence</p>
                                <p class="font-medium font-mono text-xs truncate">{&r.evidence_hash[..16]}…</p>
                            </div>
                        </div>
                    </div>

                    <div class="mt-4 flex space-x-3">
                        <button
                            on:click=move |_| on_reverify(())
                            class="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                        >
                            Re-verify
                        </button>
                        <button
                            class="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 py-2 px-4 rounded-lg font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        >
                            View Details
                        </button>
                    </div>
                </div>
            }
        })}
    }
}