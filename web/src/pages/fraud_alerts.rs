// Fraud Alerts Page
use leptos::*;
use leptos_router::*;
use crate::components::*;
use crate::services::api::get_fraud_alerts;
use crate::types::*;
use crate::utils::*;

#[component]
pub fn FraudAlertsPage() -> impl IntoView {
    let (alerts, set_alerts) = create_signal(Vec::<FraudAlert>::new());
    let (loading, set_loading) = create_signal(true);
    let (error, set_error) = create_signal::<Option<String>>(None);
    let (filter_severity, set_filter_severity) = create_signal(String::new());
    
    // Load alerts on mount
    create_effect(move |_| {
        spawn_local(async move {
            set_loading(true);
            match get_fraud_alerts().await {
                Ok(a) => set_alerts(a),
                Err(e) => set_error(Some(e.message)),
            }
            set_loading(false);
        });
    });
    
    let filtered_alerts = move || {
        alerts.get().into_iter().filter(|a| {
            filter_severity.get().is_empty() || a.severity == filter_severity.get()
        }).collect::<Vec<_>>()
    };
    
    view! {
        <div class="max-w-7xl mx-auto px-4 py-8">
            <div class="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Fraud Alerts</h1>
                    <p class="text-gray-600 dark:text-gray-300">Suspicious activity and anomaly detections</p>
                </div>
                <div class="flex items-center gap-3">
                    <select
                        value=filter_severity
                        on:change=move |ev| set_filter_severity(event_target_value(&ev))
                        class="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                        <option value="">All Severities</option>
                        <option value="Critical">Critical</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                    </select>
                </div>
            </div>
            
            <ErrorBanner message=error on_dismiss=move |_| set_error(None) />
            
            <div class="space-y-4">
                {move || if loading.get() {
                    (0..3).map(|_| view! { <SkeletonCard/> }).collect_view()
                } else if filtered_alerts().is_empty() {
                    view! {
                        <div class="text-center py-12">
                            <svg class="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                            </svg>
                            <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-1">No fraud alerts</h3>
                            <p class="text-gray-500 dark:text-gray-400">All clear — no suspicious activity detected</p>
                        </div>
                    }
                } else {
                    filtered_alerts().into_iter().map(|alert| view! {
                        <FraudAlert alert=alert/>
                    }).collect_view()
                }}
            </div>
        </div>
    }
}