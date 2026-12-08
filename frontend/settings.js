Object.assign(words,{
  settings:"Настройки|Settings", updates:"Обновления|Updates", appMode:"Режим приложения|App mode",
  modePlayer:"Игрок|Player", modeGm:"ГМ|Warden", gmEnableHelp:"В режиме ГМ доступен раздел генераторов событий.|Warden mode adds an event generator section.",
  themeDark:"Тёмная|Dark", themeLight:"Светлая|Light", themeSystem:"Системная|System",
  settingsVersion:"Версия приложения|App version",
  settingsStorage:"Сохранение персонажей|Character storage",
  characterFolderHelp:"Выберите папку для автосохранения копий листов. Приложение хранит рабочие данные на устройстве, а в выбранной папке обновляет отдельный JSON каждого персонажа. Эти файлы можно импортировать обратно.|Choose a folder for automatic character copies. The app keeps its working data on this device and updates one JSON per character in the chosen folder. These files can be imported back into the app.",
  characterFolderUnavailable:"Выбор папки доступен в настольном приложении. Здесь можно скачать резервную копию JSON.|Folder selection is available in the desktop app. You can download a JSON backup here.",
  characterFolderOff:"Папка автосохранения не выбрана.|No automatic save folder selected.",
  characterFolderChoose:"Выбрать папку|Choose folder", characterFolderClear:"Отключить папку|Disconnect folder",
  characterFolderCopyAll:"Скопировать все листы|Copy all sheets",
  characterFolderError:"Не удалось записать копии в папку. Листы сохранены в приложении.|Could not write copies to the folder. Your sheets are saved in the app.",
  characterFolderReadError:"Не удалось прочитать настройку папки.|Could not read the folder setting."
});

const themes={dark:"themeDark",light:"themeLight",system:"themeSystem"};
let appMode="player";
try { if(localStorage.getItem("flight-ledger-mode")==="gm")appMode="gm"; } catch {}

function changeAppMode(value) {
  if(value!=="player"&&value!=="gm")return;
  try {localStorage.setItem("flight-ledger-mode",value);} catch {notify("storageError");}
  appMode=value;
  render();
  main.querySelector(`[data-action="appMode"][data-value="${value}"]`)?.focus();
}

const systemTheme=window.matchMedia("(prefers-color-scheme: light)");
let theme="dark";
try {
  const savedTheme=localStorage.getItem("flight-ledger-look");
  if(own(themes,savedTheme))theme=savedTheme;
} catch {}

function applyTheme() {
  document.documentElement.dataset.look=theme==="system"?(systemTheme.matches?"light":"dark"):theme;
}
if(systemTheme.addEventListener)systemTheme.addEventListener("change",applyTheme);
else systemTheme.addListener(applyTheme);

function selectTheme(value) {
  if(!own(themes,value))return;
  theme=value;
  try {localStorage.setItem("flight-ledger-look",theme);} catch {}
  applyTheme();
  for(const button of main.querySelectorAll('[data-action="theme"]'))
    button.setAttribute("aria-pressed",String(button.dataset.value===theme));
}

const folderSupported=typeof window.__TAURI__?.core?.invoke==="function";
let characterFolder=null, folderReadError=false;
const folderReady=folderSupported?nativeInvoke("character_folder").then(path=>{
  characterFolder=path;
}).catch(error=>{
  folderReadError=true;
  console.error(error);
}).finally(renderCharacterFolder):Promise.resolve();
let folderWrites=Promise.resolve();

function queueFolderWrite(task) {
  const result=folderWrites.then(async()=>{await folderReady;return task();});
  folderWrites=result.catch(error=>{
    console.error(error);
    notify("characterFolderError");
  });
  return folderWrites;
}

async function writeCharacterCopies(records) {
  for(const record of records)
    await nativeInvoke("write_character_copy",{id:record.id,contents:characterBackup([record])});
}

function mirrorCharacterChanges(records,deletedId) {
  if(!folderSupported)return;
  return queueFolderWrite(async()=>{
    if(!characterFolder)return;
    if(deletedId)await nativeInvoke("write_character_copy",{id:deletedId,contents:null});
    await writeCharacterCopies(records);
  });
}

function copyAllCharacters() {
  return queueFolderWrite(async()=>{
    if(!characterFolder)return;
    await writeCharacterCopies(await readBackup());
    notify("saved");
  });
}

function changeCharacterFolder(choose) {
  return queueFolderWrite(async()=>{
    if(!folderSupported)return;
    const path=await nativeInvoke(choose?"choose_character_folder":"clear_character_folder");
    if(choose&&!path)return;
    characterFolder=path;
    folderReadError=false;
    renderCharacterFolder();
    if(path)await writeCharacterCopies(await readBackup());
    notify("saved");
  });
}

function renderCharacterFolder() {
  const settings=$("#character-folder-settings");
  if(!settings)return;
  if(!folderSupported) {
    settings.innerHTML=`<p class="muted">${t("characterFolderUnavailable")}</p>${button("backup","backup")}`;
    return;
  }
  const status=characterFolder??t(folderReadError?"characterFolderReadError":"characterFolderOff");
  settings.innerHTML=`<p class="muted">${t("characterFolderHelp")}</p><p id="character-folder-path" aria-live="polite">${esc(status)}</p>
    <div class="actions">${button("characterFolderChoose","characterFolder","","primary")}${characterFolder?
      button("characterFolderCopyAll","copyAllCharacters")+button("characterFolderClear","clearCharacterFolder"):""}</div>`;
}

function renderSettings() {
  const themeButtons=Object.entries(themes).map(([value,label])=>
    button(label,"theme",value,"",`aria-pressed="${theme===value}"`)).join("");
  const modeButtons=[["player","modePlayer"],["gm","modeGm"]].map(([value,label])=>
    button(label,"appMode",value,"",`aria-pressed="${appMode===value}"`)).join("");
  main.innerHTML=`<section class="hero"><h1>${t("settings")}</h1></section>
    <div class="settings-grid">${panel("updates",`<p>${t("settingsVersion")} <b>${esc(document.documentElement.dataset.version)}</b></p>
      <div class="actions">${button("checkUpdates","checkUpdates","","primary")}</div>`)}
    ${panel("appMode",`<p class="muted">${t("gmEnableHelp")}</p><div class="actions">${modeButtons}</div>`)}
    ${panel("display",`<div class="actions">${themeButtons}</div>`)}
    ${panel("settingsStorage",`<div id="character-folder-settings"></div>`)}</div>`;
  renderCharacterFolder();
}
