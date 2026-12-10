// Navbar component
use leptos::*;
use leptos_router::*;

#[component]
pub fn Navbar() -> impl IntoView {
    let (scrolled, set_scrolled) = create_signal(false);
    
    let handle_scroll = move |_| {
        let window = web_sys::window().unwrap();
        let scroll_y = window.scroll_y().unwrap().as_f64().unwrap_or(0.0);
        set_scrolled(scroll_y > 10.0);
    };

    view! {
        <nav class=move || format!(
            "fixed top-0 left-0 right-0 z-50 transition-all duration-200 {}",
            if scrolled.get() { "bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm shadow-sm" } else { "bg-transparent" }
        )>
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="flex items-center justify-between h-16">
                    <!-- Logo -->
                    <A href="/" class="flex items-center space-x-2" aria-label="AgeTrust Home">
                        <svg class="w-8 h-8 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                        </svg>
                        <span class="text-xl font-bold text-gray-900 dark:text-white hidden sm:block">AgeTrust</span>
                    </A>

                    <!-- Desktop Navigation -->
                    <div class="hidden md:flex items-center space-x-8">
                        <A href="/verify" class="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors">Verify</A>
                        <A href="/register" class="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors">Register</A>
                        <A href="/dashboard" class="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors">Dashboard</A>
                        <A href="/fraud-alerts" class="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors">Fraud Alerts</A>
                    </div>

                    <!-- Mobile Menu Button -->
                    <button
                        class="md:hidden p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                        aria-label="Toggle menu"
                        aria-expanded="false"
                    >
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
                        </svg>
                    </button>
                </div>
            </div>
        </nav>
    }
}