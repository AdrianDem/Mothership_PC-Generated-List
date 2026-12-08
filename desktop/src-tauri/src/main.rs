#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod character_folder;

use base64::{engine::general_purpose::STANDARD, Engine as _};
use tauri::{AppHandle, Url, WebviewWindow};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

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
    let release_path = "/AdrianDem/Mothership_PC-Generated-List/releases";
    let github_release = destination.host_str() == Some("github.com")
        && destination.path().strip_prefix(release_path)
            .is_some_and(|suffix| suffix.is_empty() || suffix.starts_with("/download/app-v"));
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

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            save_export,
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
