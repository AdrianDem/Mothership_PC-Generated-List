#[cfg(not(windows))]
use std::process::Command;
use std::{
    io::{Read, Seek, Write},
    path::Path,
    sync::{atomic::{AtomicBool, Ordering}, Mutex},
    time::Duration,
};
use reqwest::{redirect::Policy, Client, Response};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use tauri::{ipc::Channel, AppHandle, Manager};
use tempfile::{Builder, NamedTempFile};
use tokio::sync::oneshot;
#[cfg(windows)]
use windows_sys::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};

const API: &str = "https://api.github.com/repos/AdrianDem/Mothership_PC-Generated-List/releases";
const GITHUB: &str = "https://github.com";
const MAX_INSTALLER: usize = 100 * 1024 * 1024;
static DOWNLOADING: AtomicBool = AtomicBool::new(false);
static CANCEL: Mutex<Option<oneshot::Sender<()>>> = Mutex::new(None);
static READY: Mutex<Option<PreparedInstaller>> = Mutex::new(None);

struct PreparedInstaller {
    version: String,
    digest: String,
    suffix: String,
    file: NamedTempFile,
}

fn client(timeout: u64) -> Result<Client, String> {
    Client::builder()
        .https_only(true)
        .redirect(Policy::custom(|attempt| {
            let url = attempt.url();
            if attempt.previous().len() < 5
                && url.scheme() == "https"
                && url.port().is_none()
                && matches!(url.host_str(), Some("github.com" | "release-assets.githubusercontent.com" | "objects.githubusercontent.com"))
            {
                attempt.follow()
            } else {
                attempt.error("Unexpected redirect")
            }
        }))
        .timeout(Duration::from_secs(timeout))
        .user_agent("Flight Ledger")
        .build()
        .map_err(|error| error.to_string())
}

fn encoded_version(version: &str) -> Option<[u32; 4]> {
    let parts: Vec<_> = version.split('.').collect();
    if !(3..=4).contains(&parts.len()) {
        return None;
    }
    let mut result = [0; 4];
    for (index, part) in parts.iter().enumerate() {
        if part.is_empty() || part.len() > 8 || !part.bytes().all(|byte| byte.is_ascii_digit())
            || (part.len() > 1 && part.starts_with('0')) {
            return None;
        }
        result[index] = part.parse().ok()?;
    }
    if parts.len() == 4 && result[3] == 0 {
        return None;
    }
    Some(result)
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Build { Windows, Mac, Deb, Arch, AppImage }

fn platform() -> Build {
    if cfg!(windows) { return Build::Windows; }
    if cfg!(target_os="macos") { return Build::Mac; }
    if std::env::var_os("APPIMAGE").is_some() { return Build::AppImage; }
    let distro=std::fs::read_to_string("/etc/os-release").unwrap_or_default();
    if distro.lines().filter_map(|line|line.strip_prefix("ID=").or_else(||line.strip_prefix("ID_LIKE=")))
        .flat_map(|line|line.trim_matches('"').split_whitespace())
        .any(|name|name=="arch"||name=="manjaro") {
        Build::Arch
    } else { Build::Deb }
}

impl Build {
    fn names(self,version:&str) -> Vec<String> {
        match self {
            Self::Windows=>vec![format!("Flight.Ledger_{version}_x64-setup.exe")],
            Self::Mac=>vec![format!("Flight.Ledger_{version}_universal.pkg"),format!("Flight.Ledger_{version}_universal.dmg")],
            Self::Deb=>vec![format!("Flight.Ledger_{version}_amd64.deb")],
            Self::Arch=>vec![format!("flight-ledger-{version}-1-x86_64.pkg.tar.zst"),format!("flight-ledger-{version}-2-x86_64.pkg.tar.zst")],
            Self::AppImage=>vec![format!("Flight.Ledger_{version}_amd64.AppImage")]
        }
    }

    fn version(self,asset:&str) -> Option<String> {
        let version=if self==Self::Arch {
            asset.strip_prefix("flight-ledger-")?.strip_suffix("-x86_64.pkg.tar.zst")?.rsplit_once('-')?.0
        } else {
            let tail=asset.strip_prefix("Flight.Ledger_")?;
            match self {
                Self::Windows=>tail.strip_suffix("_x64-setup.exe")?,
                Self::Mac=>tail.strip_suffix("_universal.pkg").or_else(||tail.strip_suffix("_universal.dmg"))?,
                Self::Deb=>tail.strip_suffix("_amd64.deb")?,
                Self::AppImage=>tail.strip_suffix("_amd64.AppImage")?,
                Self::Arch=>return None,
            }
        };
        encoded_version(version)?;
        Some(version.to_owned())
    }
}

fn belongs_to_tag(version:&str, release_tag:&str) -> bool {
    if release_tag==tag(version) { return true; }
    version.matches('.').count()==3
        && version.rsplit_once('.').is_some_and(|(base,_)|release_tag==tag(base))
}

fn tag(version: &str) -> String { format!("app-v{version}") }

fn sha_text(value: &str) -> Option<String> {
    let hex=value.strip_prefix("sha256:")?;
    (hex.len()==64 && hex.bytes().all(|byte|byte.is_ascii_hexdigit()))
        .then(|| hex.to_ascii_lowercase())
}

async fn get_text(client: &Client, url: &str, limit: usize) -> Result<String, String> {
    let response = client.get(url).send().await.map_err(|error|error.to_string())?
        .error_for_status().map_err(|error|error.to_string())?;
    let mut buffer=Vec::new();
    stream(response,limit,|data| { buffer.extend_from_slice(data); Ok(()) }).await?;
    String::from_utf8(buffer).map_err(|error|error.to_string())
}

async fn stream(
    mut response: Response, limit: usize, mut consume: impl FnMut(&[u8]) -> Result<(), String>,
) -> Result<(), String> {
    let mut remaining=limit;
    while let Some(chunk)=response.chunk().await.map_err(|error|error.to_string())? {
        remaining=remaining.checked_sub(chunk.len()).ok_or("Download is too large")?;
        consume(&chunk)?;
    }
    Ok(())
}

async fn release_json(client: &Client, path: &str) -> Result<Value, String> {
    let body=get_text(client,&format!("{API}{path}"),2*1024*1024).await?;
    serde_json::from_str(&body).map_err(|error|error.to_string())
}

fn matching_asset<'a>(release: &'a Value, version: &str, build: Build) -> Option<(&'a str,&'a Value)> {
    if release["draft"].as_bool()!=Some(false) || !belongs_to_tag(version,release["tag_name"].as_str()?) {
        return None;
    }
    let assets=release["assets"].as_array()?;
    build.names(version).iter().find_map(|name|assets.iter().find_map(|asset|{
        let published=asset["name"].as_str()?;
        (asset["state"].as_str()==Some("uploaded") && published==name).then_some((published,asset))
    }))
}

fn tag_links(html: &str) -> Vec<String> {
    let marker=format!("href=\"{}/tag/app-v",super::RELEASE_PATH);
    html.split(&marker).skip(1).filter_map(|suffix| {
        let version=suffix.split_once('"')?.0;
        encoded_version(version)?;
        Some(version.to_owned())
    }).collect()
}

struct ReleaseChoice {
    version: String,
    tag: String,
    beta: bool,
}

#[tauri::command]
pub async fn native_update_choices() -> Result<Vec<Value>, String> {
    let http=client(7)?;
    let build=platform();
    let mut choices=match release_json(&http,"?per_page=30").await {
        Ok(releases) => {
            let mut found=Vec::new();
            for release in releases.as_array().ok_or("Invalid release list")? {
                if release["draft"].as_bool()!=Some(false) {continue;}
                let Some(release_tag)=release["tag_name"].as_str() else {continue;};
                let Some(assets)=release["assets"].as_array() else {continue;};
                for asset in assets {
                    if asset["state"].as_str()!=Some("uploaded") {continue;}
                    if let Some(version)=asset["name"].as_str().and_then(|name|build.version(name)) {
                        if belongs_to_tag(&version,release_tag) {
                            let beta=release["prerelease"].as_bool().unwrap_or(true)||release_tag!=tag(&version);
                            found.push(ReleaseChoice{version,tag:release_tag.to_owned(),beta});
                        }
                    }
                }
            }
            found
        }
        Err(_) => {
            let page=get_text(&http,&format!("{GITHUB}{}",super::RELEASE_PATH),2*1024*1024).await?;
            let latest=super::stable_release_location().await.ok();
            tag_links(&page).into_iter().map(|version|{
                let release_tag=tag(&version);
                let beta=version.matches('.').count()==3
                    && !latest.as_deref().is_some_and(|url|url.ends_with(&format!("/tag/{release_tag}")));
                ReleaseChoice{version,tag:release_tag,beta}
            }).collect()
        }
    };
    choices.sort_by_key(|choice|(std::cmp::Reverse(encoded_version(&choice.version)),choice.beta));
    choices.dedup_by(|a,b|a.version==b.version);
    Ok(choices.into_iter().map(|choice|json!({
        "version": choice.version,
        "tag": choice.tag,
        "beta": choice.beta,
    })).collect())
}

fn page_digest(html: &str, release_tag: &str, asset: &str) -> Option<String> {
    let href=format!("href=\"{}/download/{release_tag}/{asset}\"",super::RELEASE_PATH);
    let (_, after)=html.split_once(&href)?;
    let row=after.split_once("</li>")?.0;
    let marker=format!("aria-label=\"Copy to clipboard digest for {asset}\"");
    let (_, control)=row.split_once(&marker)?;
    let (_, value)=control.split_once("value=\"")?;
    sha_text(value.split_once('"')?.0)
}

fn hex_digest(hash: Sha256) -> String {
    hash.finalize().iter().map(|byte| format!("{byte:02x}")).collect()
}

async fn find_asset(version:&str,build:Build) -> Result<(String,String,String),String> {
    let http=client(10)?;
    let mut tags=vec![tag(version)];
    if version.matches('.').count()==3 {
        tags.push(tag(version.rsplit_once('.').unwrap().0));
    }
    for release_tag in tags {
        match release_json(&http,&format!("/tags/{release_tag}")).await {
            Ok(release) => {
                if let Some((name,asset))=matching_asset(&release,version,build) {
                    if let Some(digest)=asset["digest"].as_str().and_then(sha_text) {
                        return Ok((release_tag,name.to_owned(),digest));
                    }
                }
            }
            Err(_) => {
                if let Ok(page)=get_text(&http,&format!("{GITHUB}{}/expanded_assets/{release_tag}",super::RELEASE_PATH),512*1024).await {
                    for asset in build.names(version) {
                        if let Some(digest)=page_digest(&page,&release_tag,&asset) {
                            return Ok((release_tag,asset,digest));
                        }
                    }
                }
            }
        }
    }
    Err("No published SHA-256 for this installer".to_owned())
}

async fn fetch_installer(
    release_tag:&str, asset:&str, expected:String, destination:&mut NamedTempFile,
    progress: impl Fn(usize,Option<u64>),
) -> Result<String,String> {
    let download=client(120)?;
    let url=format!("{GITHUB}{}/download/{release_tag}/{asset}",super::RELEASE_PATH);
    let response=download.get(url).send().await.map_err(|error|error.to_string())?
        .error_for_status().map_err(|error|error.to_string())?;
    let total=response.content_length();
    let mut received=0;
    let mut last_report=0;
    let mut hash=Sha256::new();
    progress(received,total);
    stream(response,MAX_INSTALLER,|bytes| {
        hash.update(bytes);
        destination.write_all(bytes).map_err(|error|error.to_string())?;
        received+=bytes.len();
        if received-last_report>=64*1024 {
            progress(received,total);
            last_report=received;
        }
        Ok(())
    }).await?;
    if hex_digest(hash)!=expected {
        return Err("Installer checksum mismatch".to_owned());
    }
    destination.as_file().sync_all().map_err(|error|error.to_string())?;
    progress(received,total);
    Ok(expected)
}

#[cfg(windows)]
fn launch(path:&Path,_suffix:&str) -> Result<bool,String> {
    use std::os::windows::ffi::OsStrExt;
    let executable=std::env::current_exe().map_err(|error|error.to_string())?;
    let directory=executable.parent().ok_or("Unknown installation directory")?;
    let wide=|value: &std::ffi::OsStr| value.encode_wide().chain([0]).collect::<Vec<_>>();
    let mut args=std::ffi::OsString::from("/P /UPDATE /R /D=");
    args.push(directory);
    let operation=wide(std::ffi::OsStr::new("open"));
    let file=wide(path.as_os_str());
    let parameters=wide(&args);
    let result=unsafe {
        ShellExecuteW(std::ptr::null_mut(),operation.as_ptr(),file.as_ptr(),parameters.as_ptr(),std::ptr::null(),SW_SHOWNORMAL)
    } as isize;
    if result<=32 {
        return Err(format!("Windows could not start the installer ({result})"));
    }
    Ok(true)
}

#[cfg(target_os="macos")]
fn launch(path:&Path,_suffix:&str) -> Result<bool,String> {
    let opened=Command::new("/usr/bin/open").arg(path).status().map_err(|error|error.to_string())?;
    if !opened.success() {return Err("macOS did not open the installer".to_owned());}
    Ok(false)
}

#[cfg(target_os="linux")]
fn launch(path:&Path,suffix:&str) -> Result<bool,String> {
    use std::os::unix::fs::PermissionsExt;
    if suffix==".AppImage" {
        let installed=std::env::var_os("APPIMAGE").map(std::path::PathBuf::from).ok_or("Missing AppImage path")?;
        let folder=installed.parent().ok_or("Missing AppImage directory")?;
        let mut replacement=Builder::new().prefix(".flight-ledger-").tempfile_in(folder).map_err(|error|error.to_string())?;
        let mut downloaded=std::fs::File::open(path).map_err(|error|error.to_string())?;
        std::io::copy(&mut downloaded,&mut replacement).map_err(|error|error.to_string())?;
        replacement.as_file().set_permissions(std::fs::Permissions::from_mode(0o755)).map_err(|error|error.to_string())?;
        replacement.as_file().sync_all().map_err(|error|error.to_string())?;
        replacement.persist(&installed).map_err(|error|error.to_string())?;
        let mut child=Command::new(&installed);
        for name in ["APPIMAGE","APPDIR","OWD","ARGV0"] {child.env_remove(name);}
        child.spawn().map_err(|error|error.to_string())?;
        return Ok(true);
    }
    let mut command=Command::new("/usr/bin/pkexec");
    if suffix==".deb" {
        command.args(["/usr/bin/apt-get","--yes","--allow-downgrades","install"]);
    } else {
        command.args(["/usr/bin/pacman","-U","--noconfirm"]);
    }
    let installed=command.arg(path).status().map_err(|error|error.to_string())?;
    if !installed.success() {return Err("The system package manager did not install the update".to_owned());}
    let app=std::env::current_exe().map_err(|error|error.to_string())?;
    Command::new(app).spawn().map_err(|error|error.to_string())?;
    Ok(true)
}

fn package_suffix(asset:&str) -> Option<&'static str> {
    [".pkg.tar.zst",".exe",".deb",".AppImage",".pkg",".dmg"].into_iter().find(|suffix|asset.ends_with(suffix))
}

#[tauri::command]
pub async fn download_native_update(
    app: AppHandle, version: String, on_progress: Channel<Value>,
) -> Result<bool, String> {
    if encoded_version(&version).is_none() {
        return Err("Invalid release version".to_owned());
    }
    if DOWNLOADING.swap(true,Ordering::AcqRel) {
        return Err("An update is already in progress".to_owned());
    }
    READY.lock().unwrap().take();
    let (sender, receiver)=oneshot::channel();
    *CANCEL.lock().unwrap()=Some(sender);
    let transfer=async {
        let cache=app.path().app_cache_dir().map_err(|error|error.to_string())?;
        std::fs::create_dir_all(&cache).map_err(|error|error.to_string())?;
        let (release_tag,asset,expected)=find_asset(&version,platform()).await?;
        let suffix=package_suffix(&asset).ok_or("Unsupported installer format")?.to_owned();
        let mut file=Builder::new().prefix("Flight-Ledger-update-").suffix(&suffix)
            .tempfile_in(cache).map_err(|error|error.to_string())?;
        let digest=fetch_installer(&release_tag,&asset,expected,&mut file,|received,total|{
            let _=on_progress.send(json!({"received":received,"total":total}));
        }).await?;
        Ok(PreparedInstaller{file,version,digest,suffix})
    };
    let outcome=tokio::select! {
        biased;
        _=receiver=>Ok(None),
        result=transfer=>result.map(Some)
    };
    // Update the staged file and cancellation state together.
    let mut cancel=CANCEL.lock().unwrap();
    let cancelled=cancel.take().is_none();
    let result=if cancelled {Ok(false)} else {
        outcome.map(|prepared|{
            let downloaded=prepared.is_some();
            *READY.lock().unwrap()=prepared;
            downloaded
        })
    };
    DOWNLOADING.store(false,Ordering::Release);
    result
}

#[tauri::command]
pub fn cancel_native_update() {
    let mut cancel=CANCEL.lock().unwrap();
    if let Some(sender)=cancel.take() {
        let _=sender.send(());
    }
    READY.lock().unwrap().take();
}

fn check_file(file: &mut NamedTempFile, digest: &str) -> Result<(), String> {
    file.rewind().map_err(|error|error.to_string())?;
    let mut hash=Sha256::new();
    let mut bytes=[0;64*1024];
    let mut remaining=MAX_INSTALLER;
    loop {
        let count=file.read(&mut bytes).map_err(|error|error.to_string())?;
        if count==0 {break;}
        remaining=remaining.checked_sub(count).ok_or("Installer is too large")?;
        hash.update(&bytes[..count]);
    }
    if hex_digest(hash)!=digest {
        return Err("Installer checksum mismatch".to_owned());
    }
    Ok(())
}

#[tauri::command]
pub async fn install_native_update(app: AppHandle, version: String) -> Result<(), String> {
    let Some(mut installer)=READY.lock().unwrap().take() else {
        return Err("Download the installer first".to_owned());
    };
    if installer.version!=version {
        return Err("The downloaded installer is for a different version".to_owned());
    }
    check_file(&mut installer.file,&installer.digest)?;
    let path=installer.file.into_temp_path().keep().map_err(|error|error.to_string())?;
    let installed=tauri::async_runtime::spawn_blocking(move||{
        let result=launch(&path,&installer.suffix);
        if result.is_err()||cfg!(target_os="linux"){let _=std::fs::remove_file(path);}
        result
    }).await.map_err(|error|error.to_string())??;
    if installed {app.exit(0);}

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn compares_stable_and_beta_versions() {
        assert!(encoded_version("1.0.7.2")>encoded_version("1.0.7"));
        assert!(encoded_version("1.0.8")>encoded_version("1.0.7.99"));
        assert!(encoded_version("1.0.7.0").is_none());
        assert!(encoded_version("1.0.7/").is_none());
    }
    #[test]
    #[ignore = "Downloads a real published installer without launching it"]
    fn verifies_a_real_release() {
        tauri::async_runtime::block_on(async {
            let mut file=NamedTempFile::new().unwrap();
            let (tag,asset,expected)=find_asset("1.0.7",platform()).await.unwrap();
            let digest=fetch_installer(&tag,&asset,expected,&mut file,|_,_|{}).await.unwrap();
            check_file(&mut file,&digest).unwrap();
            assert!(file.as_file().metadata().unwrap().len()>1024);
        });
    }
}
