// Offline Indicator component
use leptos::*;
use leptos::prelude::*;

#[component]
pub fn OfflineIndicator() -> impl IntoView {
    let (is_online, set_is_online) = create_signal(true);
    let (was_offline, set_was_offline) = create_signal(false);

    // Listen for online/offline events
    leptos::prelude::on_mount(move || {
        let window = web_sys::window().unwrap();
        
        let online_closure = Closure::wrap(Box::new(move || {
            set_is_online(true);
            set_was_offline(true);
        }) as Box<dyn FnMut()>);
        
        let offline_closure = Closure::wrap(Box::new(move || {
            set_is_online(false);
            set_was_offline(true);
        }) as Box<dyn FnMut()>);
        
        window.add_event_listener_with_callback("online", online_closure.as_ref().unchecked_ref()).unwrap();
        window.add_event_listener_with_callback("offline", offline_closure.as_ref().unchecked_ref()).unwrap();
        
        // Check initial state
        set_is_online(window.navigator().on_line());
        
        online_closure.forget();
        offline_closure.forget();
    });

    view! {
        {move || if !is_online.get() {
            view! {
                <div class="fixed top-16 left-0 right-0 z-40 animate-slide-down" role="status" aria-live="polite">
                    <div class="bg-orange-50 dark:bg-orange-900/30 border-b border-orange-200 dark:border-orange-800 px-4 py-2">
                        <div class="max-w-7xl mx-auto flex items-center justify-center space-x-2">
                            <svg class="w-5 h-5 text-orange-600 dark:text-orange-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M18.99 5c0-1.1-.89-2-1.99-2h-7L7.66 5.34 19 16.68 18.99 5zM3.65 18.35a7.95 7.95 0 001.42 4.31L5 18.35c-.77-.33-1.42-.84-1.89-1.46a9.86 9.86 0 01.54-3.54zm10.71-4.32a7.95 7.95 0 01-4.3-1.42L10.03 12.6a7.95 7.95 0 004.33 1.43zm-7.28 1.78a9.86 9.86 0 013.54.54L5.08 19.95A7.95 7.95 0 013.65 15.81z"/>
                            </svg>
                            <span class="text-sm font-medium text-orange-800 dark:text-orange-200">
                                You're offline. Verification uses cached data.
                            </span>
                        </div>
                    </div>
                </div>
            }
        } else if was_offline.get() {
            view! {
                <div class="fixed top-16 left-0 right-0 z-40 animate-slide-down" role="status" aria-live="polite">
                    <div class="bg-green-50 dark:bg-green-900/30 border-b border-green-200 dark:border-green-800 px-4 py-2">
                        <div class="max-w-7xl mx-auto flex items-center justify-center space-x-2">
                            <svg class="w-5 h-5 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                            </svg>
                            <span class="text-sm font-medium text-green-800 dark:text-green-200">
                                Back online. Syncing...
                            </span>
                        </div>
                    </div>
                </div>
            }
        } else {
            view! { <div></div> }
        }}
    }
}