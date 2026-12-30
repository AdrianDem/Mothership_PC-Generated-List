Object.assign(words,{
  guided:"Пошаговое создание|Guided creation", manual:"Ручное создание|Custom creation", classAdjust:"Характеристика для поправки класса|Stat for class adjustment", keep:"Оставить как есть|Keep values",
  noPrice:"Цена по договорённости|Set price at the table", markSession:"Отметить сессию|Log a session", hit:"Нанести урон|Apply damage", heal:"Восстановить здоровье|Restore Health", amount:"Количество очков|Amount",
  record:"Записать в журнал|Record to journal", updateDice:"Применить к персонажу|Apply to character", copy:"Копия|Copy", savedHere:"Хранится на устройстве|Stored on this device",
  fileLoading:"Обработка файла…|Processing file…", basicGear:"Стартовый комплект|Starter inventory", noConditions:"Состояний нет|No conditions", equipmentRules:"Список предметов в вики (RU)|Equipment list on the wiki (RU)",
  noGearFound:"Предметы не найдены|No matching items", itemSearch:"Поиск предметов|Search equipment", display:"Оформление|Appearance",
  armorHelp:"Максимумы меняются в настройках листа.|Edit maximum values in character details.",
  mobileMenu:"Меню|Menu", closeMobileMenu:"Закрыть меню|Close menu",
  introDesktop:"Создавайте персонажей Mothership 1e и ведите их между игровыми сессиями. Данные хранятся на компьютере.|Create Mothership 1e characters and track them between sessions. Data is stored on this computer.",
  honorific:"Обращение или звание|Title or rank",age:"Возраст|Age", gender:"Пол|Gender", genderUnspecified:"Не указан|Unspecified",
  genderFemale:"Женский|Female", genderMale:"Мужской|Male", genderNonbinary:"Небинарный|Nonbinary"
});
const esc = value => String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const button=(key,action,value="",style="",attrs="")=>`<button type="button" class="${style}" data-action="${action}" data-value="${esc(value)}" ${attrs}>${esc(t(key))}</button>`;
const option=(key,label=key,selected)=>`<option value="${esc(key)}"${selected===key?" selected":""}>${esc(t(label))}</option>`;
const bilingualOptions=(entries,selected)=>entries.map(([key,pair])=>option(key,bi(pair),selected)).join("");
const input=(key,value="",type="text",extra="")=>`<label>${t(key)}<input name="${key}" value="${esc(value)}" type="${type}" ${extra}></label>`;
const number=(key,value,min=0,max=999999999)=>input(key,value,"number",`min="${min}" max="${max}" step="1" required`);
const creditFormatter=new Intl.NumberFormat("en-US");
const formatCredits=value=>creditFormatter.format(value);
const creditInput=value=>input("credits",formatCredits(value),"text",
  `inputmode="numeric" pattern="[0-9]{1,3}(,[0-9]{3}){0,2}" required title="${esc(t("creditsRange"))}"`);
const textarea=(key,value)=>`<label>${t(key)}<textarea name="${key}" maxlength="40000">${esc(value)}</textarea></label>`;
const panel=(key,body)=>`<section class="panel"><h2>${t(key)}</h2>${body}</section>`;
const modes=["normal","advantage","disadvantage"];
const modeOptions=mode=>modes.map(key=>option(key,key,mode)).join("");
const poolDice=[4,5,6,8,10,12,20,100];
const classOptions=key=>bilingualOptions(Object.entries(classes).map(([id,value])=>[id,value.name]),key);
let mainView="home", tab="sheet", current=null, search="", statusFilter="";
const crewPages=new Map();
let listRequest=0, searchTimer, noticeTimer, catalogQuery="", freeRolls=[], diceMode="normal", diceForm="1d100";
const main=$("#main"), modal=$("#dialog");
const mobileWidth=matchMedia("(max-width:760px)");
const menuToggle=$("#mobile-menu-toggle"),menuClose=$("#mobile-menu-close"),menuScrim=$("#mobile-menu-scrim");
const sideControls=$("#side-controls");
function setMobileMenu(open) {
  const root=document.documentElement;
  const wasOpen=root.classList.contains("mobile-nav-open");
  open=open&&mobileWidth.matches;
  if(open===wasOpen)return;
  root.classList.toggle("mobile-nav-open",open);
  main.inert=open;
  menuToggle.inert=open;
  menuToggle.setAttribute("aria-expanded",String(open));
  if(open){
    sideControls.setAttribute("role","dialog");
    sideControls.setAttribute("aria-modal","true");
    menuClose.focus();
  }else{
    sideControls.removeAttribute("role");
    sideControls.removeAttribute("aria-modal");
    if(mobileWidth.matches)menuToggle.focus({preventScroll:true});
  }
}
menuToggle.onclick=()=>setMobileMenu(true);
menuClose.onclick=menuScrim.onclick=()=>setMobileMenu(false);
mobileWidth.addEventListener("change",()=>setMobileMenu(false));
document.addEventListener("keydown",event=>{
  if(event.key!=="Escape"||!document.documentElement.classList.contains("mobile-nav-open"))return;
  event.preventDefault();
  setMobileMenu(false);
});
function notify(key, extra="") {
  const box=$("#notice");
  box.textContent=t(key)+(extra?" "+extra:"");
  box.hidden=false;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{box.hidden=true;},4200);
}
function report(error) { console.error(error); notify("storageError"); }

function render({top=false}={}) {
  document.documentElement.lang=language;
  refreshUpdateNotice();
  applyTheme();
  $("#mobile-menu-label").textContent=t("mobileMenu");
  menuClose.textContent=t("closeMobileMenu");
  menuScrim.setAttribute("aria-label",t("closeMobileMenu"));
  sideControls.setAttribute("aria-label",t("mobileMenu"));
  $("#nav").setAttribute("aria-label",language==="ru"?"Разделы":"Sections");
  $("#nav").innerHTML=["home","crew","dice","maps","reference","knowledge","playsets",...(appMode==="gm"?["gm"]:[]),"settings"].map(key=>button(key,"nav",key,"",
    (mainView===key||(key==="crew"&&mainView==="profile"))?'aria-current="page"':"")).join("");
  $("#locale").innerHTML=["ru","en"].map(key=>button(key.toUpperCase(),"locale",key,"",`aria-pressed="${key===language}"`)).join("");
  if (mainView==="home") renderHome();
  if (mainView==="crew") renderCrew();
  if (mainView==="profile") renderProfile();
  if (mainView==="dice") renderDice();
  if (mainView==="maps") renderMaps();
  if (mainView==="reference") renderReference();
  if (mainView==="knowledge") renderKnowledge();
  if (mainView==="playsets") renderPlaysets();
  if (mainView==="settings") renderSettings();
  if (mainView==="gm"&&appMode==="gm") renderGm();
  if (top) window.scrollTo(0,0);
}

function renderCrew() {
  main.innerHTML=`<section class="hero orbit"><span class="eyebrow">${t("offline")}</span><h1>${t("crew")}</h1><p>${t(folderSupported?"introDesktop":"intro")}</p>
    ${activePlayset?`<p><strong dir="auto">${esc(activePlayset.name)}</strong> · ${t("playsetHelp")}</p>`:""}
    <div class="creation-modes">${[["guided","new","guidedModeHelp"],["manual","custom","manualModeHelp"],["random","quick","quickModeHelp"]].map(([label,action,help])=>
      `<div>${button(label,action,"",action==="new"?"primary":"",`aria-describedby="${help}"`)}<p id="${help}">${t(help)}</p></div>`).join("")}</div></section>
    <section class="panel"><div class="toolbar"><input id="crew-search" type="search" aria-label="${t("search")}" placeholder="${t("search")}" value="${esc(search)}">
    <select id="crew-filter" aria-label="${t("status")}">${option("","all",statusFilter)}${statuses.map(key=>option(key,key,statusFilter)).join("")}</select></div>
    <div id="crew-results" class="playset-groups" aria-live="polite">${t("loading")}</div></section>
    <div class="actions">${button("import","import")}${button("backup","backup")}</div>`;
  loadCrew();
}
function avatar(c,big=false) {
  const badges=big&&c.portrait&&!c.appearance?["eye","arm"].filter(kind=>
    c.implants?.some(item=>item.kind===kind)).map(kind=>`<i title="${t(implantKinds[kind])}">${kind==="eye"?"◉":"⚙"}</i>`).join(""):"";
  return `<span class="avatar ${big?"large":""}" aria-hidden="true">${c.portrait?`<img alt="" src="${esc(c.portrait)}">`:esc(nameOf(c).trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]??"").join("").toUpperCase())}${badges?`<span class="avatar-implants">${badges}</span>`:""}</span>`;
}
async function loadCrew() {
  const area=$("#crew-results");
  if (!area) return;
  const token=++listRequest;
  try {
    const groups=await Promise.all(playsetGroups().map(async group=>{
      if(!crewPages.has(group.key))crewPages.set(group.key,{starts:[null],next:null});
      const state=crewPages.get(group.key);
      const page=await readPage(state.starts.at(-1),search,statusFilter,[group.id]);
      return {...group,...page,state};
    }));
    if (token!==listRequest || !area.isConnected) return;
    area.innerHTML=groups.map(group=>{
      const {key,name,rows,next,state}=group;
      state.next=next;
      const page=state.starts.length,paging=next||page>1;
      const cards=rows.map(c=>`<div class="row crew-row"><button type="button" class="crew-open" data-action="open" data-value="${esc(c.id)}">
      ${avatar(c)}<span class="rowText"><strong>${esc(nameOf(c))}</strong>
      <small>${esc(characterClassName(c))} · ${t(c.status)} · ${t("score")} ${c.score}${c.controller==="gm"?` · ${t("gmCharacterTag")}`:""}</small></span><span aria-hidden="true">↗</span></button>
      ${button("⋯","crewMenu",c.id,"crew-menu-trigger",`aria-label="${esc(t("crewActions")+": "+nameOf(c))}" aria-haspopup="menu" aria-expanded="false"`)}</div>`).join("");
      return `<section data-playset-group="${key}">${activePlayset?`<h2 dir="auto">${esc(name)}</h2>`:""}
        ${cards?`<div class="crew-list">${cards}</div>`:`<div class="empty"><p>${t(search||statusFilter||paging?"nothing":"empty")}</p></div>`}
        ${paging?`<div class="title-line" style="margin-top:12px">${button("prev","prev",key,"",page<=1?"disabled":"")}
        <span class="muted">${t("page")} ${page}</span>${button("next","next",key,"",next?"":"disabled")}</div>`:""}</section>`;
    }).join("");
  } catch(error) {
    if (area.isConnected) area.textContent=t("storageError");
    report(error);
  }
}

function counter(c,key,suffix="") {
  const stress=key==="stress";
  return `<div class="counter"><strong>${t(key)}</strong><div class="stepper counter-stepper">
  ${button("−","count",key+":-1","",`aria-label="${t(key)} −1"`)}
  <output aria-label="${t(stress?"stressCurrent":key)}">${c[key]}${suffix?`<small>/${suffix}</small>`:""}</output>
  ${button("+","count",key+":1","",`aria-label="${t(key)} +1"`)}</div>
  ${stress?`<small class="counter-hint">${t("minStress")} ${c.minStress}</small>`:""}</div>`;
}

function renderProfile() {
  const c=current;
  const identity=[Number.isInteger(c.age)?`${t("age")} · ${c.age}`:"",characterGenderLabel(c),characterPronouns(c)].filter(Boolean).join(" · ");
  main.innerHTML=`<div class="title-line">${button("← "+t("back"),"nav","crew")}<span class="eyebrow">${t("savedHere")}</span></div>
    <section class="hero"><div class="profile-head actions">${avatar(c,true)}
  <div><p class="eyebrow">${esc(characterClassName(c))} · ${t(c.status)}${c.controller==="gm"?` · ${t("gmCharacterTag")}`:""}</p><h1>${c.honorific?`<span class="character-honorific">${esc(c.honorific)}</span> `:""}${esc(nameOf(c))}</h1>${identity?`<p>${esc(identity)}</p>`:""}</div></div>
  ${c.playset?`<p>${t("playset")} · <strong dir="auto">${esc(c.playset.name)}</strong></p><div class="actions">${button("playsetSavePdf","playsetSave",c.playset.id)}</div>`:""}
  <div class="actions">${button("edit","edit")}${button("export","export")}${button("downloadPdf","pdf","","primary")}${button("print","print")}${button("portraitCreate","editPortrait")}${button("portrait","portrait")}</div></section>
    ${questPatchProfile(c)}<div class="tabs" aria-label="${t("sheet")}">${["sheet","gear","implants","skills","journal"].map(key=>button(key,"tab",key,"",`aria-pressed="${key===tab}"`)).join("")}</div>`;
  if(tab==="sheet") renderSheet(c);
  if(tab==="gear") renderGear(c);
  if(tab==="implants") renderImplants(c);
  if(tab==="skills") renderSkills(c);
  if(tab==="journal") renderJournal(c);
}
function renderSheet(c) {
  const vitals=panel("numbers",`<div class="grid vitals-grid">${counter(c,"health",c.maxHealth)}${counter(c,"wounds",c.maxWounds)}${counter(c,"stress")}
    ${counter(c,"armor")}</div><div class="actions">${button("panic","check","panic","primary")}
    ${c.wounds>=c.maxWounds&&c.status!=="dead"?button("deathRoll","rollType","deathRoll"):""}${button("hit","impact","hit")}${button("heal","impact","heal")}${button("markSession","count","score:1")}</div>
    <small>${t("score")} ${c.score}</small>`);
  const checkButtons=keys=>`<div class="grid">${keys.map(key=>`<button class="stat" data-action="check" data-value="${key}"><span>${t(key)}</span><b>${c.stats[key]}</b></button>`).join("")}</div>`;
  main.insertAdjacentHTML("beforeend",vitals+panel("rollTypes",rollMenu())+`<div class="duo">${panel("stats",checkButtons(attributes.slice(0,4)))}
    ${panel("saves",checkButtons(attributes.slice(4)))}</div>${panel("trauma",`<p>${bi(classes[c.role].trauma)}</p>`)}
    ${panel("conditions",`<p style="white-space:pre-wrap">${esc(c.conditions||t("noConditions"))}</p>`)}`);
}
function renderGear(c) {
  const carried=c.gear.map(item=>{
    const desc=item.desc||(item.key?bi(items[item.key][3]):"");
    return `<article><div class="title-line"><div><h3>${esc(itemName(item))} ×${formatCredits(item.qty)}</h3>
      <small>${t("ammo")} · ${formatCredits(item.ammo)} · ${t("price")} ${formatCredits(item.price)}</small>
      ${item.weaponMagazine?`<p>${t("weaponLoaded")} · ${formatCredits(item.weaponLoaded)}/${formatCredits(item.weaponMagazine)}</p>`:""}</div><div class="actions">${button("−","ammo",item.id+":-1","",`aria-label="${t("ammo")} −1"`)}
      ${button("+","ammo",item.id+":1","",`aria-label="${t("ammo")} +1"`)}${button("edit","item",item.id)}
      ${item.weaponClass||item.damageFormula||damageByItem[item.key]?button("weaponAttack","weaponAttack",item.id):""}
      ${item.damageFormula||damageByItem[item.key]?button("damageRoll","weaponDamage",item.id):""}</div></div>${weaponNotes(item)}${desc?`<p>${esc(desc)}</p>`:""}</article>`;
  }).join("");
  main.insertAdjacentHTML("beforeend",panel("personalGear",`<div class="title-line"><strong>${t("credits")} · ${formatCredits(c.credits)}</strong>
    ${button("custom","item","","primary")}</div><div class="list">${carried||`<p class="muted">${t("noGear")}</p>`}</div>`)+
    panel("catalog",`<input type="search" id="catalog-search" aria-label="${t("itemSearch")}" placeholder="${t("itemSearch")}" value="${esc(catalogQuery)}">
    <div class="list" id="catalog-list"></div>`));
  renderCatalog();
}
function renderCatalog() {
  const list=$("#catalog-list");
  if(!list) return;
  const query=catalogQuery.trim().toLowerCase();
  list.innerHTML=Object.entries(items).filter(([,item])=>item[0].toLowerCase().includes(query)).map(([key,item])=>{
    const [label,kind,price,description]=item;
    return `<article><div class="title-line"><div><h3>${bi(label)}</h3><small>${t(kind)} · ${price===null?t("noPrice"):formatCredits(price)+" "+t("credits").toLowerCase()}</small></div>
    <div class="actions">${button("acquire","acquire",key)}${price===null?"":button("buy","buy",key)}</div></div><p>${bi(description)}</p></article>`;
  }).join("")||`<p>${t("noGearFound")}</p>`;
}
function skillChecklist(c,draft=false) {
  return skillGroups.map((group,tier)=>panel(["trained","expert","master"][tier],`<div class="grid">${group.map(pair=>{
    const key=pair.split("|")[0];
    const field=draft?`name="startingSkill" value="${esc(key)}"`:`data-skill="${esc(key)}"`;
    return `<label class="check"><input type="checkbox" ${field} ${c.skills.includes(key)?"checked":""}>
      <span>${bi(skills[key].name)} +${skills[key].bonus}</span></label>`;
  }).join("")}</div>`)).join("");
}
function renderSkills(c) {
  main.insertAdjacentHTML("beforeend",userSkillsPanel(c)+classSkillsPanel(c)+(isBulls(c.playset)?`<section class="panel" data-bulls-resources>${bullsResources(c)}</section>`:"")+`<p class="muted">${t("selectSkills")} ${t("skillsHelp")}</p>`+skillChecklist(c));
}
function history(rows) {
  const dateTime=new Intl.DateTimeFormat(language,{dateStyle:"short",timeStyle:"medium"});
  return `<div class="list">${rows.map(row=>{
    const date=validRollTime(row.rolledAt)?new Date(row.rolledAt):null;
    const skill=row.customSkill?row.customSkill:own(skills,row.skill)?`${bi(skills[row.skill].name)} +${skills[row.skill].bonus}`:row.skill===""?t("noSkill"):"";
    const mode=modes.includes(row.mode)?t(row.mode):"";
    const metadata=`${date?`<time datetime="${date.toISOString()}">${esc(dateTime.format(date))}</time>`:""}
      ${mode?`<span>${esc(mode)}</span>`:""}${skill?`<span>${esc(skill)}</span>`:""}`;
    const description=rollDescription(row);
    return `<article><div class="title-line"><strong>${esc(t(row.label))} · ${esc(row.result)}</strong>
      ${row.outcome?`<small>${esc(t(row.outcome))}</small>`:""}</div>
      ${date||mode||skill?`<small class="roll-history-meta">${metadata}</small>`:""}
      ${row.detail?`<small>${esc(row.detail)}</small>`:""}${description?`<p>${esc(description)}</p>`:""}</article>`;
  }).join("")||`<p class="muted">${t("noRolls")}</p>`}</div>`;
}
function renderJournal(c) {
  main.insertAdjacentHTML("beforeend",`<form id="journal-form" class="panel"><h2>${t("notes")}</h2>
    ${textarea("notes",c.notes)}${textarea("conditions",c.conditions)}${textarea("training",c.training)}
    <div class="grid">${input("trinket",c.trinket||(c.trinketPair?bi(c.trinketPair):""))}
    ${input("patch",c.patch||(c.patchPair?bi(c.patchPair):""))}</div><div><button class="primary">${t("save")}</button></div></form>`+panel("history",history(c.history)));
}
function renderDice() {
  const rows=current?.history||freeRolls;
  main.innerHTML=`<section class="hero"><h1>${t("dice")}</h1>
    <div class="actions"><strong>${current?esc(nameOf(current)):t("noRollCharacter")}</strong>${button("chooseRollCharacter","rollCharacter")}</div></section>
    <div id="playset-dice-section" hidden></div>${panel("rollTypes",rollMenu())}<section class="panel"><form id="dice-form"><div class="grid">${input("expression",diceForm,"text","required maxlength=120")}
    <label>${t("modifier")}<select name="mode">${modeOptions(diceMode)}</select></label></div>
    <div class="actions">${["1d5","1d10","1d20","1d100","2d10","6d10"].map(value=>button(value,"preset",value)).join("")}
    <button class="primary">${t("roll")}</button></div>
    <div id="dice-result" aria-live="polite">${rows.length?resultBox(rows[0]):""}</div></form>
    <details class="dice-pool"><summary><strong>${t("dicePool")}</strong></summary>
      <form id="dice-pool-form">
        <div class="dice-pool-fields">${poolDice.map(sides=>number("d"+sides,0,0,100)).join("")}${number("flatModifier",0,-99999,99999)}</div><output id="dice-pool-preview" aria-live="polite"></output>
        <div class="actions"><button type="submit" class="primary">${t("throwPool")}</button></div>
        <div id="dice-pool-error" class="muted" role="status" hidden></div>
      </form>
    </details></section><div id="free-history">${panel("history",history(rows))}</div>`;
  renderPlaysetRolls();
}
function resultBox(row) {
  const panic=row.label==="panic";
  return `${panic?`<small>${t("panicDieResult")}</small>`:""}<div class="output">${esc(row.result)}</div><p>${row.outcome?esc(t(row.outcome)):""}${row.target!==null?` · ${t(panic?"stressCurrent":"target")} ${row.target}`:""}</p><small>${esc(row.detail)}</small>${rollDescription(row)?`<p>${esc(rollDescription(row))}</p>`:""}`;
}
function renderReference() {
  const links=[["official","https://www.tuesdayknightgames.com/pages/mothership-resources-downloads"],
    ["officialRules","https://www.tuesdayknightgames.com/products/mothership-players-survival-guide"],["wiki","https://www.mothershiprpg.ru/"],
    ["panicTable","https://www.mothershiprpg.ru/rules/panic.html"],["equipmentRules","https://www.mothershiprpg.ru/rules/equipment.html"]];
  main.innerHTML=`<section class="hero"><h1>${t("reference")}</h1><p>${t("refIntro")}</p></section>`+
    `<div class="duo">${panel("stats",`<p>${t("checksRule")}</p>`)}${panel("panic",`<p>${t("panicRule")}</p>`)}
    ${panel("conditions",`<p>${t("conditionsRule")}</p>`)}${panel("sources",links.map(([key,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${t(key)}</a>`).join(""))}</div>`;
}

