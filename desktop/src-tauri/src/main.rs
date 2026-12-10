#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod character_folder;
mod updater;

use updater::{cancel_native_update, download_native_update, install_native_update, native_update_choices};

use base64::{engine::general_purpose::STANDARD, Engine as _};
use std::time::Duration;
use tauri::{AppHandle, Url, WebviewWindow};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

const RELEASE_PATH: &str = "/AdrianDem/Mothership_PC-Generated-List/releases";

#[tauri::command]
async fn stable_release_location() -> Result<String, String> {
    let client = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(8))
        .user_agent("Flight Ledger")
        .build()
        .map_err(|error| error.to_string())?;
    let response = client
        .head(format!("https://github.com{RELEASE_PATH}/latest"))
        .send()
        .await
        .map_err(|error| error.to_string())?;
    if !response.status().is_redirection() {
        return Err("Missing stable release redirect".to_owned());
    }
    response.headers().get(reqwest::header::LOCATION)
        .and_then(|location| location.to_str().ok())
        .map(str::to_owned)
        .ok_or_else(|| "Missing stable release location".to_owned())
}

#[tauri::command]
async fn save_export(
    app: AppHandle,
    window: WebviewWindow,
    filename: String,
    contents: String,
) -> Result<bool, String> {
    let extension = match filename.rsplit_once('.') {
        Some((_, "pdf")) => "pdf",
        Some((_, "json")) => "json",
        Some((_, "txt")) => "txt",
        _ => return Err("Unsupported export format".to_owned()),
    };
    if filename.split(['/', '\\']).count() != 1 || filename.chars().any(char::is_control) {
        return Err("Invalid filename".to_owned());
    }
    let bytes = STANDARD.decode(contents).map_err(|error| error.to_string())?;
    let Some(destination) = app
        .dialog()
        .file()
        .set_parent(&window)
        .set_file_name(filename)
        .add_filter(extension.to_uppercase(), &[extension])
        .blocking_save_file()
    else {
        return Ok(false);
    };
    let path = destination.into_path().map_err(|error| error.to_string())?;
    std::fs::write(path, bytes).map_err(|error| error.to_string())?;
    Ok(true)
}

#[tauri::command]
fn copy_map_code(app: AppHandle, code: String) -> Result<(), String> {
    app.clipboard().write_text(code).map_err(|error| error.to_string())
}

#[tauri::command]
fn open_reference(app: AppHandle, url: String) -> Result<(), String> {
    let destination = Url::parse(&url).map_err(|error| error.to_string())?;
    let github_release = destination.host_str() == Some("github.com")
        && destination.path().strip_prefix(RELEASE_PATH)
            .is_some_and(|suffix| suffix.is_empty() || suffix.starts_with("/download/app-v")
                || suffix.strip_prefix("/tag/app-v").is_some_and(is_release_version));
    let allowed = github_release || matches!(
        destination.host_str(),
        Some("www.tuesdayknightgames.com" | "www.mothershiprpg.ru")
    );
    if destination.scheme() != "https"
        || !allowed
        || !destination.username().is_empty()
        || destination.password().is_some()
        || destination.port().is_some()
    {
        return Err("Unsupported reference URL".to_owned());
    }
    app.opener()
        .open_url(destination.as_str(), None::<&str>)
        .map_err(|error| error.to_string())
}

fn is_release_version(value: &str) -> bool {
    let parts: Vec<_> = value.split('.').collect();
    (3..=4).contains(&parts.len()) && parts.iter().all(|part|
        (1..=8).contains(&part.len()) && part.bytes().all(|digit| digit.is_ascii_digit()))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            save_export,
            stable_release_location,
            native_update_choices,
            install_native_update,
            download_native_update,
            cancel_native_update,
            copy_map_code,
            open_reference,
            character_folder::character_folder,
            character_folder::choose_character_folder,
            character_folder::clear_character_folder,
            character_folder::write_character_copy
        ])
        .run(tauri::generate_context!())
        .expect("Flight Ledger failed to start");
}
