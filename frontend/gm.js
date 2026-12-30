Object.assign(words,{
  gm:"Гейм-мастер|Game Master", gmTitle:"Панель гейм-мастера|Game Master panel", gmIntro:"Бросайте по таблицам или соберите сцену из контракта, места, встречи и осложнения.|Roll on a table or build a scene from a contract, location, encounter and complication.",
  gmScene:"Собрать сцену|Build a scene", gmTables:"Таблицы событий|Event tables", gmResult:"Последний бросок|Latest roll", gmNoResult:"Результат появится после броска.|Roll a table to see the result here.",
  gmViewTable:"Посмотреть таблицу|View table", gmHistory:"История гейм-мастера|Game Master history", gmNoHistory:"Предыдущих бросков пока нет.|No earlier rolls yet.", gmSources:"Материалы для гейм-мастера|Game Master references",
  gmCustomTables:"Свои таблицы|Custom tables", gmAddTable:"Добавить таблицу|Add table", gmEditTable:"Редактировать таблицу|Edit table", gmRemoveTable:"Удалить таблицу?|Delete this table?",
  gmTableName:"Название таблицы|Table name", gmTableDie:"Кость|Die", gmTableRows:"Строки таблицы|Table rows",
  gmTableInvalid:"Проверьте название и заполните весь диапазон без пропусков и пересечений. Максимум 300 знаков на язык в строке.|Enter a name and cover the full range without gaps or overlaps. Each outcome can contain up to 300 characters per language.",
  gmTableLimit:"Достигнут лимит в 40 пользовательских таблиц.|The limit of 40 custom tables has been reached.",
  gmNoCustom:"Здесь появятся ваши таблицы.|Your own tables will appear here."
});

const gmDice=Object.freeze({d6:{sides:6,start:1},d10:{sides:10,start:1},d20:{sides:20,start:1},
  d100:{sides:100,start:1},"d100-0":{sides:100,start:0}});
const gmCustomKey="flight-ledger-gm-tables", gmHistoryKey="flight-ledger-gm-history";
const gmHistoryLimit=30;

function readGmList(key) {
  try {
    const data=JSON.parse(localStorage.getItem(key));
    return Array.isArray(data)?data:[];
  } catch {return [];}
}

function parseGmTable(id,title,dieKey,source,playset) {
  if(typeof id!=="string"||typeof title!=="string"||!title.trim()||title.length>80||
     !own(gmDice,dieKey)||typeof source!=="string"||source.length>65000)return null;
  const {sides,start}=gmDice[dieKey];
  const entries=[];
  for(const line of source.trim().split(/\r?\n/u)) {
    if(!line.trim())continue;
    const [range,ru,en="",...extra]=line.split("|").map(value=>value.trim());
    const match=/^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/u.exec(range);
    if(!match||extra.length||(!ru&&!en)||ru?.length>300||en.length>300)return null;
    const min=Number(match[1]), max=Number(match[2]??match[1]);
    if(max<min||min<start||max>=start+sides)return null;
    entries.push({min,max,text:`${ru||en}|${en||ru}`});
  }
  entries.sort((a,b)=>a.min-b.min);
  let next=start;
  for(const row of entries) {
    if(row.min!==next)return null;
    next=row.max+1;
  }
  return next===start+sides?{id,title:title.trim(),die:dieKey,source,entries,...(playset?{playset}:{})}:null;
}

let gmCustomTables=readGmList(gmCustomKey).slice(0,40).map(row=>row&&parseGmTable(row.id,row.title,row.die,row.source,row.playset)).filter(Boolean);
const gmTablePlaysetRefs=()=>gmCustomTables.map(table=>normalizePlayset(table.playset)).filter(Boolean);
let gmHistory=readGmList(gmHistoryKey).slice(0,gmHistoryLimit).filter(group=>Array.isArray(group?.rolls)&&group.rolls.length>0&&
  group.rolls.every(roll=>typeof roll?.title==="string"&&typeof roll?.text==="string"&&own(gmDice,roll.die)&&Number.isInteger(roll.value)));

function gmDieLabel(key) {
  return key==="d100-0"?"d100 (00–99)":key;
}

function gmValue(key,value) {
  return key==="d100-0"?String(value).padStart(2,"0"):String(value);
}

function rollGmTable(table) {
  const {sides,start}=gmDice[table.die];
  const value=die(sides)+start-1;
  const entry=table.entries.find(row=>value>=row.min&&value<=row.max);
  return {title:table.title,custom:table.source!==undefined,die:table.die,value,text:entry.text};
}

const gmRollTitle=roll=>roll.custom?roll.title:bi(roll.title);

function renderGmRolls(group) {
  return `<ul class="gm-rolls">${group.rolls.map(roll=>`<li><strong>${esc(gmRollTitle(roll))}</strong>
    <span class="gm-roll-number">${esc(gmDieLabel(roll.die))} → ${gmValue(roll.die,roll.value)}</span><p>${esc(bi(roll.text))}</p></li>`).join("")}</ul>`;
}

function renderGmResults(focus=false) {
  const current=$("#gm-current"), history=$("#gm-history");
  current.innerHTML=gmHistory.length?renderGmRolls(gmHistory[0]):`<p class="muted">${t("gmNoResult")}</p>`;
  history.innerHTML=gmHistory.length>1?gmHistory.slice(1).map(group=>`<details>
    <summary>${esc(group.rolls.length>1?t("gmScene"):gmRollTitle(group.rolls[0]))} · ${esc(new Date(group.at).toLocaleString(language))}</summary>
    ${renderGmRolls(group)}</details>`).join(""):`<p class="muted">${t("gmNoHistory")}</p>`;
  if(focus)current.focus();
}

function addGmRoll(tables) {
  gmHistory=[{at:Date.now(),rolls:tables.map(rollGmTable)},...gmHistory].slice(0,gmHistoryLimit);
  try {localStorage.setItem(gmHistoryKey,JSON.stringify(gmHistory));} catch {notify("storageError");}
  renderGmResults(true);
}

function gmTableCard(table) {
  const custom=table.source!==undefined;
  return `<article class="gm-table-card">
    <h3>${esc(custom?table.title:bi(table.title))}</h3><p class="muted">${esc(gmDieLabel(table.die))}</p>
    <div class="actions">${button("roll","gmRoll",table.id,"primary")}${button("gmViewTable","gmViewTable",table.id)}
    ${custom?button("edit","gmEditTable",table.id):""}</div></article>`;
}

function renderGm() {
  if(gmSection==="quest"){showQuestPatches();return;}
  if(gmSection==="bestiary"){showBestiary();return;}
  if(gmSection==="loot"){showGmLoot();return;}
  main.innerHTML=gmSections()+`<section class="hero"><h1>${t("gmTitle")}</h1><p>${t("gmIntro")}</p>
    <div class="actions">${button("gmScene","gmScene","","primary")}${button("gmTerrain","gmTerrain")}
    ${button("gmCharacter","gmCharacter")}${button("gmAddTable","gmEditTable")}</div></section>
    ${panel("gmResult",'<div id="gm-current" tabindex="-1" aria-live="polite"></div>')}
    ${panel("gmTables",`<div class="gm-table-grid">${gmTables.map(gmTableCard).join("")}</div>`)}
    ${panel("gmCustomTables",`<div class="playset-groups">${renderPlaysetCollection(gmCustomTables,"gm-table-grid","gmNoCustom",gmTableCard)}</div>`)}
    ${panel("gmHistory",'<div id="gm-history" class="guide"></div>')}
    ${panel("gmSources",`<div class="actions"><a href="https://www.mothershiprpg.ru/generators/navigation.html" target="_blank" rel="noopener noreferrer">${t("wiki")}</a>
      <a href="https://www.tuesdayknightgames.com/products/mothership-wardens-operations-manual" target="_blank" rel="noopener noreferrer">Warden’s Operations Manual (EN)</a>${petWikiLink()}</div>`)}`;
  renderGmResults();
}

function viewGmTable(table) {
  const label=table.source!==undefined?table.title:bi(table.title);
  const rows=table.entries.map(({min,max,text})=>`<li><b>${gmValue(table.die,min)}${min===max?"":"–"+gmValue(table.die,max)}</b> ${esc(bi(text))}</li>`);
  modal.innerHTML=`<h2>${esc(label)}</h2><p class="muted">${esc(gmDieLabel(table.die))}</p><ul class="gm-rolls">${rows.join("")}</ul>
    <div class="actions">${button("done","close")}</div>`;
  if(!modal.open)modal.showModal();
}

function saveGmTables(tables) {
  const stored=tables.map(({id,title,die,source,playset})=>({id,title,die,source,...(playset?{playset}:{})}));
  try {localStorage.setItem(gmCustomKey,JSON.stringify(stored));} catch {formError("storageError");return false;}
  gmCustomTables=tables;
  renderGm();
}

function editGmTable(table) {
  if(!table&&gmCustomTables.length>=40){notify("gmTableLimit");return;}
  const playset=table?normalizePlayset(table.playset):activePlayset;
  const options=Object.keys(gmDice).map(key=>option(key,gmDieLabel(key),table?.die??"d6")).join("");
  const help=language==="ru"?"Одна строка на исход. Введите диапазон, затем текст. Второй язык необязателен. Заполните все значения кости без пересечений.":
    "Put one outcome on each line. Enter the range, then the text. A second language is optional. Cover each value exactly once.";
  modalForm(t(table?"gmEditTable":"gmAddTable"),`${playset?`<p>${t("playset")} · <strong dir="auto">${esc(playset.name)}</strong></p>`:""}${input("gmTableName",table?.title??"","text","maxlength=80 required")}
    <label>${t("gmTableDie")}<select name="gmTableDie">${options}</select></label>
    <p class="muted">${esc(help)} <code>1–3 | Сбой связи | Comms failure</code></p>
    <label>${t("gmTableRows")}<textarea name="gmTableRows" maxlength="65000" required>${esc(table?.source??"")}</textarea></label>`,data=>{
    const next=parseGmTable(table?.id??uuid(),data.get("gmTableName"),data.get("gmTableDie"),data.get("gmTableRows"),playset);
    if(!next){formError("gmTableInvalid");return false;}
    return saveGmTables(table?gmCustomTables.map(item=>item.id===table.id?next:item):[...gmCustomTables,next]);
  },table?button("remove","gmRemoveTable",table.id,"danger"):"");
}

function handleGmAction(action,id) {
  const custom=gmCustomTables.find(table=>table.id===id&&matchesActivePlayset(normalizePlayset(table.playset)));
  const table=custom??gmTables.find(value=>value.id===id);
  switch(action) {
    case "gmRoll": if(table)addGmRoll([table]);break;
    case "gmScene": addGmRoll(["contract","location","encounter","incident"].map(key=>gmTables.find(table=>table.id===key)));break;
    case "gmTerrain": createGmLandscape();break;
    case "gmCharacter": generateGmCharacter();break;
    case "gmMapPet": if(map)chooseGmMapPet();break;
    case "gmViewTable": if(table)viewGmTable(table);break;
    case "gmEditTable": if(!id||custom)editGmTable(custom);break;
    case "gmRemoveTable": if(custom)modalForm(t("gmRemoveTable"),`<p>${esc(custom.title)}</p>`,()=>
      saveGmTables(gmCustomTables.filter(table=>table.id!==id)),"","remove","danger");break;
  }
}
