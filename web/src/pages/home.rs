// Home Page
use leptos::*;
use leptos_router::*;
use crate::components::*;

#[component]
pub fn HomePage() -> impl IntoView {
    view! {
        <div class="min-h-screen">
            <!-- Hero Section -->
            <section class="relative overflow-hidden bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-950 py-20 md:py-32">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div class="text-center max-w-3xl mx-auto">
                        <div class="inline-flex items-center px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm font-medium mb-6">
                            <svg class="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                            </svg>
                            "Trusted by schools and federations across Zimbabwe"
                        </div>
                        <h1 class="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
                            Age Verification for <span class="text-blue-600 dark:text-blue-400">Youth Sports</span>
                        </h1>
                        <p class="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
                            Institutional-grade identity assurance. Tamper-proof credentials. 
                            Offline-capable verification at the gate.
                        </p>
                        <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
                            <A href="/verify" class="w-full sm:w-auto px-8 py-4 bg-blue-600 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 transition-colors shadow-lg">
                                Verify an Athlete
                            </A>
                            <A href="/register" class="w-full sm:w-auto px-8 py-4 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-lg font-semibold text-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                                Register Athlete
                            </A>
                        </div>
                    </div>
                </div>
                
                <!-- Decorative elements -->
                <div class="absolute top-0 right-0 w-96 h-96 bg-blue-100 dark:bg-blue-900/20 rounded-full blur-3xl transform translate-x-1/2 translate-y--1/2" aria-hidden="true"></div>
                <div class="absolute bottom-0 left-0 w-96 h-96 bg-green-100 dark:bg-green-900/20 rounded-full blur-3xl transform translate-x--1/2 translate-y-1/2" aria-hidden="true"></div>
            </section>

            <!-- Features Section -->
            <section class="py-20 bg-white dark:bg-gray-950">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div class="text-center mb-16">
                        <h2 class="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                            Built for Trust, Designed for the Field
                        </h2>
                        <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                            Every feature addresses a real fraud vector. No security theater.
                        </p>
                    </div>
                    
                    <div class="grid md:grid-cols-3 gap-8">
                        <FeatureCard
                            icon=view! { <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg> }
                            title="Tamper-Evident Audit Chain"
                            description="Every verification creates a hash-chained log entry. Any tampering breaks the chain and is detected instantly."
                        />
                        <FeatureCard
                            icon=view! { <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg> }
                            title="Offline-First Verification"
                            description="Service worker caches credentials. Verify at the gate with zero signal — results marked stale with age."
                        />
                        <FeatureCard
                            icon=view! { <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg> }
                            title="Installable PWA"
                            description="Add to home screen on Android/iOS. No app store. Instant updates. Camera readiness pre-flight check."
                        />
                    </div>
                </div>
            </section>

            <!-- Trust Architecture Section -->
            <section class="py-20 bg-gray-50 dark:bg-gray-900">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div class="text-center mb-16">
                        <h2 class="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                            Three Roots of Trust
                        </h2>
                        <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                            No single failure is fatal. Each attack vector has an independent defense.
                        </p>
                    </div>
                    
                    <div class="grid md:grid-cols-3 gap-8">
                        <TrustPillar
                            number="1"
                            title="Biometric Identity + Liveness"
                            description="Native PAD (Presentation Attack Detection) at enrolment. Certified ISO/IEC 30107-3. Face matched 1:1 at the gate."
                            color="blue"
                        />
                        <TrustPillar
                            number="2"
                            title="Document Authenticity"
                            description="Birth certificate QR/OCR + civil registry lookup. DHA-signed records where available. UV/IR forensics at scale."
                            color="green"
                        />
                        <TrustPillar
                            number="3"
                            title="Institutional Accountability"
                            description="Dual-control issuance. Server-derived actor identity. Tamper-evident chain. Anomaly detection on registrar behavior."
                            color="purple"
                        />
                    </div>
                </div>
            </section>

            <!-- CTA Section -->
            <section class="py-20 bg-blue-600">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 class="text-3xl md:text-4xl font-bold text-white mb-4">
                        Ready to secure your tournament?
                    </h2>
                    <p class="text-blue-100 mb-8 max-w-2xl mx-auto">
                        Join schools and federations using AgeTrust for age verification that stands up to scrutiny.
                    </p>
                    <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <A href="/verify" class="w-full sm:w-auto px-8 py-4 bg-white text-blue-600 rounded-lg font-semibold text-lg hover:bg-blue-50 transition-colors">
                            Start Verifying
                        </A>
                        <A href="/dashboard" class="w-full sm:w-auto px-8 py-4 border-2 border-blue-400 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 transition-colors">
                            View Dashboard
                        </A>
                    </div>
                </div>
            </section>
        </div>
    }
}

#[component]
fn FeatureCard(
    icon: impl IntoView,
    title: &'static str,
    description: &'static str,
) -> impl IntoView {
    view! {
        <div class="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors h-full">
            <div class="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4">
                {icon}
            </div>
            <h3 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
            <p class="text-gray-600 dark:text-gray-300">{description}</p>
        </div>
    }
}

#[component]
fn TrustPillar(
    number: &'static str,
    title: &'static str,
    description: &'static str,
    color: &'static str,
) -> impl IntoView {
    let (bg_class, text_class, border_class) = match color {
        "blue" => ("bg-blue-100 dark:bg-blue-900/30", "text-blue-600 dark:text-blue-400", "border-blue-200 dark:border-blue-800"),
        "green" => ("bg-green-100 dark:bg-green-900/30", "text-green-600 dark:text-green-400", "border-green-200 dark:border-green-800"),
        "purple" => ("bg-purple-100 dark:bg-purple-900/30", "text-purple-600 dark:text-purple-400", "border-purple-200 dark:border-purple-800"),
        _ => ("bg-gray-100 dark:bg-gray-800", "text-gray-600 dark:text-gray-400", "border-gray-200 dark:border-gray-700"),
    };
    
    view! {
        <div class=format!("relative rounded-xl p-6 border {}", border_class)>
            <div class=format!("absolute -top-3 left-6 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-lg {}", bg_class)>
                {number}
            </div>
            <div class="pt-4">
                <h3 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
                <p class="text-gray-600 dark:text-gray-300">{description}</p>
            </div>
        </div>
    }
}