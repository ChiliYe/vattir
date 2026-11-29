#[path = "../lib/mod.rs"]
pub mod lib;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![lib::resources::read_resource])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
