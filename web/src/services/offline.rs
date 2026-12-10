// Offline Storage Service using IndexedDB
use leptos::*;
use leptos::prelude::*;
use crate::types::*;
use js_sys::{Promise, Array, Object, Reflect};
use wasm_bindgen::{JsValue, JsCast, closure::Closure};
use wasm_bindgen_futures::JsFuture;
use web_sys::{window, IdbDatabase, IdbTransactionMode, IdbRequest, IdbOpenDbRequest};

const DB_NAME: &str = "agetrust-offline";
const DB_VERSION: u32 = 1;
const VERIFICATION_STORE: &str = "verifications";
const ATHLETES_STORE: &str = "athletes";
const SETTINGS_STORE: &str = "settings";

pub struct OfflineStorage {
    db: Option<IdbDatabase>,
}

impl OfflineStorage {
    pub async fn new() -> Result<Self, JsValue> {
        let window = window().unwrap();
        let indexed_db = window.indexed_db()?.unwrap();
        
        let request = indexed_db.open_with_u32(DB_NAME, DB_VERSION)?;
        
        let db_promise = Promise::new(&mut |resolve, reject| {
            let onsuccess = Closure::wrap(Box::new(move |event: web_sys::Event| {
                let request = event.target().unwrap().dyn_into::<IdbOpenDbRequest>().unwrap();
                let db = request.result().unwrap().dyn_into::<IdbDatabase>().unwrap();
                resolve.call1(&JsValue::NULL, &db).unwrap();
            }) as Box<dyn FnMut(_)>);
            
            let onerror = Closure::wrap(Box::new(move |event: web_sys::Event| {
                let request = event.target().unwrap().dyn_into::<IdbOpenDbRequest>().unwrap();
                reject.call1(&JsValue::NULL, &request.error().unwrap()).unwrap();
            }) as Box<dyn FnMut(_)>);
            
            let onupgradeneeded = Closure::wrap(Box::new(move |event: web_sys::Event| {
                let request = event.target().unwrap().dyn_into::<IdbOpenDbRequest>().unwrap();
                let db = request.result().unwrap().dyn_into::<IdbDatabase>().unwrap();
                
                // Create object stores
                if !db.object_store_names().contains(VERIFICATION_STORE) {
                    let store = db.create_object_store(VERIFICATION_STORE).unwrap();
                    store.create_index("did", "did", &web_sys::IdbIndexParameters::new()).unwrap();
                    store.create_index("timestamp", "timestamp", &web_sys::IdbIndexParameters::new()).unwrap();
                }
                if !db.object_store_names().contains(ATHLETES_STORE) {
                    let store = db.create_object_store(ATHLETES_STORE).unwrap();
                    store.create_index("did", "did", &web_sys::IdbIndexParameters::new()).unwrap();
                }
                if !db.object_store_names().contains(SETTINGS_STORE) {
                    db.create_object_store(SETTINGS_STORE).unwrap();
                }
            }) as Box<dyn FnMut(_)>);
            
            request.set_onsuccess(Some(onsuccess.as_ref().unchecked_ref()));
            request.set_onerror(Some(onerror.as_ref().unchecked_ref()));
            request.set_onupgradeneeded(Some(onupgradeneeded.as_ref().unchecked_ref()));
            
            onsuccess.forget();
            onerror.forget();
            onupgradeneeded.forget();
        });
        
        let db = JsFuture::from(db_promise).await?.dyn_into::<IdbDatabase>()?;
        Ok(Self { db: Some(db) })
    }
    
    pub async fn cache_verification(&self, result: &VerificationResult) -> Result<(), JsValue> {
        let db = self.db.as_ref().unwrap();
        let transaction = db.transaction_with_str_sequence_and_mode(
            &Array::of1(&JsValue::from_str(VERIFICATION_STORE)),
            IdbTransactionMode::Readwrite,
        )?;
        let store = transaction.object_store(VERIFICATION_STORE)?;
        
        let value = serde_wasm_bindgen::to_value(result)?;
        let request = store.put_with_key(&value, &JsValue::from_str(&result.did))?;
        
        JsFuture::from(Promise::new(&mut |resolve, reject| {
            let onsuccess = Closure::once(move |_| resolve.call1(&JsValue::NULL, &JsValue::UNDEFINED).unwrap());
            let onerror = Closure::once(move |e: web_sys::Event| {
                let request = e.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                reject.call1(&JsValue::NULL, &request.error().unwrap()).unwrap();
            });
            request.set_onsuccess(Some(onsuccess.as_ref().unchecked_ref()));
            request.set_onerror(Some(onerror.as_ref().unchecked_ref()));
            onsuccess.forget();
            onerror.forget();
        })).await?;
        
        Ok(())
    }
    
    pub async fn get_cached_verification(&self, did: &str) -> Result<Option<VerificationResult>, JsValue> {
        let db = self.db.as_ref().unwrap();
        let transaction = db.transaction_with_str_sequence_and_mode(
            &Array::of1(&JsValue::from_str(VERIFICATION_STORE)),
            IdbTransactionMode::Readonly,
        )?;
        let store = transaction.object_store(VERIFICATION_STORE)?;
        
        let request = store.get(&JsValue::from_str(did))?;
        
        let result = JsFuture::from(Promise::new(&mut |resolve, reject| {
            let onsuccess = Closure::once(move |_| {
                let request = _.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                resolve.call1(&JsValue::NULL, &request.result().unwrap()).unwrap();
            });
            let onerror = Closure::once(move |e: web_sys::Event| {
                let request = e.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                reject.call1(&JsValue::NULL, &request.error().unwrap()).unwrap();
            });
            request.set_onsuccess(Some(onsuccess.as_ref().unchecked_ref()));
            request.set_onerror(Some(onerror.as_ref().unchecked_ref()));
            onsuccess.forget();
            onerror.forget();
        })).await?;
        
        if result.is_undefined() || result.is_null() {
            Ok(None)
        } else {
            let verification: VerificationResult = serde_wasm_bindgen::from_value(result)?;
            Ok(Some(verification))
        }
    }
    
    pub async fn cache_athletes(&self, athletes: &[AthleteSummary]) -> Result<(), JsValue> {
        let db = self.db.as_ref().unwrap();
        let transaction = db.transaction_with_str_sequence_and_mode(
            &Array::of1(&JsValue::from_str(ATHLETES_STORE)),
            IdbTransactionMode::Readwrite,
        )?;
        let store = transaction.object_store(ATHLETES_STORE)?;
        
        // Clear and re-add
        let clear_request = store.clear()?;
        JsFuture::from(Promise::new(&mut |resolve, reject| {
            let onsuccess = Closure::once(move |_| resolve.call1(&JsValue::NULL, &JsValue::UNDEFINED).unwrap());
            let onerror = Closure::once(move |e: web_sys::Event| {
                let request = e.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                reject.call1(&JsValue::NULL, &request.error().unwrap()).unwrap();
            });
            clear_request.set_onsuccess(Some(onsuccess.as_ref().unchecked_ref()));
            clear_request.set_onerror(Some(onerror.as_ref().unchecked_ref()));
            onsuccess.forget();
            onerror.forget();
        })).await?;
        
        for athlete in athletes {
            let value = serde_wasm_bindgen::to_value(athlete)?;
            let request = store.put_with_key(&value, &JsValue::from_str(&athlete.did))?;
            JsFuture::from(Promise::new(&mut |resolve, reject| {
                let onsuccess = Closure::once(move |_| resolve.call1(&JsValue::NULL, &JsValue::UNDEFINED).unwrap());
                let onerror = Closure::once(move |e: web_sys::Event| {
                    let request = e.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                    reject.call1(&JsValue::NULL, &request.error().unwrap()).unwrap();
                });
                request.set_onsuccess(Some(onsuccess.as_ref().unchecked_ref()));
                request.set_onerror(Some(onerror.as_ref().unchecked_ref()));
                onsuccess.forget();
                onerror.forget();
            })).await?;
        }
        
        Ok(())
    }
    
    pub async fn get_cached_athletes(&self) -> Result<Vec<AthleteSummary>, JsValue> {
        let db = self.db.as_ref().unwrap();
        let transaction = db.transaction_with_str_sequence_and_mode(
            &Array::of1(&JsValue::from_str(ATHLETES_STORE)),
            IdbTransactionMode::Readonly,
        )?;
        let store = transaction.object_store(ATHLETES_STORE)?;
        
        let request = store.get_all()?;
        
        let result = JsFuture::from(Promise::new(&mut |resolve, reject| {
            let onsuccess = Closure::once(move |_| {
                let request = _.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                resolve.call1(&JsValue::NULL, &request.result().unwrap()).unwrap();
            });
            let onerror = Closure::once(move |e: web_sys::Event| {
                let request = e.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                reject.call1(&JsValue::NULL, &request.error().unwrap()).unwrap();
            });
            request.set_onsuccess(Some(onsuccess.as_ref().unchecked_ref()));
            request.set_onerror(Some(onerror.as_ref().unchecked_ref()));
            onsuccess.forget();
            onerror.forget();
        })).await?;
        
        let array = result.dyn_into::<Array>()?;
        let mut athletes = Vec::new();
        for i in 0..array.length() {
            let value = array.get(i);
            let athlete: AthleteSummary = serde_wasm_bindgen::from_value(value)?;
            athletes.push(athlete);
        }
        Ok(athletes)
    }
    
    pub async fn set_setting(&self, key: &str, value: &JsValue) -> Result<(), JsValue> {
        let db = self.db.as_ref().unwrap();
        let transaction = db.transaction_with_str_sequence_and_mode(
            &Array::of1(&JsValue::from_str(SETTINGS_STORE)),
            IdbTransactionMode::Readwrite,
        )?;
        let store = transaction.object_store(SETTINGS_STORE)?;
        
        let request = store.put_with_key(value, &JsValue::from_str(key))?;
        JsFuture::from(Promise::new(&mut |resolve, reject| {
            let onsuccess = Closure::once(move |_| resolve.call1(&JsValue::NULL, &JsValue::UNDEFINED).unwrap());
            let onerror = Closure::once(move |e: web_sys::Event| {
                let request = e.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                reject.call1(&JsValue::NULL, &request.error().unwrap()).unwrap();
            });
            request.set_onsuccess(Some(onsuccess.as_ref().unchecked_ref()));
            request.set_onerror(Some(onerror.as_ref().unchecked_ref()));
            onsuccess.forget();
            onerror.forget();
        })).await?;
        
        Ok(())
    }
    
    pub async fn get_setting(&self, key: &str) -> Result<Option<JsValue>, JsValue> {
        let db = self.db.as_ref().unwrap();
        let transaction = db.transaction_with_str_sequence_and_mode(
            &Array::of1(&JsValue::from_str(SETTINGS_STORE)),
            IdbTransactionMode::Readonly,
        )?;
        let store = transaction.object_store(SETTINGS_STORE)?;
        
        let request = store.get(&JsValue::from_str(key))?;
        
        let result = JsFuture::from(Promise::new(&mut |resolve, reject| {
            let onsuccess = Closure::once(move |_| {
                let request = _.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                resolve.call1(&JsValue::NULL, &request.result().unwrap()).unwrap();
            });
            let onerror = Closure::once(move |e: web_sys::Event| {
                let request = e.target().unwrap().dyn_into::<IdbRequest>().unwrap();
                reject.call1(&JsValue::NULL, &request.error().unwrap()).unwrap();
            });
            request.set_onsuccess(Some(onsuccess.as_ref().unchecked_ref()));
            request.set_onerror(Some(onerror.as_ref().unchecked_ref()));
            onsuccess.forget();
            onerror.forget();
        })).await?;
        
        if result.is_undefined() || result.is_null() {
            Ok(None)
        } else {
            Ok(Some(result))
        }
    }
}

// Global storage instance
thread_local! {
    static OFFLINE_STORAGE: std::cell::RefCell<Option<OfflineStorage>> = std::cell::RefCell::new(None);
}

pub async fn init_offline_storage() -> Result<(), JsValue> {
    let storage = OfflineStorage::new().await?;
    OFFLINE_STORAGE.with(|s| *s.borrow_mut() = Some(storage));
    Ok(())
}

pub async fn cache_verification_result(result: &VerificationResult) {
    OFFLINE_STORAGE.with(|s| {
        if let Some(storage) = s.borrow().as_ref() {
            let _ = storage.cache_verification(result).await;
        }
    });
}

pub async fn get_cached_verification(did: &str) -> Option<VerificationResult> {
    OFFLINE_STORAGE.with(|s| {
        if let Some(storage) = s.borrow().as_ref() {
            storage.get_cached_verification(did).await.ok().flatten()
        } else {
            None
        }
    })
}

pub async fn cache_athletes_list(athletes: &[AthleteSummary]) {
    OFFLINE_STORAGE.with(|s| {
        if let Some(storage) = s.borrow().as_ref() {
            let _ = storage.cache_athletes(athletes).await;
        }
    });
}

pub async fn get_cached_athletes() -> Vec<AthleteSummary> {
    OFFLINE_STORAGE.with(|s| {
        if let Some(storage) = s.borrow().as_ref() {
            storage.get_cached_athletes().await.unwrap_or_default()
        } else {
            Vec::new()
        }
    })
}