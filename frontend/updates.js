Object.assign(words,{
  checkUpdates:"Проверить обновления|Check for updates", updateChecking:"Проверяем GitHub…|Checking GitHub…",
  updateCurrent:"Установленная версия|Installed version", updateAvailable:"Доступна версия|Version available",
  updateLatest:"У вас актуальная версия.|You are up to date.", updateOpen:"Открыть GitHub Releases|Open GitHub Releases",
  updateMissing:"Установщик для вашей системы пока недоступен. Проверьте файлы на странице релиза.|An installer for your system is currently unavailable. Check the release page for files.",
  updateError:"Не удалось проверить обновления. Попробуйте позже или откройте GitHub Releases.|The update check failed. Try again later or open GitHub Releases.",
  updateInstall:"Скачайте файл и установите обновление поверх текущей версии.|Download the file and install the update over your current version.",
  updateRelease:"Открыть страницу обновления|Open update release",
  updateFile:"Скачать|Download",
  updateVersionChoice:"Версия для установки|Version to install",
  updateChoose:"Выберите версию|Choose a version",
  updateStable:"Стабильная|Stable", updateBeta:"ЗБТ|Beta",
  updateInstallNow:"Установить|Install",
  updateDownload:"Скачать|Download", updateReady:"Установщик проверен и готов к запуску.|The installer is verified and ready.",
  updateCancelled:"Загрузка отменена.|Download cancelled.", updateChannels:"Канал обновлений|Update channel",
  updateNoReleases:"В этом канале нет доступных сборок.|No releases in this channel.",
  updateBootAction:"Обновить|Update", updateCloseNotice:"Закрыть уведомление|Dismiss update notification",
  updateLatestStable:"Последняя стабильная версия|Latest stable version",
  updateInstalling:"Скачиваем и проверяем установщик…|Downloading and verifying the installer…",
  updateInstallFailed:"Не удалось скачать, проверить или запустить установщик. Повторите попытку или откройте релиз на GitHub.|Could not download, verify, or start the installer. Try again or open the release on GitHub.",
  updateRestart:"Подтвердите установку в системном окне, если оно появится.|Confirm installation when prompted by your operating system.",
  updateAllowInstall:"Разрешите установку для Flight Ledger в настройках Android, затем снова нажмите «Установить».|Allow Flight Ledger to install apps in Android settings, then choose Install again.",
  updateHandedOff:"Установщик открыт. Завершите установку в системном окне.|Installer opened. Complete installation in the system dialog.",
  updateBrowserHelp:"Скачайте выбранный HTML-файл и откройте его в браузере.|Download the selected HTML file and open it in your browser."
});

const releaseRepository="AdrianDem/Mothership_PC-Generated-List";
const releasePage=`https://github.com/${releaseRepository}/releases`;
const latestReleaseApi=`https://api.github.com/repos/${releaseRepository}/releases/latest`;
const stableTag=/^app-v(\d{1,8}\.\d{1,8}\.\d{1,8})$/;

function isNewerVersion(candidate,installed) {
  const currentParts=installed.split(".").slice(0,3).map(Number);
  const newParts=candidate.split(".").map(Number);
  const different=newParts.findIndex((part,index)=>part!==currentParts[index]);
  return different!==-1&&newParts[different]>currentParts[different];
}

function releaseInstallers(assets,version,platform) {
  const windows=`flight-ledger_${version}_x64-setup.exe`;
  const macos=`flight-ledger_${version}_universal`;
  const linux=`flight-ledger_${version}_amd64`;
  const android=`flight-ledger-${version}-android.apk`;
  const arch=new RegExp(`^flight-ledger-${version.replaceAll(".","\\.")}-\\d+(?:\\.\\d+)?-x86_64\\.pkg\\.tar\\.zst$`);
  return assets.filter(asset=>{
    if(asset?.state!=="uploaded"||typeof asset.name!=="string")return false;
    const name=asset.name.toLowerCase().replace(/^flight[._ -]ledger/,"flight-ledger");
    if(/android/i.test(platform))return name===android;
    if(/windows/i.test(platform))return name===windows;
    if(/macintosh|mac os/i.test(platform))return name===`${macos}.pkg`||name===`${macos}.dmg`;
    if(/linux/i.test(platform))return name===`${linux}.deb`||name===`${linux}.appimage`||arch.test(name);
    return false;
  });
}

function releaseLink(url,label) {
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
}

async function findStableRelease() {
  const request=new AbortController();
  const timeout=setTimeout(()=>request.abort(),5000);
  try {
    const response=await fetch(latestReleaseApi,{credentials:"omit",redirect:"error",cache:"no-store",signal:request.signal});
    if(!response.ok)throw Error("GitHub release request failed");
    const release=await response.json();
    const version=stableTag.exec(release?.tag_name)?.[1];
    if(!version||release.draft||release.prerelease||!Array.isArray(release.assets))throw Error("Invalid release");
    return {version,assets:release.assets};
  } catch(error) {
    if(typeof nativeInvoke!=="function")throw error;
    const location=await nativeInvoke("stable_release_location",{});
    const prefix=releasePage+"/tag/";
    const version=typeof location==="string"&&location.startsWith(prefix)
      ?stableTag.exec(location.slice(prefix.length))?.[1]:null;
    if(!version)throw Error("Invalid stable release redirect");
    return {version,assets:null};
  } finally {
    clearTimeout(timeout);
  }
}

const desktopUpdater=()=>typeof window.__TAURI__?.core?.Channel==="function";
const nativeUpdater=()=>desktopUpdater()||typeof window.flightLedgerBack==="function";
const updateChannel=()=>desktopUpdater()?new window.__TAURI__.core.Channel():{onmessage:null};

async function browserUpdateChoices() {
  const response=await fetch(latestReleaseApi.replace(/\/latest$/,"?per_page=30"),{
    credentials:"omit",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000)
  });
  if(!response.ok)throw Error("Could not read release catalog");
  const releases=await response.json();
  const links=new Map();
  for(const release of releases) {
    if(release.draft||!/^app-v\d+\.\d+\.\d+(?:\.\d+)?$/.test(release.tag_name))continue;
    const tagged=release.tag_name.slice(5);
    for(const asset of release.assets||[]) {
      if(asset.state!=="uploaded")continue;
      const version=asset.name==="Flight-Ledger.html"?tagged:
        /^Flight-Ledger-(\d+\.\d+\.\d+\.\d+)\.html$/.exec(asset.name)?.[1];
      if(!version||!(version===tagged||version.split(".").slice(0,3).join(".")===tagged))continue;
      links.set(version,`${releasePage}/download/${release.tag_name}/${encodeURIComponent(asset.name)}`);
    }
  }
  return links;
}

const betaRelease=version=>version.split(".").length===4;
let stableUpdateVersion="";

function releaseVersionPicker(versions,result,htmlLinks=null) {
  const available=versions.filter(value=>/^\d{1,8}\.\d{1,8}\.\d{1,8}(?:\.\d{1,8})?$/.test(value));
  let beta=!available.some(version=>!betaRelease(version)), phase="idle", cancelled=false;
  result.innerHTML=`<div class="actions update-channels" role="group" aria-label="${t("updateChannels")}">
    <button type="button" data-channel="stable">${t("updateStable")}</button>
    <button type="button" data-channel="beta">${t("updateBeta")}</button></div>
    <label>${t("updateVersionChoice")}<select id="update-version"></select></label>
    <div id="update-progress" hidden><progress max="100" aria-label="${t("updateInstalling")}"></progress><span></span></div>
    <p id="install-update-status" role="status"></p>
    <div class="actions"><button type="button" class="primary" id="download-update" ${htmlLinks?"hidden":""}>${t("updateDownload")}</button>
    <a class="button" id="download-html" target="_blank" rel="noopener noreferrer" hidden>${t("updateDownload")}</a>
    <button type="button" class="primary" id="install-update" hidden>${t("updateInstallNow")}</button>
    <button type="button" id="cancel-update" hidden>${t("cancel")}</button>
    <a target="_blank" rel="noopener noreferrer" id="selected-update-release" hidden>${t("updateRelease")}</a></div>`;
  const select=result.querySelector("#update-version"), install=result.querySelector("#install-update");
  const download=result.querySelector("#download-update"), cancel=result.querySelector("#cancel-update");
  const htmlDownload=result.querySelector("#download-html");
  const status=result.querySelector("#install-update-status"), link=result.querySelector("#selected-update-release");
  const progress=result.querySelector("#update-progress");
  const channels=[...result.querySelectorAll("[data-channel]")];
  const close=modal.querySelector('[data-action="close"]');
  const idleMessage=()=>status.textContent=!select.value?t("updateNoReleases"):
    select.value===document.documentElement.dataset.version?t("updateLatest"):htmlLinks?t("updateBrowserHelp"):"";
  const refresh=()=>{
    const busy=phase==="downloading"||phase==="installing"||phase==="clearing";
    for(const channel of channels){
      channel.disabled=busy;
      channel.setAttribute("aria-pressed",String((channel.dataset.channel==="beta")===beta));
    }
    select.disabled=busy||!select.value;
    download.hidden=Boolean(htmlLinks)||phase==="ready"||phase==="installing";
    htmlDownload.hidden=!htmlLinks||!select.value;
    if(htmlLinks&&select.value)htmlDownload.href=htmlLinks.get(select.value);
    download.disabled=busy||!select.value;
    install.hidden=phase!=="ready"&&phase!=="installing";
    install.disabled=phase!=="ready";
    cancel.hidden=phase!=="downloading";
    close.disabled=busy;
    progress.hidden=phase!=="downloading";
    link.hidden=!select.value||busy;
    if(select.value){
      const assetUrl=htmlLinks?.get(select.value);
      const assetTag=assetUrl?.split("/download/")[1]?.split("/")[0];
      link.href=assetTag?`${releasePage}/tag/${assetTag}`:
        betaRelease(select.value)?releasePage:`${releasePage}/tag/app-v${select.value}`;
    }
  };
  const cancelNative=()=>nativeInvoke("cancel_native_update",{}).catch(error=>console.warn(error));
  const resetSelection=()=>{
    select.innerHTML=available.filter(version=>betaRelease(version)===beta).map(version=>option(version,version)).join("")
      ||option("","updateChoose");
    idleMessage();refresh();
  };
  const discardReady=async()=>{
    if(phase==="ready"){
      phase="clearing";refresh();
      await cancelNative();
    }
    phase="idle";
  };
  for(const channel of channels)channel.addEventListener("click",async()=>{
    if((channel.dataset.channel==="beta")===beta)return;
    await discardReady();
    beta=channel.dataset.channel==="beta";
    resetSelection();
  });
  select.addEventListener("change",async()=>{
    await discardReady();
    idleMessage();refresh();
  });
  modal.addEventListener("cancel",event=>{
    if(phase==="downloading"||phase==="installing"||phase==="clearing")event.preventDefault();
  },{signal:resultUpdateScope()});
  modal.addEventListener("close",()=>{if(phase==="ready")cancelNative();},{once:true});
  cancel.addEventListener("click",()=>{
    cancelled=true;
    cancel.disabled=true;
    void cancelNative();
  });
  download.addEventListener("click",async()=>{
    if(!select.value||phase!=="idle")return;
    phase="downloading";cancelled=false;cancel.disabled=false;refresh();
    status.textContent=t("updateInstalling");
    const bar=progress.querySelector("progress"), counter=progress.querySelector("span");
    bar.removeAttribute("value");counter.textContent="";
    const channel=updateChannel();
    channel.onmessage=({received,total})=>{
      if(phase!=="downloading"||cancelled||!total)return;
      const percent=Math.round(received*100/total);
      bar.value=percent;
      counter.textContent=`${percent}%`;
    };
    try {
      const prepared=await nativeInvoke("download_native_update",{version:select.value,onProgress:channel});
      if(cancelled||!prepared){
        if(prepared)await cancelNative();
        status.textContent=t("updateCancelled");
        phase="idle";
      }else {
        phase="ready";
        status.textContent=t("updateReady");
      }
    } catch(error) {
      console.warn("Could not download update",error);
      phase="idle";
      status.textContent=t(cancelled?"updateCancelled":"updateInstallFailed");
    }
    refresh();
    (phase==="ready"?install:download).focus();
  });
  install.addEventListener("click",async()=>{
    if(phase!=="ready")return;
    phase="installing";refresh();
    status.textContent=t("updateRestart");
    try {
      await characterWrites;
      await folderWrites;
      const opened=await nativeInvoke("install_native_update",{version:select.value});
      phase=opened===false?"ready":"idle";refresh();
      status.textContent=t(opened===false?"updateAllowInstall":"updateHandedOff");
    } catch(error) {
      console.warn("Could not start update",error);
      phase="idle";refresh();
      status.textContent=t("updateInstallFailed");
    }
  });
  resetSelection();
}

function resultUpdateScope() {
  const lifetime=new AbortController();
  modal.addEventListener("close",()=>lifetime.abort(),{once:true});
  return lifetime.signal;
}

function refreshUpdateNotice() {
  if(!stableUpdateVersion)return;
  const notice=$("#update-notice");
  if(!notice)return;
  notice.innerHTML=`<span><strong>${t("updateAvailable")} ${esc(stableUpdateVersion)}</strong></span>
    ${button("updateBootAction","checkUpdates")}
    ${button("×","dismissUpdateNotice","","",`aria-label="${t("updateCloseNotice")}"`)}`;
}

async function checkStartupUpdate() {
  try {
    const versions=nativeUpdater()?await nativeInvoke("native_update_choices",{}):[...(await browserUpdateChoices()).keys()];
    const latest=versions.find(version=>stableTag.test("app-v"+version));
    if(!latest)return;
    stableUpdateVersion=latest;
    if(isNewerVersion(latest,document.documentElement.dataset.version)) {
      $("#update-notice").hidden=false;
      refreshUpdateNotice();
    }
    if(mainView==="settings")renderSettings();
  } catch(error) {
    console.warn("Could not check for an update at startup",error);
  }
}

async function checkUpdates() {
  const installed=document.documentElement.dataset.version;
  modal.innerHTML=`<h2>${t("checkUpdates")}</h2><p>${t("updateCurrent")} <b>${esc(installed)}</b></p>
    <div id="update-result" aria-live="polite"><p>${t("updateChecking")}</p></div>
    <div class="actions">${releaseLink(releasePage,t("updateOpen"))}${button("done","close")}</div>`;
  modal.showModal();
  const result=modal.querySelector("#update-result");
  try {
    try {
      if(nativeUpdater()){
        releaseVersionPicker(await nativeInvoke("native_update_choices",{}),result);
      }else{
        const htmlLinks=await browserUpdateChoices();
        releaseVersionPicker([...htmlLinks.keys()],result,htmlLinks);
      }
      return;
    } catch(error) {
      console.warn("Could not list releases",error);
    }
    const {version,assets}=await findStableRelease();
    if(!isNewerVersion(version,installed)) {
      result.textContent=t("updateLatest");
      return;
    }
    if(!assets) {
      result.innerHTML=`<p><b>${t("updateAvailable")} ${version}</b></p>
        <p>${releaseLink(`${releasePage}/tag/app-v${version}`,t("updateRelease"))}</p>`;
      return;
    }
    const installers=releaseInstallers(assets,version,navigator.userAgent);
    const links=installers.map(({name})=>`<li>${releaseLink(`${releasePage}/download/app-v${version}/${encodeURIComponent(name)}`,`${t("updateFile")} ${name}`)}</li>`);
    result.innerHTML=`<p><b>${t("updateAvailable")} ${version}</b></p>${links.length?
      `<p>${t("updateInstall")}</p><ul>${links.join("")}</ul>` : `<p>${t("updateMissing")}</p>`}`;
  } catch {
    result.textContent=t("updateError");
  }
}
