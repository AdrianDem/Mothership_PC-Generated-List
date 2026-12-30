Object.assign(words,{
  gmLoot:"Лут и события|Loot and events",gmLootTable:"Таблица лута|Loot table",gmLootNew:"Новая таблица лута|New loot table",
  gmLootEdit:"Редактировать таблицу|Edit table",gmLootReset:"Восстановить стандартную таблицу|Restore default table",gmLootArmor:"Броня и одежда|Armor and clothing",gmLootWeapons:"Оружие|Weapons",
  gmLootSubstances:"Вещества|Substances",gmLootJunk:"Хлам и расходники|Junk and supplies",
  gmLootCategory:"Категория|Category",gmLootRoll:"Бросить на лут|Roll for loot",
  gmLootRows:"Варианты и веса|Outcomes and weights",gmLootInvalid:"Укажите название и хотя бы один вариант с положительным весом.|Enter a name and at least one outcome with a positive weight.",
  gmLootEmpty:"В этой группе нет таблиц лута.|No loot tables in this group.",
  gmPickCatalogItem:"Предмет из справочника|Catalog item",gmAddCatalogItem:"Добавить строку|Add row",gmLootWeight:"Вес|Weight",
  gmMoneyRoll:"Бросить на деньги|Roll for credits",gmMoneyContext:"За что или откуда (необязательно)|Charge or source (optional)",
  gmRangeError:"Минимум должен быть меньше максимума или равен ему.|The minimum must be less than or equal to the maximum.",
  gmDiseaseRoll:"Бросить на болезнь|Roll for illness",gmDiseaseExposure:"Причина заражения|Exposure",
  gmScratch:"Царапина|Scratch",gmBite:"Укус|Bite",gmContact:"Интимный контакт|Intimate contact",
  gmDiseaseFiction:"Вымышленные болезни для игры.|Fictional illnesses for play."
});

const gmLootCategories={armor:"gmLootArmor",weapon:"gmLootWeapons",supply:"gmLootSubstances",junk:"gmLootJunk"};
const gmLootKey="flight-ledger-gm-loot";
const defaultLoot=[
  {id:"locker",title:"Шкафчик экипажа|Crew locker",category:"armor",rows:
    "60 | Рабочий комбинезон | Coveralls\n25 | Джинсы и футболка | Jeans and a T-shirt\n10 | Скафандр | Vaccsuit\n4 | Бронежилет | Armored vest\n1 | Костюм химзащиты | Hazard suit"},
  {id:"armory",title:"Оружейный ящик|Weapon crate",category:"weapon",rows:"40 |\n30 | Боевой нож | Combat knife\n20 | Револьвер | Revolver\n10 | Дробовик | Shotgun"},
  {id:"medcabinet",title:"Шкафчик медпункта|Medical cabinet",category:"supply",rows:"35 |\n40 | Стимулятор | Stimpak\n25 | Обезболивающее | Painkiller"},
  {id:"desk",title:"Ящик письменного стола|Desk drawer",category:"junk",rows:"35 |\n30 | Батарейка | Battery\n25 | Старый пропуск | Expired badge\n10 | Фонарь | Flashlight"}
];
let customLoot=readGmList(gmLootKey);
let lootResult=null;
const lootPlaysetRefs=()=>customLoot.map(table=>normalizePlayset(table.playset)).filter(Boolean);

const diseaseOutcomes={
  gmScratch:"45 |\n30 | Ржавый зуд | Rust itch\n15 | Пепельная сыпь | Ash rash\n10 | Споровая лихорадка | Spore fever",
  gmBite:"30 |\n35 | Лунная дрожь | Moon tremor\n20 | Споровая лихорадка | Spore fever\n15 | Стеклянный озноб | Glass chills",
  gmContact:"50 |\n25 | Неоновая сыпь | Neon rash\n15 | Станционная лихорадка | Station fever\n10 | Стеклянный озноб | Glass chills"
};

function allLootTables() {
  const values=new Map(defaultLoot.map(table=>[table.id,table]));
  for(const entry of customLoot)values.set(entry.id,entry);
  return [...values.values()];
}

function showGmLoot() {
  const groups=renderPlaysetCollection(allLootTables(),"grid gm-template-grid","gmLootEmpty",table=>`<article class="panel">
    <h3>${esc(bi(table.title))}</h3><p class="muted">${t(gmLootCategories[table.category])}</p>
    <div class="actions">${button("gmLootRoll","gmLootRoll",table.id,"primary")}${button("edit","gmLootEdit",table.id)}</div></article>`);
  main.innerHTML=gmSections()+`<section class="panel"><h1>${t("gmLoot")}</h1>
    <div class="actions">${button("gmLootNew","gmLootEdit","","primary")}${button("gmMoneyRoll","gmMoney")}${button("gmDiseaseRoll","gmDisease")}</div>
    <p id="gm-loot-result" role="status"></p><div id="loot-groups" class="playset-groups">${groups}</div></section>`;
  renderLootResult();
}

function renderLootResult() {
  const output=$("#gm-loot-result");
  const visible=lootResult&&(!lootResult.playsetId||lootResult.playsetId===activePlayset?.id);
  if(output)output.textContent=visible?`${bi(lootResult.title)} · ${lootResult.item||t("gmNothing")}`:"";
}

function gmCatalogWeightField(target,kind="") {
  const catalog=Object.entries(items).filter(([,entry])=>!kind||entry[1]===kind);
  return `<div class="actions gm-weight-picker">
    <label>${t("gmPickCatalogItem")}<select data-gm-catalog>${catalog.map(([key,[label]])=>option(key,bi(label))).join("")}</select></label>
    <label>${t("gmLootWeight")}<input type="number" step="1" min="1" max="999999" value="10" data-gm-weight></label>
    ${button("gmAddCatalogItem","gmAddCatalogItem",target)}</div>`;
}

function addGmCatalogRow(target) {
  if(target!=="gmLootRows"&&!enemyPools.includes(target))return;
  const trigger=modal.querySelector(`[data-action="gmAddCatalogItem"][data-value="${target}"]`);
  if(!trigger)return;
  const container=trigger.closest(".gm-weight-picker");
  const key=container.querySelector("[data-gm-catalog]").value;
  const weight=container.querySelector("[data-gm-weight]");
  const field=modal.querySelector(`textarea[name="${target}"]`);
  if(!own(items,key)||!field||!weight.value||!weight.reportValidity())return;
  const line=`${weight.value} | ${items[key][0]}`;
  if(field.value.length+line.length+1>field.maxLength)return;
  field.value=[field.value.trimEnd(),line].filter(Boolean).join("\n");
  field.focus();
}

function saveLootTables(tables) {
  try{localStorage.setItem(gmLootKey,JSON.stringify(tables));}
  catch{formError("storageError");return false;}
  customLoot=tables;
  showGmLoot();
}

function editLootTable(id) {
  const table=allLootTables().find(item=>item.id===id);
  const playset=table?normalizePlayset(table.playset):activePlayset;
  const preset=table&&defaultLoot.some(item=>item.id===id)&&!customLoot.some(item=>item.id===id);
  modalForm(t(table?"gmLootEdit":"gmLootNew"),(playset?`<p>${t("playset")} · <strong dir="auto">${esc(playset.name)}</strong></p>`:"")+
    input("name",table?bi(table.title):"","text","required maxlength=100")+
    `<label>${t("gmLootCategory")}<select name="category">${Object.entries(gmLootCategories).map(([key,label])=>option(key,label,table?.category??"junk")).join("")}</select></label>
    <p class="muted">${t("gmWeightHelp")}</p><label>${t("gmLootRows")}<textarea name="gmLootRows" rows="7" maxlength="16000" required>${esc(table?.rows??"")}</textarea></label>`+gmCatalogWeightField("gmLootRows"),data=>{
      const name=String(data.get("name")).trim(), rows=String(data.get("gmLootRows"));
      if(!name||!parseGmWeights(rows)?.length){formError("gmLootInvalid");return false;}
      const edited={id:table?.id??uuid(),title:table&&name===bi(table.title)?table.title:name,category:data.get("category"),rows,...(playset?{playset}:{})};
      return saveLootTables([...customLoot.filter(item=>item.id!==edited.id),edited]);
    },table&&!preset?button(defaultLoot.some(item=>item.id===id)?"gmLootReset":"remove","gmLootRemove",id,"danger"):"");
}

function removeLootTable(id) {
  const table=customLoot.find(item=>item.id===id);
  if(!table)return;
  const label=defaultLoot.some(item=>item.id===id)?"gmLootReset":"remove";
  modalForm(t(label),`<p>${esc(bi(table.title))}</p>`,()=>saveLootTables(customLoot.filter(item=>item.id!==id)),"",label,"danger");
}

function rollGmLoot(id) {
  const table=allLootTables().find(item=>item.id===id);
  if(!table)return;
  lootResult={title:table.title,item:pickGmWeighted(parseGmWeights(table.rows)??[]),playsetId:normalizePlayset(table.playset)?.id??""};
  renderLootResult();
}

function gmMoneyDialog() {
  modalForm(t("gmMoneyRoll"),`${input("gmMoneyContext","","text","maxlength=120")}
    <div class="grid">${number("gmMinValue",0,-999999999)}${number("gmMaxValue",100,-999999999)}</div>
    <p class="gm-inline-result" role="status"></p>`,(data,form)=>{
    const min=Number(data.get("gmMinValue")),max=Number(data.get("gmMaxValue"));
    const error=form.querySelector("#form-error"), result=form.querySelector(".gm-inline-result");
    if(min>max){result.textContent="";formError("gmRangeError");return false;}
    error.hidden=true;
    const credits=new Intl.NumberFormat(language).format(rollBetween(min,max));
    result.textContent=[data.get("gmMoneyContext").trim(),`${credits} ${t("credits")}`].filter(Boolean).join(" · ");
    return false;
  },"","roll");
}

function gmDiseaseDialog() {
  modalForm(t("gmDiseaseRoll"),`<p class="muted">${t("gmDiseaseFiction")}</p>
    <label>${t("gmDiseaseExposure")}<select name="exposure">${Object.keys(diseaseOutcomes).map(key=>option(key)).join("")}</select></label>
    <p class="gm-inline-result" role="status"></p>`,(data,form)=>{
    const source=diseaseOutcomes[data.get("exposure")]??"";
    form.querySelector(".gm-inline-result").textContent=pickGmWeighted(parseGmWeights(source))||t("gmNothing");
    return false;
  },"","roll");
}
