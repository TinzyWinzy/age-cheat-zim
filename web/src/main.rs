//! AgeTrust Zimbabwe - Leptos Web Application
//!
//! Progressive Web App for age verification in youth sports.
//! Features offline verification, camera readiness checks, and installable PWA.

use leptos::*;
use leptos_meta::*;
use leptos_router::*;

mod components;
mod pages;
mod services;
mod types;
mod utils;

use pages::{HomePage, VerifyPage, RegisterPage, DashboardPage, FraudAlertsPage, OfflinePage, SettingsPage};
use components::{Navbar, InstallPrompt, CameraReadiness, OfflineIndicator};

#[component]
pub fn App() -> impl IntoView {
    provide_meta_context();

    view! {
        <Stylesheet id="leptos" href="/pkg/agetrust-web.css"/>
        <Link rel="shortcut icon" type="image/svg+xml" href="/favicon.svg"/>
        <Link rel="manifest" href="/manifest.webmanifest"/>
        <Meta name="theme-color" content="#1e3a5f"/>
        <Meta name="apple-mobile-web-app-capable" content="yes"/>
        <Meta name="apple-mobile-web-app-status-bar-style" content="default"/>
        <Meta name="apple-mobile-web-app-title" content="AgeTrust"/>

        <Router>
            <div class="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
                <Navbar/>
                <main class="pb-16 pt-4 md:pt-8">
                    <Routes fallback=|| view! { <NotFound/> }>
                        <Route path="/" view=HomePage/>
                        <Route path="/verify" view=VerifyPage/>
                        <Route path="/verify/:did" view=VerifyPage/>
                        <Route path="/register" view=RegisterPage/>
                        <Route path="/dashboard" view=DashboardPage/>
                        <Route path="/fraud-alerts" view=FraudAlertsPage/>
                        <Route path="/offline" view=OfflinePage/>
                        <Route path="/settings" view=SettingsPage/>
                    </Routes>
                </main>
                <InstallPrompt/>
                <CameraReadiness/>
                <OfflineIndicator/>
            </Router>
        </div>
    }
}

#[component]
fn NotFound() -> impl IntoView {
    view! {
        <div class="min-h-[60vh] flex items-center justify-center px-4">
            <div class="text-center">
                <h1 class="text-6xl font-bold text-gray-900 dark:text-white mb-4">"404"</h1>
                <p class="text-xl text-gray-600 dark:text-gray-300 mb-8">"Page not found"</p>
                <A href="/" class="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors">
                    <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
                    </svg>
                    "Go Home"
                </A>
            </div>
        </div>
    }
}

fn main() {
    console_error_panic_hook::set_once();
    leptos::mount_to_body(App);
}