Object.assign(words,{
  playsets:"Плейсеты|Playsets", playset:"Плейсет|Playset", playsetChoice:"Набор шаблонов|Template set",
  playsetClassic:"Классический Mothership|Classic Mothership", playsetImport:"Загрузить PDF плейсета|Import playset PDF",
  playsetNoEnemyTemplates:"В этой группе нет шаблонов.|No templates in this group.",
  playsetLibraryHelp:"Загрузите PDF с устройства и выберите нужный набор на вкладке «Дом». Файлы хранятся на этом устройстве.|Import a PDF from your device, then select its set in Home. Files are stored on this device.",
  playsetEmpty:"Загруженных плейсетов пока нет.|No playsets imported yet.", playsetName:"Название плейсета|Playset name",
  playsetRename:"Переименовать|Rename", playsetRemove:"Удалить PDF плейсета?|Remove this playset PDF?",
  playsetRemoveHelp:"PDF исчезнет из библиотеки. В существующих листах сохранится название плейсета.|The PDF will be removed from the library. Existing sheets keep the playset name.",
  playsetSavePdf:"Скачать PDF плейсета|Download playset PDF", playsetInvalid:"Выберите файл PDF.|Choose a PDF file.",
  playsetTooLarge:"Максимальный размер PDF — 25 МБ.|The maximum PDF size is 25 MB.",
  playsetMissing:"Загрузите PDF этого плейсета на данном устройстве.|Import this playset PDF on this device.",
  playsetHelp:"PDF используется как справочник. Для ввода своего класса и значений из файла выберите ручное создание.|The PDF is a reference. Use manual creation to enter a class and values from the file.",
  playsetManualHelp:"Заполните класс и параметры по своему PDF. Доступные поля и броски основаны на Mothership 1e.|Enter the class and values from your PDF. The available fields and rolls use Mothership 1e.",
  playsetClass:"Класс из плейсета|Playset class", playsetBaseClass:"Базовый класс листа|Base sheet class"
});

const playsetLimit=25*1024*1024;
let playsetDatabase;
let activePlayset=null;

function openPlaysetDatabase() {
  playsetDatabase??=new Promise((resolve,reject)=>{
    const request=indexedDB.open("flight-ledger-playsets",1);
    request.onupgradeneeded=()=>{
      request.result.createObjectStore("catalog",{keyPath:"id"});
      request.result.createObjectStore("pdfs");
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  return playsetDatabase;
}

async function readPlaysets(store="catalog",id) {
  const database=await openPlaysetDatabase();
  return new Promise((resolve,reject)=>{
    const records=database.transaction(store).objectStore(store);
    const request=id===undefined?records.getAll():records.get(id);
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}

async function writePlayset(record,pdf,remove=false) {
  const database=await openPlaysetDatabase();
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction(["catalog","pdfs"],"readwrite");
    const catalog=transaction.objectStore("catalog"), pdfs=transaction.objectStore("pdfs");
    transaction.oncomplete=resolve;
    transaction.onabort=()=>reject(transaction.error);
    if(remove){
      catalog.delete(record.id);
      pdfs.delete(record.id);
    }else if(pdf){
      catalog.put(record);
      pdfs.put(pdf,record.id);
    }else{
      const current=catalog.get(record.id);
      current.onsuccess=()=>{
        if(current.result)catalog.put({...current.result,name:record.name});
      };
    }
  });
}

const normalizePlaysetName=value=>str(value,120).trim();
function normalizePlayset(value) {
  if(typeof value?.id!=="string"||!/^[a-f0-9-]{16,64}$/i.test(value.id))return null;
  const name=normalizePlaysetName(value.name);
  if(!name)return null;
  return {id:value.id,name,characterClass:normalizePlaysetName(value.characterClass)};
}

function playsetOptions(rows,selected="") {
  return option("","playsetClassic",selected)+[...rows].sort((a,b)=>a.name.localeCompare(b.name,language)).map(row=>
    `<option value="${esc(row.id)}" ${row.id===selected?"selected":""}>${esc(row.name)}</option>`).join("");
}

function playsetGroups() {
  const classic={key:"classic",id:"",name:t("playsetClassic")};
  return activePlayset?[classic,{key:"playset",id:activePlayset.id,name:activePlayset.name}]:[classic];
}

const activePlaysetIds=()=>activePlayset?["",activePlayset.id]:[""];
const matchesActivePlayset=playset=>!playset?.id||playset.id===activePlayset?.id;

function renderPlaysetCollection(records,listClass,empty,card,playsetOf=record=>normalizePlayset(record.playset)) {
  const entries=records.map(record=>({record,id:playsetOf(record)?.id??""}));
  return playsetGroups().map(group=>{
    const cards=entries.filter(entry=>entry.id===group.id).map(({record})=>card(record)).join("");
    return `<section data-playset-group="${group.key}">${activePlayset?`<h2 dir="auto">${esc(group.name)}</h2>`:""}
      ${cards?`<div class="${listClass}">${cards}</div>`:`<p class="muted">${t(empty)}</p>`}</section>`;
  }).join("");
}

function homePlaysetPicker() {
  return `<label class="home-playset">${t("playsetChoice")}<select id="home-playset">${playsetOptions(activePlayset?[activePlayset]:[],activePlayset?.id)}</select></label>`;
}

async function loadHomePlaysets() {
  const select=$("#home-playset");
  const refresh=()=>{
    const previous=activePlayset?.id;
    activePlayset=normalizePlayset({id:select.value,name:select.selectedOptions[0]?.textContent});
    if(previous!==activePlayset?.id){
      if(current&&!matchesActivePlayset(current.playset))current=null;
      enemyPlacement=null;
    }
  };
  select.addEventListener("change",refresh);
  try{
    const [documents,sheets,patches]=await Promise.all([readPlaysets(),readCrewPlaysetRefs(),questPatchPlaysetRefs().catch(()=>[])]);
    if(!select.isConnected)return;
    const choices=new Map();
    for(const entry of [...gmTablePlaysetRefs(),...bestiaryPlaysetRefs(),...lootPlaysetRefs(),...patches,...sheets,...documents])choices.set(entry.id,entry);
    select.innerHTML=playsetOptions([...choices.values()],activePlayset?.id);
    refresh();
  }catch(error){
    if(select.isConnected)report(error);
  }
}

function choosePlaysetFile() {
  chooseFile("application/pdf,.pdf",async file=>{
    if(file.size>playsetLimit){notify("playsetTooLarge");return;}
    if(!/%PDF-\d\.\d/u.test(await file.slice(0,1024).text())){notify("playsetInvalid");return;}
    const digest=crypto.subtle?await crypto.subtle.digest("SHA-256",await file.arrayBuffer()):null;
    const id=digest?Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join(""):uuid();
    const name=normalizePlaysetName(file.name.replace(/\.pdf$/iu,""))||t("playset");
    const existing=await readPlaysets("catalog",id);
    if(!existing)await writePlayset({id,name,filename:file.name,size:file.size},new Blob([file],{type:"application/pdf"}));
    if(mainView==="playsets")await loadPlaysetLibrary();
    notify("saved");
  });
}

function renderPlaysets() {
  main.innerHTML=`<section class="hero"><h1>${t("playsets")}</h1><p>${t("playsetLibraryHelp")}</p>
    <div class="actions">${button("playsetImport","playsetImport","","primary")}</div></section>
    <section class="panel"><div id="playset-list" class="list" aria-live="polite">${t("loading")}</div></section>`;
  loadPlaysetLibrary();
}

async function loadPlaysetLibrary() {
  const list=$("#playset-list");
  if(!list)return;
  try{
    const rows=(await readPlaysets()).sort((a,b)=>a.name.localeCompare(b.name,language));
    if(!list.isConnected)return;
    const sizes=new Intl.NumberFormat(language,{style:"unit",unit:"megabyte",maximumFractionDigits:2});
    list.innerHTML=rows.map(row=>`<article><h3 dir="auto">${esc(row.name)}</h3>
      <p class="muted" dir="auto">${esc(row.filename)} · ${sizes.format(row.size/1024/1024)}</p>
      ${skillLibrary(row)}<div class="actions">${button("playsetSavePdf","playsetSave",row.id)}${button("playsetRename","playsetRename",row.id)}${button("remove","playsetRemove",row.id,"danger")}</div>
    </article>`).join("")||`<p class="muted">${t("playsetEmpty")}</p>`;
  }catch(error){
    if(list.isConnected)list.textContent=t("storageError");
    report(error);
  }
}

async function editPlayset(id,remove=false) {
  const row=await readPlaysets("catalog",id);
  if(!row)return;
  if(remove){
    modalForm(t("playsetRemove"),`<p><strong dir="auto">${esc(row.name)}</strong></p><p>${t("playsetRemoveHelp")}</p>`,async()=>{
      await writePlayset(row,null,true);
      await loadPlaysetLibrary();
    },"","remove","danger");
  }else{
    modalForm(t("playsetRename"),input("playsetName",row.name,"text",'maxlength="120" required'),async data=>{
      const name=normalizePlaysetName(data.get("playsetName"));
      if(!name){formError("playsetName");return false;}
      await writePlayset({id,name});
      await loadPlaysetLibrary();
    });
  }
}

async function downloadPlayset(id) {
  const row=await readPlaysets("catalog",id);
  const pdf=row&&await readPlaysets("pdfs",id);
  if(!pdf){notify("playsetMissing");return;}
  const stem=(row.filename||row.name).replace(/\.pdf$/iu,"").replace(/[<>:"/\\|?*\p{Cc}]/gu,"_").slice(0,120);
  await download(`${stem||"playset"}.pdf`,new Uint8Array(await pdf.arrayBuffer()),"application/pdf");
}
