use std::{
    fs,
    io::{self, ErrorKind, Write},
    path::{Path, PathBuf},
};
use tauri::{AppHandle, Manager, WebviewWindow};
use tauri_plugin_dialog::DialogExt;
use tempfile::NamedTempFile;

fn folder_setting(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_config_dir()
        .map(|dir| dir.join("character-folder.txt"))
        .map_err(|error| error.to_string())
}

fn configured_folder(app: &AppHandle) -> Result<Option<PathBuf>, String> {
    match fs::read_to_string(folder_setting(app)?) {
        Ok(path) if Path::new(&path).is_absolute() => Ok(Some(PathBuf::from(path))),
        Ok(_) => Err("Character folder must be an absolute path".into()),
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

fn write_atomic(path: &Path, contents: &[u8]) -> io::Result<()> {
    let parent = path.parent().ok_or(ErrorKind::InvalidInput)?;
    let mut temporary = NamedTempFile::new_in(parent)?;
    temporary.write_all(contents)?;
    temporary.as_file().sync_all()?;
    temporary.persist(path).map_err(|error| error.error)?;
    Ok(())
}

fn remove_if_present(path: &Path) -> io::Result<()> {
    match fs::remove_file(path) {
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(()),
        result => result,
    }
}

#[tauri::command]
pub fn character_folder(app: AppHandle) -> Result<Option<String>, String> {
    configured_folder(&app).map(|path| path.map(|dir| dir.to_string_lossy().into_owned()))
}

#[tauri::command]
pub async fn choose_character_folder(
    app: AppHandle,
    window: WebviewWindow,
) -> Result<Option<String>, String> {
    let Some(selection) = app
        .dialog()
        .file()
        .set_parent(&window)
        .blocking_pick_folder()
    else {
        return Ok(None);
    };
    let folder = selection.into_path().map_err(|error| error.to_string())?;
    if !folder.is_absolute() || !folder.is_dir() {
        return Err("Choose an existing folder".into());
    }
    let value = folder.to_str().ok_or("The folder path cannot be stored as UTF-8")?;
    // Test the chosen directory before switching away from any existing choice.
    NamedTempFile::new_in(&folder).map_err(|error| error.to_string())?;
    let setting = folder_setting(&app)?;
    let parent = setting.parent().ok_or("Configuration directory missing")?;
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    write_atomic(&setting, value.as_bytes()).map_err(|error| error.to_string())?;
    Ok(Some(value.to_owned()))
}

#[tauri::command]
pub fn clear_character_folder(app: AppHandle) -> Result<(), String> {
    remove_if_present(&folder_setting(&app)?).map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn write_character_copy(
    app: AppHandle,
    id: String,
    contents: Option<String>,
) -> Result<(), String> {
    if id.is_empty()
        || id.len() > 64
        || !id.bytes().all(|byte| byte.is_ascii_hexdigit() || byte == b'-')
    {
        return Err("Invalid character identifier".into());
    }
    let Some(folder) = configured_folder(&app)? else {
        return Ok(());
    };
    let path = folder.join(format!("flight-ledger-character-{id}.json"));
    match contents {
        Some(contents) => write_atomic(&path, contents.as_bytes()),
        None => remove_if_present(&path),
    }
    .map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn replaces_character_copy_and_removes_it_idempotently() -> io::Result<()> {
        let folder = tempfile::tempdir()?;
        let copy = folder.path().join("flight-ledger-character-11aa.json");
        write_atomic(&copy, b"old sheet")?;
        write_atomic(&copy, b"new sheet")?;
        assert_eq!(fs::read(&copy)?, b"new sheet");
        remove_if_present(&copy)?;
        remove_if_present(&copy)?;
        assert!(!copy.exists());
        Ok(())
    }
}
