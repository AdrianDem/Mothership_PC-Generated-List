Object.assign(words,{
  questPatches:"Нашивки за квесты|Quest patches", questPatchCreate:"Новая нашивка|New patch",
  questPatchAward:"Выдать экипажу|Award to crew", questPatchShare:"Код нашивки|Patch code",
  questPatchImport:"Получить по коду|Import patch code", questPatchImage:"Изображение нашивки|Patch image",
  questPatchViewImage:"Открыть изображение нашивки|Open patch image",questPatchCodeFile:"Загрузить код нашивки из TXT|Load a patch code from TXT",
  questPatchEmpty:"Нашивки ещё не добавлены.|No patches yet.",
  questPatchNoCrew:"Сначала создайте персонажей в экипаже.|Create crew characters first.",
  questPatchChoose:"Выберите хотя бы одного персонажа.|Select at least one character.",
  questPatchInvalid:"Этот код нашивки не распознан.|This patch code is invalid.",
  questPatchHelp:"Выдайте нашивку персонажам на этом устройстве или передайте её код игроку.|Award the patch to characters on this device or give its code to a player."
});
let gmSection="tools";
let patchDb;
let patchPlaysets;
function openPatchDb() {
  patchDb??=new Promise((resolve,reject)=>{
    const request=indexedDB.open("flight-ledger-quest-patches",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("patches",{keyPath:"id"});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  return patchDb;
}
async function questPatchIO(method,value) {
  const base=await openPatchDb();
  return new Promise((resolve,reject)=>{
    const tx=base.transaction("patches",method==="put"?"readwrite":"readonly");
    const request=value===undefined?tx.objectStore("patches")[method]():tx.objectStore("patches")[method](value);
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
    tx.onerror=()=>reject(tx.error);
  });
}

function questPatchPlaysetRefs() {
  patchPlaysets??=openPatchDb().then(base=>new Promise((resolve,reject)=>{
    const request=base.transaction("patches").objectStore("patches").openCursor();
    const sources=new Map();
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const cursor=request.result;
      if(!cursor){resolve([...sources.values()]);return;}
      const playset=normalizePlayset(cursor.value.playset);
      if(playset)sources.set(playset.id,playset);
      cursor.continue();
    };
  })).catch(error=>{patchPlaysets=null;throw error;});
  return patchPlaysets;
}

function normalizeQuestPatches(list) {
  if(!Array.isArray(list))return [];
  const found=new Map();
  for(const entry of list){
    if(!entry||typeof entry.id!=="string"||!/^[a-z0-9-]{16,64}$/i.test(entry.id))continue;
    const name=str(entry.name,100).trim(),desc=str(entry.desc,1200);
    const playset=normalizePlayset(entry.playset);
    if(name&&!found.has(entry.id))found.set(entry.id,{id:entry.id,name,desc,
      image:validImage(entry.image)&&entry.image.length<=160000?entry.image:"",...(playset?{playset}:{})});
  }
  return [...found.values()];
}
function questPatchTile(patch) {
  return `<article class="quest-patch">${patch.image?`<button type="button" class="quest-patch-thumb" data-action="questPatchViewImage" aria-label="${t("questPatchViewImage")}"><img alt="" src="${esc(patch.image)}"></button>`:""}
    <div><h3>${esc(patch.name)}</h3><p>${esc(patch.desc)}</p></div></article>`;
}
function questPatchProfile(c) {
  const patches=c.questPatches||[];
  return `<details class="panel quest-patch-panel" ${patches.length?"open":""}>
    <summary>${t("questPatches")} · ${patches.length}</summary>
    <div class="quest-patch-list">${patches.map(questPatchTile).join("")}</div>
    ${button("questPatchImport","questPatchImport")}</details>`;
}
function gmSections() {
  const sections=[["tools","gmTitle"],["bestiary","gmBestiary"],["loot","gmLoot"],["quest","questPatches"]];
  return `<div class="tabs">${sections.map(([key,label])=>button(label,"gmSection",key,"",`aria-pressed="${gmSection===key}"`)).join("")}</div>`;
}

function showQuestPatches() {
  main.innerHTML=gmSections()+`<section class="panel"><h1>${t("questPatches")}</h1><p>${t("questPatchHelp")}</p>
    <div class="actions">${button("questPatchCreate","questPatchCreate","","primary")}</div>
    <div id="quest-library" class="playset-groups" aria-live="polite">${t("loading")}</div></section>`;
  const target=$("#quest-library");
  questPatchIO("getAll").then(patches=>{
    if(!target.isConnected)return;
    target.innerHTML=renderPlaysetCollection(patches,"quest-patch-list","questPatchEmpty",patch=>`<div>${questPatchTile(patch)}<div class="actions">
      ${button("questPatchAward","questPatchAward",patch.id)}${button("questPatchShare","questPatchShare",patch.id)}</div></div>`);
  }).catch(error=>{
    if(target.isConnected)target.textContent=t("storageError");
    report(error);
  });
}
function editQuestPatch() {
  const playset=activePlayset;
  modalForm(t("questPatchCreate"),`${playset?`<p>${t("playset")} · <strong dir="auto">${esc(playset.name)}</strong></p>`:""}${input("name","","text","required maxlength=100")}
    ${textarea("desc","")}<label>${t("questPatchImage")}<input type="file" name="patchImage"
      accept="image/png,image/jpeg,image/gif,image/webp,image/avif"></label>`,async data=>{
    const name=String(data.get("name")).trim();
    if(!name){formError("questPatchInvalid");return false;}
    let image="";
    const file=data.get("patchImage");
    if(file?.size){
      try {
        for(const size of [768,512,384,192]){
          image=await imageData(file,size);
          if(image.length<=160000)break;
        }
      }
      catch {formError("mapImageError");return false;}
    }
    await questPatchIO("put",{id:uuid(),name,desc:str(data.get("desc"),1200).trim(),image,...(playset?{playset}:{})});
    if(playset)patchPlaysets=null;
    showQuestPatches();
  });
}
function addAward(c,patch) {
  if((c.questPatches||[]).some(entry=>entry.id===patch.id))return false;
  c.questPatches=[...(c.questPatches||[]),patch];
  return true;
}
async function selectPatchRecipients(id) {
  const patch=await questPatchIO("get",id);
  if(!patch)return;
  const crew=(await readAllRecords("listing")).filter(c=>c.controller!=="gm"&&matchesActivePlayset(c.playset));
  if(!crew.length){notify("questPatchNoCrew");return;}
  modalForm(t("questPatchAward"),questPatchTile(patch)+`<div class="grid">${crew.map(c=>
    `<label class="check"><input type="checkbox" name="recipient" value="${esc(c.id)}"><span>${esc(nameOf(c))}</span></label>`).join("")}</div>`,async data=>{
    const ids=data.getAll("recipient");
    if(!ids.length){formError("questPatchChoose");return false;}
    const task=characterWrites.then(async()=>{
      const changes=[];
      for(const id of ids){
        const c=await readRecord("crew",id);
        if(c&&c.controller!=="gm"&&addAward(c,patch)){
          c.updated=Date.now();
          changes.push(c);
        }
      }
      if(changes.length)await writeRecords(changes);
      changes.forEach(c=>{if(c.id===current?.id)current=c;});
    });
    characterWrites=task.catch(()=>{});
    await task;
    notify("saved");
  },"","questPatchAward");
}
async function shareQuestPatch(id) {
  const patch=await questPatchIO("get",id);
  if(!patch)return;
  const code=JSON.stringify({format:"flight-ledger-quest-patch",version:1,patch});
  modalForm(t("questPatchShare"),`<textarea spellcheck="false" rows="5" readonly aria-label="${t("questPatchShare")}">${esc(code)}</textarea>`,
    async()=>{await download("flight-ledger-quest-patch.txt",code,"text/plain");},"","downloadCode");
}
function decodeQuestPatch(code) {
  try {
    const parsed=JSON.parse(code.replace(/^\uFEFF/u,""));
    if(parsed?.format==="flight-ledger-quest-patch"&&parsed.version===1)return normalizeQuestPatches([parsed.patch])[0];
  } catch {}
  return null;
}

function viewQuestPatchImage(control) {
  const thumbnail=control.querySelector("img");
  if(!thumbnail||!validImage(thumbnail.src))return;
  const preview=document.createElement("dialog");
  preview.className="quest-patch-preview";
  const name=control.closest(".quest-patch").querySelector("h3").textContent;
  preview.setAttribute("aria-label",name);
  const image=document.createElement("img");
  image.src=thumbnail.src;
  image.alt=name;
  const actions=document.createElement("form");
  actions.method="dialog";
  const close=document.createElement("button");
  close.textContent=t("done");
  actions.append(close);
  preview.append(image,actions);
  preview.addEventListener("close",()=>preview.remove(),{once:true});
  document.body.append(preview);
  preview.showModal();
}

function importQuestPatch() {
  const recipient=current.id;
  modalForm(t("questPatchImport"),`<label>${t("questPatchShare")}<textarea name="patchCode" rows="5" maxlength="200000" spellcheck="false"></textarea></label>
    <label>${t("questPatchCodeFile")}<input type="file" name="patchFile" accept=".txt,text/plain"></label>`,async data=>{
    const file=data.get("patchFile");
    let code=data.get("patchCode");
    if(file?.size){
      if(file.size>700000){formError("questPatchInvalid");return false;}
      code=await file.text();
    }
    const patch=decodeQuestPatch(code);
    if(!patch){formError("questPatchInvalid");return false;}
    if(current?.id!==recipient)return;
    await changeCharacter(c=>addAward(c,patch));
    notify("saved");
  },"","questPatchImport");
}
