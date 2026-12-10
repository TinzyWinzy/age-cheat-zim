// Confirm Dialog component
use leptos::*;
use leptos::prelude::*;

#[component]
pub fn ConfirmDialog(
    #[prop(into)] is_open: Signal<bool>,
    #[prop(into)] on_confirm: Callback<()>,
    #[prop(into)] on_cancel: Callback<()>,
    #[prop(into)] title: Signal<String>,
    #[prop(into)] message: Signal<String>,
    #[prop(default = "Confirm".into())] confirm_text: String,
    #[prop(default = "Cancel".into())] cancel_text: String,
    #[prop(default = "bg-red-600 hover:bg-red-700".into())] confirm_class: String,
) -> impl IntoView {
    view! {
        {move || if is_open.get() {
            view! {
                <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
                    <div class="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full animate-scale-in">
                        <div class="p-6">
                            <h3 id="dialog-title" class="text-lg font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
                            <p class="text-gray-600 dark:text-gray-300">{message}</p>
                        </div>
                        <div class="px-6 py-4 bg-gray-50 dark:bg-gray-900/50 rounded-b-xl flex justify-end space-x-3">
                            <button
                                on:click=move |_| on_cancel(())
                                class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            >
                                {cancel_text}
                            </button>
                            <button
                                on:click=move |_| on_confirm(())
                                class=format!("px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors {}", confirm_class)
                            >
                                {confirm_text}
                            </button>
                        </div>
                    </div>
                </div>
            }
        } else {
            view! { <div></div> }
        }}
    }
}