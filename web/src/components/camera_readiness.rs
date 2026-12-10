// Camera Readiness component
use leptos::*;
use leptos::prelude::*;

#[component]
pub fn CameraReadiness() -> impl IntoView {
    let (has_camera, set_has_camera) = create_signal(false);
    let (checking, set_checking) = create_signal(true);
    let (permission_state, set_permission_state) = create_signal::<Option<String>>(None);

    // Check camera availability on mount
    let check_camera = move || {
        set_checking(true);
        let set_has_camera = set_has_camera;
        let set_permission_state = set_permission_state;
        let set_checking = set_checking;
        
        wasm_bindgen_futures::spawn_local(async move {
            // Check if getUserMedia is available
            let window = web_sys::window().unwrap();
            let navigator = window.navigator();
            let media_devices = navigator.media_devices().unwrap();
            
            // Check permissions
            if let Ok(perm) = js_sys::Reflect::get(&navigator, &"permissions".into()) {
                let perm = perm.dyn_into::<web_sys::Permissions>().unwrap();
                let query = perm.query(&web_sys::PermissionDescriptor::new("camera")).unwrap();
                let result = wasm_bindgen_futures::JsFuture::from(query).await;
                if let Ok(state) = result {
                    let state = state.dyn_into::<web_sys::PermissionStatus>().unwrap();
                    set_permission_state(Some(state.state()));
                }
            }
            
            // Try to enumerate devices
            let devices_promise = media_devices.enumerate_devices().unwrap();
            let devices = wasm_bindgen_futures::JsFuture::from(devices_promise).await;
            
            if let Ok(devices) = devices {
                let devices = devices.dyn_into::<js_sys::Array>().unwrap();
                let has_video = devices.iter().any(|d| {
                    let device = d.dyn_into::<web_sys::MediaDeviceInfo>().unwrap();
                    device.kind() == "videoinput"
                });
                set_has_camera(has_video);
            } else {
                set_has_camera(false);
            }
            
            set_checking(false);
        });
    };

    // Run check on mount
    leptos::prelude::on_mount(check_camera);

    view! {
        {move || if checking.get() {
            view! {
                <div class="fixed bottom-4 right-4 z-40" aria-live="polite">
                    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-3 flex items-center space-x-2">
                        <div class="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                        <span class="text-sm text-gray-600 dark:text-gray-300">Checking camera...</span>
                    </div>
                </div>
            }
        } else if !has_camera.get() {
            view! {
                <div class="fixed bottom-4 right-4 z-40" aria-live="polite">
                    <div class="bg-yellow-50 dark:bg-yellow-900/30 rounded-lg shadow-lg border border-yellow-200 dark:border-yellow-800 p-3 flex items-center space-x-2 max-w-xs">
                        <svg class="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                        </svg>
                        <span class="text-sm text-yellow-800 dark:text-yellow-200">No camera detected</span>
                        <button
                            on:click=check_camera
                            class="ml-2 text-xs text-yellow-600 dark:text-yellow-400 hover:underline"
                        >
                            Retry
                        </button>
                    </div>
                </div>
            }
        } else {
            view! { <div></div> }
        }}
    }
}