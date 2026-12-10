// Athlete Card component
use leptos::*;
use crate::types::AthleteSummary;

#[component]
pub fn AthleteCard(
    athlete: AthleteSummary,
    #[prop(into)] on_click: Callback<()>,
) -> impl IntoView {
    let status_class = match athlete.status.as_str() {
        "Active" => "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200",
        "Registered" => "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200",
        "Revoked" => "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200",
        "Ineligible" => "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200",
        "Expired" => "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200",
        _ => "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200",
    };

    view! {
        <button
            on:click=move |_| on_click(())
            class="w-full text-left p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
        >
            <div class="flex items-center justify-between">
                <div class="flex items-center space-x-3">
                    <div class="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                        <span class="text-blue-600 dark:text-blue-400 font-semibold text-lg">
                            {athlete.name.chars().next().unwrap_or('?')}
                        </span>
                    </div>
                    <div>
                        <h3 class="font-medium text-gray-900 dark:text-white">{athlete.name}</h3>
                        <p class="text-sm text-gray-500 dark:text-gray-400">{athlete.sport.unwrap_or_default()} • {athlete.school_name.unwrap_or_default()}</p>
                    </div>
                </div>
                <span class=format!("px-2 py-1 rounded-full text-xs font-medium {}", status_class)>
                    {athlete.status}
                </span>
            </div>
            <div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                <span>DOB: {athlete.dob.format("%Y-%m-%d").to_string()}</span>
                <span>Age: {athlete.age}</span>
                <span class="font-mono text-xs truncate max-w-[100px]">{&athlete.did[..20]}…</span>
            </div>
        </button>
    }
}