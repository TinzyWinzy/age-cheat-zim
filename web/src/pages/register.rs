// Register Page
use leptos::*;
use leptos_router::*;
use crate::components::*;
use crate::services::api::{register_athlete, get_schools};
use crate::types::*;
use crate::utils::*;

#[component]
pub fn RegisterPage() -> impl IntoView {
    let (name, set_name) = create_signal(String::new());
    let (dob, set_dob) = create_signal(String::new());
    let (gender, set_gender) = create_signal("M".to_string());
    let (school_id, set_school_id) = create_signal(String::new());
    let (sport, set_sport) = create_signal(String::new());
    let (schools, set_schools) = create_signal(Vec::<School>::new());
    let (loading, set_loading) = create_signal(false);
    let (error, set_error) = create_signal::<Option<String>>(None);
    let (success, set_success) = create_signal::<Option<RegisterResponse>>(None);
    
    // Load schools on mount
    create_effect(move |_| {
        spawn_local(async move {
            match get_schools().await {
                Ok(s) => set_schools(s),
                Err(e) => web_sys::console::error_1(&format!("Failed to load schools: {}", e.message).into()),
            }
        });
    });
    
    let handle_submit = move |ev: leptos::ev::SubmitEvent| {
        ev.prevent_default();
        
        if name.get().trim().is_empty() {
            set_error(Some("Name is required".into()));
            return;
        }
        if dob.get().is_empty() {
            set_error(Some("Date of birth is required".into()));
            return;
        }
        if school_id.get().is_empty() {
            set_error(Some("School is required".into()));
            return;
        }
        if sport.get().trim().is_empty() {
            set_error(Some("Sport is required".into()));
            return;
        }
        
        set_loading(true);
        set_error(None);
        
        let request = RegisterRequest {
            name: name.get(),
            dob: dob.get(),
            gender: gender.get(),
            school_id: school_id.get().parse().unwrap_or(0),
            sport: sport.get(),
            birth_certificate_file: None,
            selfie_file: None,
        };
        
        spawn_local(async move {
            match register_athlete(request).await {
                Ok(response) => {
                    set_success(Some(response));
                    set_loading(false);
                }
                Err(e) => {
                    set_error(Some(e.message));
                    set_loading(false);
                }
            }
        });
    };
    
    view! {
        <div class="max-w-2xl mx-auto px-4 py-8">
            <div class="mb-8">
                <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Register Athlete</h1>
                <p class="text-gray-600 dark:text-gray-300">
                    Enroll a new athlete for age verification
                </p>
            </div>
            
            <form on:submit=handle_submit class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-6">
                <ErrorBanner message=error on_dismiss=move |_| set_error(None) />
                
                {move || success.get().map(|s| view! {
                    <div class="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-xl p-4 animate-slide-in">
                        <div class="flex items-center space-x-3">
                            <svg class="w-6 h-6 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                            <div>
                                <h3 class="font-medium text-green-800 dark:text-green-200">Registration Successful</h3>
                                <p class="text-sm text-green-700 dark:text-green-300">Athlete DID: <code class="font-mono">{s.athlete_did}</code></p>
                                <p class="text-sm text-green-700 dark:text-green-300">Credential ID: <code class="font-mono">{s.credential_id}</code></p>
                                {s.nft_token_id.map(|token| view! {
                                    <p class="text-sm text-green-700 dark:text-green-300">NFT Token: <code class="font-mono">{token}</code></p>
                                })}
                            </div>
                        </div>
                    </div>
                })}
                
                <div>
                    <label for="name" class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                        Full Name <span class="text-red-500">*</span>
                    </label>
                    <input
                        id="name"
                        type="text"
                        value=name
                        on:input=move |ev| set_name(event_target_value(&ev))
                        placeholder="Tendai Chikafu"
                        class="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                    />
                </div>
                
                <div>
                    <label for="dob" class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                        Date of Birth <span class="text-red-500">*</span>
                    </label>
                    <input
                        id="dob"
                        type="date"
                        value=dob
                        on:input=move |ev| set_dob(event_target_value(&ev))
                        max=chrono::Utc::now().date_naive().format("%Y-%m-%d").to_string()
                        class="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                    />
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                        Gender <span class="text-red-500">*</span>
                    </label>
                    <div class="flex space-x-4">
                        <label class="flex items-center space-x-2 cursor-pointer">
                            <input
                                type="radio"
                                name="gender"
                                value="M"
                                checked=move || gender.get() == "M"
                                on:change=move |ev| set_gender(event_target_value(&ev))
                                class="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                            />
                            <span class="text-gray-700 dark:text-gray-200">Male</span>
                        </label>
                        <label class="flex items-center space-x-2 cursor-pointer">
                            <input
                                type="radio"
                                name="gender"
                                value="F"
                                checked=move || gender.get() == "F"
                                on:change=move |ev| set_gender(event_target_value(&ev))
                                class="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                            />
                            <span class="text-gray-700 dark:text-gray-200">Female</span>
                        </label>
                    </div>
                </div>
                
                <div>
                    <label for="school" class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                        School <span class="text-red-500">*</span>
                    </label>
                    <select
                        id="school"
                        value=school_id
                        on:change=move |ev| set_school_id(event_target_value(&ev))
                        class="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                    >
                        <option value="">Select a school</option>
                        {move || schools.get().into_iter().map(|s| view! {
                            <option value=s.id.to_string()>{s.name} ({s.zimsec_code})</option>
                        }).collect_view()}
                    </select>
                </div>
                
                <div>
                    <label for="sport" class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                        Sport <span class="text-red-500">*</span>
                    </label>
                    <input
                        id="sport"
                        type="text"
                        value=sport
                        on:input=move |ev| set_sport(event_target_value(&ev))
                        placeholder="Athletics, Rugby, Netball, Football..."
                        class="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                    />
                </div>
                
                <div class="pt-4 border-t border-gray-200 dark:border-gray-700">
                    <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-3">Documents (Optional - for demo)</h3>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                                Birth Certificate
                            </label>
                            <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                            />
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                                Selfie
                            </label>
                            <input
                                type="file"
                                accept=".jpg,.jpeg,.png"
                                class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                            />
                        </div>
                    </div>
                    <p class="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        In production, documents are captured via the native enrolment app with liveness detection.
                    </p>
                </div>
                
                <button
                    type="submit"
                    disabled=loading.get()
                    class="w-full py-3 px-6 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                >
                    {move || if loading.get() {
                        view! {
                            <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            <span>Registering...</span>
                        }
                    } else {
                        view! {
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
                            <span>Register Athlete</span>
                        }
                    }}
                </button>
            </form>
        </div>
    }
}