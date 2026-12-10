// Fraud Alert component
use leptos::*;
use crate::types::FraudAlert;

#[component]
pub fn FraudAlert(
    alert: FraudAlert,
) -> impl IntoView {
    let severity_class = match alert.severity.as_str() {
        "Critical" => "bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200",
        "High" => "bg-orange-50 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800 text-orange-800 dark:text-orange-200",
        "Medium" => "bg-yellow-50 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200",
        "Low" => "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200",
        _ => "bg-gray-50 dark:bg-gray-900/30 border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200",
    };

    let severity_badge = match alert.severity.as_str() {
        "Critical" => "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200",
        "High" => "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200",
        "Medium" => "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200",
        "Low" => "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200",
        _ => "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200",
    };

    view! {
        <div class=format!("rounded-xl border p-4 {}", severity_class)>
            <div class="flex items-start justify-between">
                <div class="flex-1">
                    <div class="flex items-center space-x-2 mb-2">
                        <span class=format!("px-2 py-1 rounded-full text-xs font-medium {}", severity_badge)>
                            {alert.severity}
                        </span>
                        <span class="text-sm text-gray-500 dark:text-gray-400">{alert.timestamp.format("%Y-%m-%d %H:%M").to_string()}</span>
                    </div>
                    <h4 class="font-medium mb-1">{alert.title}</h4>
                    <p class="text-sm text-gray-600 dark:text-gray-300">{alert.description}</p>
                    {alert.athlete_did.map(|did| view! {
                        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">DID: {did}</p>
                    })}
                </div>
                {alert.action_url.map(|url| view! {
                    <a href=url class="ml-4 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap">
                        View Details
                    </a>
                })}
            </div>
        </div>
    }
}