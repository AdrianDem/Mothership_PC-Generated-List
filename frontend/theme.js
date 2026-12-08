Object.assign(words,{
  themeDark:"Тёмная|Dark", themeLight:"Светлая|Light", themeSystem:"Системная|System", themeCustom:"Своя|Custom",
  editPalette:"Настроить оформление|Customize appearance", paletteBackground:"Цвет фона|Background color", palettePanel:"Карточки|Cards",
  paletteAccent:"Акцент|Accent", palettePreview:"Предпросмотр|Preview", paletteReset:"Цвета по умолчанию|Reset colors",
  paletteExample:"Пример кнопки|Sample button", wallpaperChoose:"Выбрать картинку|Choose image",
  wallpaperRemove:"Убрать картинку|Remove image", wallpaperOpacity:"Видимость картинки|Image visibility",
  wallpaperInvalid:"Не удалось открыть картинку. Выберите изображение до 32 МБ, которое поддерживает браузер.|Could not open the image. Choose a browser-supported image under 32 MB."
});

const themes={dark:"themeDark",light:"themeLight",system:"themeSystem",custom:"themeCustom"};
const systemTheme=window.matchMedia("(prefers-color-scheme: light)");
const paletteFields={background:"paletteBackground",panel:"palettePanel",accent:"paletteAccent"};
const paletteDefaults=Object.freeze({background:"#111719",panel:"#192225",accent:"#d4fc86"});
const paletteStorage="flight-ledger-palette";
let customPalette=paletteDefaults, theme="dark", appliedPalette=null;

function normalizePalette(value) {
  return Object.fromEntries(Object.keys(paletteDefaults).map(key=>{
    const color=value?.[key];
    return [key,typeof color==="string"&&/^#[a-f0-9]{6}$/iu.test(color)?color.toLowerCase():paletteDefaults[key]];
  }));
}

try {
  const savedTheme=localStorage.getItem("flight-ledger-look");
  if(own(themes,savedTheme))theme=savedTheme;
  customPalette=normalizePalette(JSON.parse(localStorage.getItem(paletteStorage)));
} catch {}

const rgb=color=>color.slice(1).match(/../gu).map(channel=>parseInt(channel,16));

function mixColors(first,second,weight) {
  const base=rgb(first);
  return "#"+rgb(second).map((value,index)=>Math.round(base[index]*(1-weight)+value*weight).toString(16).padStart(2,"0")).join("");
}

function luminance(color) {
  const [red,green,blue]=rgb(color).map(channel=>{
    const value=channel/255;
    return value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4;
  });
  return red*0.2126+green*0.7152+blue*0.0722;
}

function surfaceColors(background,accent) {
  const luminanceBg=luminance(background);
  const text=luminanceBg>0.179?"#000000":"#ffffff";
  const readable=color=>{
    const foreground=luminance(color);
    return (Math.max(foreground,luminanceBg)+0.05)/(Math.min(foreground,luminanceBg)+0.05)>=4.5?color:text;
  };
  return {text,muted:readable(mixColors(background,text,0.72)),ink:readable(accent),
    danger:readable(text==="#000000"?"#a42e23":"#ffaaa3"),line:mixColors(background,text,0.31)};
}

function paletteTokens({background,panel,accent}) {
  const deep=mixColors(panel,background,0.42);
  const vars={"--base":background,"--panel":panel,"--deep":deep,"--accent":accent,
    "--on-accent":surfaceColors(accent,accent).text,"--theme-scheme":luminance(background)>0.179?"light":"dark",
    "--deep-scheme":luminance(deep)>0.179?"light":"dark"};
  for(const [surface,color] of [["base",background],["panel",panel],["deep",deep]])
    for(const [key,value] of Object.entries(surfaceColors(color,accent)))vars[`--${surface}-${key}`]=value;
  return vars;
}

function applyTheme() {
  const root=document.documentElement;
  const appearance=theme==="system"?(systemTheme.matches?"light":"dark"):theme;
  root.dataset.look=appearance;
  const palette=appearance==="custom"?customPalette:null;
  if(palette===appliedPalette)return;
  if(appliedPalette)for(const property of Object.keys(paletteTokens(appliedPalette)))root.style.removeProperty(property);
  if(palette)for(const [property,value] of Object.entries(paletteTokens(palette)))root.style.setProperty(property,value);
  appliedPalette=palette;
}
if(systemTheme.addEventListener)systemTheme.addEventListener("change",applyTheme);
else systemTheme.addListener(applyTheme);

function selectTheme(value) {
  if(!own(themes,value))return;
  theme=value;
  try {localStorage.setItem("flight-ledger-look",theme);} catch {notify("storageError");}
  applyTheme();
  for(const button of main.querySelectorAll('[data-action="theme"]'))
    button.setAttribute("aria-pressed",String(button.dataset.value===theme));
}

function readPalette(data) {
  return normalizePalette(Object.fromEntries(Object.keys(paletteDefaults).map(key=>[key,data.get(key)])));
}

let paletteEditor=null;

function renderPalettePreview(form) {
  const preview=form.querySelector(".palette-preview");
  for(const [property,value] of Object.entries(paletteTokens(readPalette(new FormData(form)))))
    preview.style.setProperty(property,value);
  const opacity=Number(form.elements.wallpaperOpacity.value);
  paintWallpaper(preview.querySelector(".palette-wallpaper"),paletteEditor.url,opacity);
  form.querySelector("#wallpaper-opacity-field").hidden=!paletteEditor.blob;
  form.querySelector('[data-action="removeWallpaper"]').hidden=!paletteEditor.blob;
  form.querySelector('[data-action="wallpaperPipette"]').hidden=!paletteEditor.blob;
  form.querySelector('[data-action="wallpaperAutoPalette"]').hidden=!paletteEditor.blob;
  form.querySelector(".wallpaper-color-tools").hidden=!paletteEditor.blob&&typeof window.EyeDropper!=="function";
}

function resetPalettePreview() {
  const form=modal.querySelector("form");
  for(const [key,value] of Object.entries(paletteDefaults))form.elements[key].value=value;
  renderPalettePreview(form);
}

function setPaletteImage(editor,blob) {
  if(editor.url)URL.revokeObjectURL(editor.url);
  editor.blob=blob;
  editor.url=blob?URL.createObjectURL(blob):"";
  editor.canvas=null;
  editor.form.querySelector(".wallpaper-sampler").hidden=true;
  editor.form.querySelector(".wallpaper-sample-image").replaceChildren();
  renderPalettePreview(editor.form);
}

function choosePaletteWallpaper() {
  const editor=paletteEditor;
  chooseFile("image/*,.svg,.bmp,.ico",async file=>{
    if(paletteEditor!==editor||!editor.form.isConnected)return;
    const request=++editor.request;
    const save=editor.form.querySelector('[type="submit"]');
    save.disabled=true;
    try {
      const blob=await optimizeWallpaper(file);
      if(paletteEditor===editor&&editor.request===request&&editor.form.isConnected) {
        editor.form.querySelector("#form-error").hidden=true;
        setPaletteImage(editor,blob);
      }
    } catch {
      if(paletteEditor===editor&&editor.request===request&&editor.form.isConnected)formError("wallpaperInvalid");
    } finally {if(paletteEditor===editor&&editor.request===request)save.disabled=false;}
  });
}

function removePaletteWallpaper() {
  const editor=paletteEditor;
  editor.request++;
  editor.form.querySelector('[type="submit"]').disabled=false;
  editor.form.querySelector("#form-error").hidden=true;
  setPaletteImage(editor,null);
}

async function editPalette() {
  await wallpaperReady;
  const fields=Object.entries(paletteFields).map(([key,label])=>
    `<label>${t(label)}<input type="color" name="${key}" value="${esc(customPalette[key])}"></label>`).join("");
  const targets=Object.entries(paletteFields).map(([key,label])=>option(key,label,"accent")).join("");
  modalForm(t("editPalette"),`<div class="palette-fields">${fields}</div><div class="wallpaper-controls">
    <div class="actions">${button("wallpaperChoose","pickWallpaper")}${button("wallpaperRemove","removeWallpaper")}</div>
    <label id="wallpaper-opacity-field">${t("wallpaperOpacity")}<input type="range" name="wallpaperOpacity" min="15" max="85" value="${wallpaper?.opacity??defaultWallpaperOpacity}"></label>
    <div class="wallpaper-color-tools"><label>${t("wallpaperColorField")}<select name="wallpaperColorField">${targets}</select></label>
      <div class="actions">${button("wallpaperPipette","wallpaperPipette")}${typeof window.EyeDropper==="function"?button("wallpaperScreenPipette","wallpaperScreenPipette"):""}
      ${button("wallpaperAutoPalette","wallpaperAutoPalette")}</div></div></div>
    <div class="wallpaper-sampler" hidden><p>${t("wallpaperPickHelp")}</p><div class="wallpaper-sample-image"></div></div>
    <div class="palette-preview"><div class="palette-wallpaper" aria-hidden="true" hidden></div><div class="palette-card"><strong>${t("palettePreview")}</strong>
    <span class="palette-sample">${t("paletteExample")}</span></div></div>`,async data=>{
    const palette=readPalette(data);
    const opacity=n(data.get("wallpaperOpacity"),15,85), blob=paletteEditor.blob;
    if(blob!== (wallpaper?.blob??null)||(blob&&opacity!==wallpaper?.opacity)) {
      try {await saveWallpaper(blob?{blob,opacity}:null);} catch {formError("storageError");return false;}
    }
    try {localStorage.setItem(paletteStorage,JSON.stringify(palette));} catch {formError("storageError");return false;}
    customPalette=palette;
    selectTheme("custom");
  },button("paletteReset","resetPalette"));
  const form=modal.querySelector("form");
  const editor={form,blob:null,url:"",canvas:null,request:0};
  paletteEditor=editor;
  modal.addEventListener("close",()=>{
    if(editor.url)URL.revokeObjectURL(editor.url);
    if(paletteEditor===editor)paletteEditor=null;
  },{once:true});
  form.addEventListener("input",()=>renderPalettePreview(form));
  setPaletteImage(editor,wallpaper?.blob??null);
}
