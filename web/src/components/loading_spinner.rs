// Loading Spinner component
use leptos::*;

#[component]
pub fn LoadingSpinner(
    #[prop(default = "w-8 h-8")] size: &'static str,
    #[prop(default = "border-3")] thickness: &'static str,
) -> impl IntoView {
    view! {
        <div class="flex items-center justify-center">
            <div class=format!("{} {} border-blue-600 border-t-transparent rounded-full animate-spin", size, thickness) aria-label="Loading"></div>
        </div>
    }
}

#[component]
pub fn LoadingOverlay(
    #[prop(into)] message: Signal<String>,
) -> impl IntoView {
    view! {
        <div class="fixed inset-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm z-50 flex items-center justify-center">
            <div class="bg-white dark:bg-gray-800 rounded-xl p-8 text-center shadow-xl max-w-sm mx-4">
                <LoadingSpinner size="w-12 h-12" thickness="border-4"/>
                <p class="mt-4 text-gray-600 dark:text-gray-300">{message}</p>
            </div>
        </div>
    }
}

#[component]
pub fn SkeletonCard() -> impl IntoView {
    view! {
        <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
            <div class="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-4"></div>
            <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2"></div>
            <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
        </div>
    }
}