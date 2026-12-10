// Local Storage Service for settings and preferences
use leptos::*;
use leptos::prelude::*;
use wasm_bindgen::JsValue;
use web_sys::window;

pub fn get_local_storage(key: &str) -> Option<String> {
    window().and_then(|w| w.local_storage().ok().flatten())
        .and_then(|s| s.get_item(key).ok().flatten())
}

pub fn set_local_storage(key: &str, value: &str) -> Result<(), JsValue> {
    if let Some(storage) = window().and_then(|w| w.local_storage().ok().flatten()) {
        storage.set_item(key, value)
    } else {
        Ok(())
    }
}

pub fn remove_local_storage(key: &str) -> Result<(), JsValue> {
    if let Some(storage) = window().and_then(|w| w.local_storage().ok().flatten()) {
        storage.remove_item(key)
    } else {
        Ok(())
    }
}

// Settings keys
pub const SETTING_THEME: &str = "agetrust.theme";
pub const SETTING_LANGUAGE: &str = "agetrust.language";
pub const SETTING_OFFLINE_MODE: &str = "agetrust.offline_mode";
pub const SETTING_CAMERA_PERMISSION: &str = "agetrust.camera_permission";
pub const SETTING_AUTO_VERIFY: &str = "agetrust.auto_verify";

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Theme {
    Light,
    Dark,
    System,
}

impl Theme {
    pub fn as_str(&self) -> &'static str {
        match self {
            Theme::Light => "light",
            Theme::Dark => "dark",
            Theme::System => "system",
        }
    }
    
    pub fn from_str(s: &str) -> Self {
        match s {
            "light" => Theme::Light,
            "dark" => Theme::Dark,
            _ => Theme::System,
        }
    }
}

pub fn get_theme() -> Theme {
    get_local_storage(SETTING_THEME)
        .map(|s| Theme::from_str(&s))
        .unwrap_or(Theme::System)
}

pub fn set_theme(theme: Theme) {
    let _ = set_local_storage(SETTING_THEME, theme.as_str());
    apply_theme(theme);
}

pub fn apply_theme(theme: Theme) {
    let document = window().unwrap().document().unwrap();
    let html = document.document_element().unwrap();
    
    match theme {
        Theme::Light => html.class_list().remove_1("dark").unwrap(),
        Theme::Dark => html.class_list().add_1("dark").unwrap(),
        Theme::System => {
            let prefers_dark = window().unwrap()
                .match_media("(prefers-color-scheme: dark)")
                .unwrap()
                .map(|m| m.matches())
                .unwrap_or(false);
            if prefers_dark {
                html.class_list().add_1("dark").unwrap();
            } else {
                html.class_list().remove_1("dark").unwrap();
            }
        }
    }
}

pub fn get_offline_mode() -> bool {
    get_local_storage(SETTING_OFFLINE_MODE)
        .map(|s| s == "true")
        .unwrap_or(false)
}

pub fn set_offline_mode(enabled: bool) {
    let _ = set_local_storage(SETTING_OFFLINE_MODE, &enabled.to_string());
}

pub fn get_auto_verify() -> bool {
    get_local_storage(SETTING_AUTO_VERIFY)
        .map(|s| s == "true")
        .unwrap_or(true)
}

pub fn set_auto_verify(enabled: bool) {
    let _ = set_local_storage(SETTING_AUTO_VERIFY, &enabled.to_string());
}