Object.assign(words,{
  checkUpdates:"Проверить обновления|Check for updates", updateChecking:"Проверяем GitHub…|Checking GitHub…",
  updateCurrent:"Установленная версия|Installed version", updateAvailable:"Доступна версия|Version available",
  updateLatest:"У вас актуальная версия.|You are up to date.", updateOpen:"Открыть GitHub Releases|Open GitHub Releases",
  updateMissing:"Установщик для вашей системы пока недоступен. Проверьте файлы на странице релиза.|An installer for your system is currently unavailable. Check the release page for files.",
  updateError:"Не удалось проверить обновления. Попробуйте позже или откройте GitHub Releases.|The update check failed. Try again later or open GitHub Releases.",
  updateInstall:"Скачайте файл и установите обновление поверх текущей версии.|Download the file and install the update over your current version.",
  updateRelease:"Открыть страницу обновления|Open update release",
  updateFile:"Скачать|Download"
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

async function checkUpdates() {
  const installed=document.documentElement.dataset.version;
  modal.innerHTML=`<h2>${t("checkUpdates")}</h2><p>${t("updateCurrent")} <b>${esc(installed)}</b></p>
    <div id="update-result" aria-live="polite"><p>${t("updateChecking")}</p></div>
    <div class="actions">${releaseLink(releasePage,t("updateOpen"))}${button("done","close")}</div>`;
  modal.showModal();
  const result=modal.querySelector("#update-result");
  try {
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
