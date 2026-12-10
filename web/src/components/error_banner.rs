// Error Banner component
use leptos::*;

#[component]
pub fn ErrorBanner(
    #[prop(into)] message: Signal<Option<String>>,
    #[prop(into)] on_dismiss: Callback<()>,
) -> impl IntoView {
    view! {
        {move || message.get().map(|msg| view! {
            <div class="fixed top-20 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 animate-slide-down" role="alert">
                <div class="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start justify-between">
                    <div class="flex items-center space-x-3 flex-1">
                        <svg class="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                        </svg>
                        <p class="text-sm text-red-800 dark:text-red-200">{msg}</p>
                    </div>
                    <button
                        on:click=move |_| on_dismiss(())
                        class="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 p-1"
                        aria-label="Dismiss error"
                    >
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                        </svg>
                    </button>
                </div>
            </div>
        })}
    }
}

#[component]
pub fn ToastContainer(
    #[prop(into)] toasts: Signal<Vec<Toast>>,
    #[prop(into)] on_remove: Callback<usize>,
) -> impl IntoView where Toast: Clone + 'static {
    view! {
        <div class="fixed bottom-4 right-4 z-50 space-y-2" role="region" aria-label="Notifications">
            {move || toasts.get().into_iter().enumerate().map(|(i, toast)| {
                let on_remove = on_remove.clone();
                view! {
                    <ToastItem toast=toast on_remove=move |_| on_remove(i)/>
                }
            }).collect_view()}
        </div>
    }
}

#[derive(Clone, Debug)]
pub struct Toast {
    pub id: usize,
    pub message: String,
    pub kind: ToastKind,
}

#[derive(Clone, Debug)]
pub enum ToastKind {
    Success,
    Error,
    Warning,
    Info,
}

#[component]
fn ToastItem(
    toast: Toast,
    #[prop(into)] on_remove: Callback<()>,
) -> impl IntoView {
    let (bg_class, icon) = match toast.kind {
        ToastKind::Success => ("bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200",
            view! { <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg> }),
        ToastKind::Error => ("bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200",
            view! { <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg> }),
        ToastKind::Warning => ("bg-yellow-50 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200",
            view! { <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg> }),
        ToastKind::Info => ("bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200",
            view! { <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg> }),
    };

    view! {
        <div class=format!("flex items-center space-x-3 px-4 py-3 rounded-xl border shadow-lg animate-slide-in {}", bg_class)>
            <div class="flex-shrink-0">{icon}</div>
            <p class="text-sm flex-1">{toast.message}</p>
            <button
                on:click=move |_| on_remove(())
                class="text-current/60 hover:text-current p-1"
                aria-label="Dismiss"
            >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
            </button>
        </div>
    }
}