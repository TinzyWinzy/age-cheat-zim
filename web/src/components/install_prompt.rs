// Install Prompt component
use leptos::*;
use leptos::prelude::*;

#[component]
pub fn InstallPrompt() -> impl IntoView {
    let (show, set_show) = create_signal(false);
    let (deferred_prompt, set_deferred_prompt) = create_signal::<Option<web_sys::Event>>(None);

    // Listen for beforeinstallprompt event
    let effect = move || {
        let window = web_sys::window().unwrap();
        let closure = Closure::wrap(Box::new(move |event: web_sys::Event| {
            event.prevent_default();
            set_deferred_prompt(Some(event));
            set_show(true);
        }) as Box<dyn FnMut(_)>);
        
        window.add_event_listener_with_callback("beforeinstallprompt", closure.as_ref().unchecked_ref()).unwrap();
        closure.forget();
    };

    // Cleanup on unmount
    on_cleanup(move || {
        // Cleanup handled by Leptos
    });

    let handle_install = move |_| {
        if let Some(prompt) = deferred_prompt.get() {
            // Show the install prompt
            let promise = js_sys::Reflect::get(&prompt, &"prompt".into()).unwrap();
            let promise = promise.dyn_into::<js_sys::Promise>().unwrap();
            
            let set_show = set_show;
            wasm_bindgen_futures::spawn_local(async move {
                let result = wasm_bindgen_futures::JsFuture::from(promise).await;
                // Check user choice
                if let Ok(choice) = result {
                    let outcome = js_sys::Reflect::get(&choice, &"outcome".into()).unwrap();
                    if outcome.as_string().unwrap_or_default() == "accepted" {
                        web_sys::console::log_1(&"PWA installed".into());
                    }
                }
                set_show(false);
            });
        }
    };

    let handle_dismiss = move |_| {
        set_show(false);
    };

    view! {
        {move || if show.get() {
            view! {
                <div class="fixed bottom-4 left-4 right-4 md:bottom-20 md:left-auto md:right-4 md:w-96 z-50 animate-slide-up">
                    <div class="bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 p-4">
                        <div class="flex items-start justify-between">
                            <div class="flex items-center space-x-3">
                                <div class="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                                    <svg class="w-5 h-5 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
                                    </svg>
                                </div>
                                <div>
                                    <h3 class="font-semibold text-gray-900 dark:text-white">Install AgeTrust</h3>
                                    <p class="text-sm text-gray-600 dark:text-gray-300">Add to home screen for offline verification</p>
                                </div>
                            </div>
                            <button
                                on:click=handle_dismiss
                                class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1"
                                aria-label="Dismiss"
                            >
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                                </svg>
                            </button>
                        </div>
                        <div class="mt-4 flex space-x-3">
                            <button
                                on:click=handle_install
                                class="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                            >
                                Install
                            </button>
                            <button
                                on:click=handle_dismiss
                                class="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 py-2 px-4 rounded-lg font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            >
                                Later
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