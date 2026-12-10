// Utility functions
use leptos::*;
use leptos::prelude::*;
use wasm_bindgen::JsValue;
use web_sys::{window, HtmlInputElement, Event};
use std::rc::Rc;

pub fn format_date(date: &chrono::NaiveDate) -> String {
    date.format("%Y-%m-%d").to_string()
}

pub fn format_datetime(dt: &chrono::DateTime<chrono::Utc>) -> String {
    dt.format("%Y-%m-%d %H:%M").to_string()
}

pub fn format_relative_time(dt: &chrono::DateTime<chrono::Utc>) -> String {
    let now = chrono::Utc::now();
    let diff = now.signed_duration_since(*dt);
    
    if diff.num_seconds() < 60 {
        "just now".to_string()
    } else if diff.num_minutes() < 60 {
        format!("{}m ago", diff.num_minutes())
    } else if diff.num_hours() < 24 {
        format!("{}h ago", diff.num_hours())
    } else if diff.num_days() < 7 {
        format!("{}d ago", diff.num_days())
    } else {
        format_date(&dt.date_naive())
    }
}

pub fn calculate_age(dob: &chrono::NaiveDate) -> u8 {
    let today = chrono::Utc::now().date_naive();
    let years = today.year() - dob.year();
    let month_day = (today.month(), today.day());
    let dob_month_day = (dob.month(), dob.day());
    
    if month_day < dob_month_day {
        (years - 1) as u8
    } else {
        years as u8
    }
}

pub fn is_eligible_age(dob: &chrono::NaiveDate, min_age: u8, max_age: u8) -> bool {
    let age = calculate_age(dob);
    age >= min_age && age <= max_age
}

pub fn truncate_did(did: &str, len: usize) -> String {
    if did.len() <= len {
        did.to_string()
    } else {
        format!("{}…", &did[..len])
    }
}

pub fn copy_to_clipboard(text: &str) -> Result<(), JsValue> {
    let window = window().unwrap();
    let navigator = window.navigator();
    let clipboard = navigator.clipboard().unwrap();
    let promise = clipboard.write_text(text);
    wasm_bindgen_futures::spawn_local(async move {
        let _ = wasm_bindgen_futures::JsFuture::from(promise).await;
    });
    Ok(())
}

pub fn debounce<F>(f: F, delay: u32) -> impl FnMut()
where
    F: FnMut() + 'static,
{
    let f = Rc::new(std::cell::RefCell::new(f));
    let timeout_id = Rc::new(std::cell::RefCell::new(None::<i32>));
    
    move || {
        let f = f.clone();
        let timeout_id = timeout_id.clone();
        
        // Clear existing timeout
        if let Some(id) = *timeout_id.borrow() {
            window().unwrap().clear_timeout_with_handle(id);
        }
        
        // Set new timeout
        let closure = Closure::once(move || {
            (*f.borrow_mut())();
        });
        
        let id = window().unwrap().set_timeout_with_callback_and_timeout_and_arguments_0(
            closure.as_ref().unchecked_ref(),
            delay as i32,
        ).unwrap();
        
        *timeout_id.borrow_mut() = Some(id);
        closure.forget();
    }
}

pub fn throttle<F>(f: F, delay: u32) -> impl FnMut()
where
    F: FnMut() + 'static,
{
    let f = Rc::new(std::cell::RefCell::new(f));
    let last_call = Rc::new(std::cell::RefCell::new(0u64));
    
    move || {
        let f = f.clone();
        let last_call = last_call.clone();
        
        let now = js_sys::Date::now() as u64;
        if now - *last_call.borrow() >= delay as u64 {
            *last_call.borrow_mut() = now;
            (*f.borrow_mut())();
        }
    }
}

// Hook for using localStorage as a signal
pub fn use_local_storage<T>(key: &str, default: T) -> (Signal<T>, WriteSignal<T>)
where
    T: Clone + serde::Serialize + for<'de> serde::Deserialize<'de> + 'static,
{
    let (value, set_value) = create_signal(get_local_storage(key)
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or(default));
    
    let key = key.to_string();
    create_effect(move |_| {
        let _ = set_local_storage(&key, &serde_json::to_string(&value.get()).unwrap());
    });
    
    (value.into(), set_value)
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_calculate_age() {
        let dob = chrono::NaiveDate::from_ymd_opt(2010, 6, 15).unwrap();
        let age = calculate_age(&dob);
        // Age depends on current date, just test it runs
        assert!(age > 0);
    }
    
    #[test]
    fn test_is_eligible_age() {
        let dob = chrono::NaiveDate::from_ymd_opt(2010, 6, 15).unwrap();
        assert!(is_eligible_age(&dob, 10, 18));
    }
    
    #[test]
    fn test_truncate_did() {
        assert_eq!(truncate_did("did:key:abc123", 10), "did:key:ab…");
        assert_eq!(truncate_did("short", 10), "short");
    }
}