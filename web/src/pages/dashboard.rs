// Dashboard Page
use leptos::*;
use leptos_router::*;
use crate::components::*;
use crate::services::api::{get_dashboard_stats, get_athletes};
use crate::types::*;
use crate::utils::*;

#[component]
pub fn DashboardPage() -> impl IntoView {
    let (stats, set_stats) = create_signal::<Option<DashboardStats>>(None);
    let (athletes, set_athletes) = create_signal(Vec::<AthleteSummary>::new());
    let (loading_stats, set_loading_stats) = create_signal(true);
    let (loading_athletes, set_loading_athletes) = create_signal(true);
    let (error, set_error) = create_signal::<Option<String>>(None);
    let (filter_status, set_filter_status) = create_signal(String::new());
    let (search_query, set_search_query) = create_signal(String::new());
    
    // Load data on mount
    create_effect(move |_| {
        spawn_local(async move {
            set_loading_stats(true);
            match get_dashboard_stats().await {
                Ok(s) => set_stats(Some(s)),
                Err(e) => set_error(Some(e.message)),
            }
            set_loading_stats(false);
        });
        
        spawn_local(async move {
            set_loading_athletes(true);
            match get_athletes().await {
                Ok(a) => set_athletes(a),
                Err(e) => set_error(Some(e.message)),
            }
            set_loading_athletes(false);
        });
    });
    
    let filtered_athletes = move || {
        athletes.get().into_iter().filter(|a| {
            let status_match = filter_status.get().is_empty() || a.status == filter_status.get();
            let search_match = search_query.get().is_empty() || 
                a.name.to_lowercase().contains(&search_query.get().to_lowercase()) ||
                a.did.to_lowercase().contains(&search_query.get().to_lowercase()) ||
                a.sport.as_ref().map_or(false, |s| s.to_lowercase().contains(&search_query.get().to_lowercase()));
            status_match && search_match
        }).collect::<Vec<_>>()
    };
    
    view! {
        <div class="max-w-7xl mx-auto px-4 py-8">
            <div class="mb-8">
                <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Dashboard</h1>
                <p class="text-gray-600 dark:text-gray-300">Overview of athletes and verifications</p>
            </div>
            
            <ErrorBanner message=error on_dismiss=move |_| set_error(None) />
            
            <!-- Stats Grid -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <StatCard
                    title="Total Athletes"
                    value=move || stats.get().map(|s| s.total_athletes.to_string()).unwrap_or_else(|| "—".to_string())
                    icon=view! { <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg> }
                    color="blue"
                    loading=loading_stats
                />
                <StatCard
                    title="Eligible"
                    value=move || stats.get().map(|s| s.eligible_athletes.to_string()).unwrap_or_else(|| "—".to_string())
                    icon=view! { <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> }
                    color="green"
                    loading=loading_stats
                />
                <StatCard
                    title="Ineligible"
                    value=move || stats.get().map(|s| s.ineligible_athletes.to_string()).unwrap_or_else(|| "—".to_string())
                    icon=view! { <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> }
                    color="red"
                    loading=loading_stats
                />
                <StatCard
                    title="Verifications Today"
                    value=move || stats.get().map(|s| s.total_verifications_today.to_string()).unwrap_or_else(|| "—".to_string())
                    icon=view! { <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> }
                    color="purple"
                    loading=loading_stats
                />
            </div>
            
            <!-- Athletes List -->
            <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div class="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Athletes</h2>
                    <div class="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                        <input
                            type="text"
                            placeholder="Search athletes..."
                            value=search_query
                            on:input=move |ev| set_search_query(event_target_value(&ev))
                            class="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                        <select
                            value=filter_status
                            on:change=move |ev| set_filter_status(event_target_value(&ev))
                            class="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        >
                            <option value="">All Status</option>
                            <option value="Active">Active</option>
                            <option value="Registered">Registered</option>
                            <option value="Ineligible">Ineligible</option>
                            <option value="Revoked">Revoked</option>
                            <option value="Expired">Expired</option>
                        </select>
                    </div>
                </div>
                
                <div class="divide-y divide-gray-200 dark:divide-gray-700">
                    {move || if loading_athletes.get() {
                        (0..5).map(|_| view! { <SkeletonCard/> }).collect_view()
                    } else {
                        filtered_athletes().into_iter().map(|athlete| view! {
                            <AthleteCard athlete=athlete on_click=move |_| {
                                // Navigate to verify with this athlete's DID
                            }/>
                        }).collect_view()
                    }}
                    
                    {move || if filtered_athletes().is_empty() && !loading_athletes.get() {
                        view! {
                            <div class="p-12 text-center">
                                <svg class="w-12 h-12 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                                </svg>
                                <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-1">No athletes found</h3>
                                <p class="text-gray-500 dark:text-gray-400">Try adjusting your filters or register a new athlete</p>
                            </div>
                        }
                    }}
                </div>
            </div>
        </div>
    }
}

#[component]
fn StatCard(
    title: &'static str,
    value: impl Fn() -> String + 'static,
    icon: impl IntoView,
    color: &'static str,
    loading: Signal<bool>,
) -> impl IntoView {
    let (bg_class, icon_bg_class) = match color {
        "blue" => ("bg-blue-50 dark:bg-blue-900/30", "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"),
        "green" => ("bg-green-50 dark:bg-green-900/30", "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400"),
        "red" => ("bg-red-50 dark:bg-red-900/30", "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"),
        "purple" => ("bg-purple-50 dark:bg-purple-900/30", "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"),
        _ => ("bg-gray-50 dark:bg-gray-800", "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400"),
    };
    
    view! {
        <div class=format!("rounded-xl p-6 {} border border-gray-200 dark:border-gray-700", bg_class)>
            <div class="flex items-center justify-between">
                <div>
                    <p class="text-sm font-medium text-gray-600 dark:text-gray-300">{title}</p>
                    <p class="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                        {move || if loading.get() {
                            "—".to_string()
                        } else {
                            value()
                        }}
                    </p>
                </div>
                <div class=format!("w-12 h-12 rounded-lg flex items-center justify-center {}", icon_bg_class)>
                    {icon}
                </div>
            </div>
        </div>
    }
}