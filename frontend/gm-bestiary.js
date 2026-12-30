Object.assign(words,{
  gmBestiary:"Бестиарий|Bestiary",gmEnemyCreate:"Новый шаблон|New template",gmEnemyEdit:"Редактировать шаблон|Edit template",
  gmBestiaryHelp:"Задайте диапазоны и веса. Каждый клик по карте создаёт отдельного противника по выбранному шаблону.|Set ranges and weights. Each click on the map creates a new opponent from the selected template.",
  gmEnemyStats:"Диапазоны характеристик|Stat ranges",gmMinValue:"Минимум|Minimum",gmMaxValue:"Максимум|Maximum",
  gmPersonalName:"Случайное человеческое имя|Random human name",gmRank:"Звание|Rank",gmWeapon:"Оружие|Weapon",
  gmArmour:"Броня|Armor",gmLoadout:"Снаряжение|Gear",gmAddEnemy:"Добавить врага|Add enemy",
  gmStopEnemy:"Закончить расстановку|Finish placing",gmEnemyPlaceHelp:"Кликните по клетке, чтобы сгенерировать и поставить врага.|Click a cell to generate and place an enemy.",
  gmEnemyPlaced:"Режим расстановки|Placement mode",gmEnemyPick:"Шаблон врага|Enemy template",gmEnemyRestore:"Восстановить стандартный шаблон|Restore default template",
  gmEnemyInvalid:"Проверьте название, диапазоны и строки с весами.|Check the name, ranges, and weighted rows.",
  gmInstinct:"Инстинкт|Instinct",gmHealthPerWound:"ХП на рану|HP per wound",gmScrapCost:"Цена в скрапе|Scrap cost",
  gmSourcePage:"стр. {0}|p. {0}",gmUnknownRange:"Оставьте обе границы пустыми, если характеристика не указана.|Leave both bounds blank when a stat is unspecified.",
  gmWeightHelp:"Одна строка на вариант: «вес | название». Веса относительные: 80, 15 и 5 дают 80%, 15% и 5%. Оставьте название после черты пустым для исхода «ничего».|One option per line: “weight | name”. Weights are proportional: 80, 15, and 5 give 80%, 15%, and 5%. Leave the name after the bar empty for a ‘nothing’ outcome.",
  gmNothing:"Ничего|Nothing"
});

const enemyStats=[...attributes,"health","wounds","armor","instinct"];
const enemyPools=["gmRank","gmWeapon","gmArmour","gmLoadout"];
const enemyTemplateKey="flight-ledger-bestiary";
const defaultEnemies=[
  {id:"street",title:"Уличный панк|Street punk",human:true,
    ranges:[[25,45],[35,55],[20,35],[25,45],[25,40],[20,40],[20,40],[8,14],[1,2],[0,2]],
    pools:["","65 | Труба | Pipe\n35 | Самодельный пистолет | Improvised pistol","70 |\n30 | Мотоциклетная куртка | Biker jacket","50 |\n50 | Фонарь | Flashlight"]},
  {id:"corporate",title:"Спецназ корпорации|Corporate response trooper",human:true,
    ranges:[[45,65],[35,55],[25,35],[45,65],[30,45],[35,55],[35,55],[14,20],[2,3],[3,6]],
    pools:["80 | Рядовой | Private\n15 | Сержант | Sergeant\n5 | Лейтенант | Lieutenant",
      "70 | Карабин | Carbine\n20 | Дробовик | Shotgun\n10 | Пистолет | Pistol",
      "75 | Тактический жилет | Tactical vest\n25 | Тяжёлая броня | Heavy armor",
      "50 | Радиостанция и фонарь | Radio and flashlight\n35 | Аптечка | Medkit\n15 | Датчик движения | Motion tracker"]},
  {id:"drone",title:"Боевой дрон|Combat drone",human:false,
    ranges:[[25,45],[30,60],[10,25],[40,55],[0,0],[0,0],[30,50],[8,18],[1,2],[2,4]],
    pools:["","65 | Импульсный модуль | Pulse module\n35 | Электрошоковый захват | Shock gripper","1 | Корпус | Armored chassis","1 | Камера | Camera"]},
  {id:"wolf",title:"Волк из стаи|Pack wolf",human:false,
    ranges:[[25,45],[40,65],[10,20],[25,40],[15,30],[20,45],[25,45],[8,13],[1,2],[0,0]],
    pools:["","1 | Укус | Bite","",""]},
  {id:"axe",title:"Налётчик с секирой|Axe raider",human:true,
    ranges:[[45,65],[25,40],[20,40],[35,55],[20,45],[30,50],[30,50],[12,20],[2,3],[0,3]],
    pools:["","1 | Секира | Axe","60 |\n40 | Усиленная куртка | Reinforced jacket","40 |\n60 | Сумка с трофеями | Loot bag"]},
  {id:"cavern",title:"Чёрный пещерный ящер|Black cavern drake",human:false,
    ranges:[[60,85],[35,55],[15,35],[45,65],[20,40],[35,65],[50,70],[25,42],[3,5],[2,6]],
    pools:["","60 | Когти | Claws\n40 | Укус | Bite","1 | Чешуя | Scales",""]}
];
let savedEnemies=readGmList(enemyTemplateKey);
let enemyPlacement=null;

function parseGmWeights(source) {
  const result=[];
  for(const line of source.split(/\r?\n/)){
    if(!line.trim())continue;
    const entry=/^\s*(\d{1,6})\s*\|\s*(.{0,220})$/u.exec(line.trimEnd());
    if(!entry||Number(entry[1])===0||result.length>=100)return null;
    result.push({weight:Number(entry[1]),text:entry[2].trim()});
  }
  return result;
}

function pickGmWeighted(rows) {
  if(!rows.length)return "";
  let roll=Math.random()*rows.reduce((total,row)=>total+row.weight,0);
  for(const row of rows){
    roll-=row.weight;
    if(roll<0)return bi(row.text);
  }
  return bi(rows.at(-1).text);
}

const rollBetween=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
const enemyTitle=template=>bi(template.title);
const enemyStatLabel=(key,playset)=>t(({armor:"gmArmour",instinct:"gmInstinct",health:playset?"gmHealthPerWound":"health"})[key]??key);
const enemyDefault=id=>defaultEnemies.find(template=>template.id===id);

function bestiaryStats(template) {
  const keys=template.source?["combat","instinct","wounds","health",...enemyStats.filter(key=>!["combat","instinct","wounds","health"].includes(key))]:enemyStats.slice(0,4);
  return keys.flatMap(key=>{
    const range=template.ranges[enemyStats.indexOf(key)];
    if(!range)return [];
    const [min,max]=range;
    return `${enemyStatLabel(key,template.source)} ${min===max?min:range.join("–")}`;
  }).join(" · ");
}

function bestiarySource(source) {
  return source?`${source.playset} · ${fillMessage("gmSourcePage",source.page)}`:"";
}

function currentEnemyTemplates() {
  const templates=new Map(defaultEnemies.map(template=>[template.id,template]));
  for(const saved of savedEnemies)templates.set(saved.id,saved);
  return [...templates.values()];
}

function enemyTemplatePlayset(template) {
  if(!template)return null;
  const saved=normalizePlayset(template.playset);
  if(saved)return saved;
  return template.source?.playset==="Пока бегут Быки"&&typeof template.id==="string"&&template.id.startsWith("bulls-v6-")
    ?normalizePlayset({id:bullsV6Fingerprint,name:template.source.playset}):null;
}

const bestiaryPlaysetRefs=()=>savedEnemies.map(enemyTemplatePlayset).filter(Boolean);

function showBestiary() {
  const groups=renderPlaysetCollection(currentEnemyTemplates(),"grid gm-template-grid bestiary-grid","playsetNoEnemyTemplates",
    template=>`<article class="panel">
      <h3>${esc(enemyTitle(template))}</h3>
      ${template.source?`<small class="muted">${esc(bestiarySource(template.source))}</small>`:""}
      <p class="muted">${esc(bestiaryStats(template))}</p>
      <div class="actions">${button("edit","gmEnemyEdit",template.id)}</div></article>`,enemyTemplatePlayset);
  main.innerHTML=gmSections()+`<section class="panel"><h1>${t("gmBestiary")}</h1><p>${t("gmBestiaryHelp")}</p>
    <div class="actions">${button("gmEnemyCreate","gmEnemyEdit","","primary")}${button("gmEnemyImport","gmEnemyImport")}</div>
    <div id="bestiary-groups" class="playset-groups">${groups}</div></section>`;
}

function saveEnemyTemplates(templates) {
  try{localStorage.setItem(enemyTemplateKey,JSON.stringify(templates));}
  catch{formError("storageError");return false;}
  savedEnemies=templates;
  showBestiary();
}

function editEnemyTemplate(id) {
  const template=currentEnemyTemplates().find(item=>item.id===id);
  const playset=template?enemyTemplatePlayset(template):activePlayset;
  const preset=template&&enemyDefault(template.id)&&!savedEnemies.some(saved=>saved.id===template.id);
  const ranges=template?.ranges??enemyStats.map((key,i)=>key==="instinct"?null:i<7?[20,40]:key==="health"?[8,12]:[0,1]);
  const pools=template?.pools??enemyPools.map(()=> "");
  modalForm(t(template?"gmEnemyEdit":"gmEnemyCreate"),
    (playset?`<p>${t("playset")} · <strong dir="auto">${esc(playset.name)}</strong></p>`:"")+
    input("name",template?enemyTitle(template):"","text","required maxlength=100")+
    `<label class="check"><input type="checkbox" name="human" ${template?.human?"checked":""}>${t("gmPersonalName")}</label>
    <fieldset><legend>${t("gmEnemyStats")}</legend><p class="muted">${t("gmUnknownRange")}</p>${enemyStats.map((key,i)=>`<div class="grid gm-range">
      <strong>${esc(enemyStatLabel(key,template?.source))}</strong>${["gmMinValue","gmMaxValue"].map((label,j)=>`<label>${t(label)}<input type="number" name="${key}-${j}" min="0" max="9999" step="1" value="${ranges[i]?.[j]??""}"></label>`).join("")}</div>`).join("")}</fieldset>
    <p class="muted">${t("gmWeightHelp")}</p>`+enemyPools.map((key,i)=>`<label>${t(key)}<textarea name="${key}" rows="3" maxlength="16000">${esc(pools[i])}</textarea></label>`+(i?gmCatalogWeightField(key,["","weapon","armor",""][i]):"")).join(""),
    data=>{
      const name=String(data.get("name")).trim();
      const bounds=enemyStats.map(key=>{
        const values=[data.get(key+"-0"),data.get(key+"-1")];
        return values.every(value=>value==="")?null:values.map(value=>value===""?NaN:Number(value));
      });
      const lists=enemyPools.map(key=>String(data.get(key)));
      if(!name||bounds.some(range=>range&&(!range.every(Number.isFinite)||range[0]>range[1]))||lists.some(list=>!parseGmWeights(list))){
        formError("gmEnemyInvalid");return false;
      }
      const updated={...template,id:template?.id??uuid(),title:template&&name===enemyTitle(template)?template.title:name,human:data.has("human"),ranges:bounds,pools:lists,...(playset?{playset}:{})};
      return saveEnemyTemplates([...savedEnemies.filter(item=>item.id!==updated.id),updated]);
    },template&&!preset?button(enemyDefault(id)?"gmEnemyRestore":"remove","gmEnemyRemove",id,"danger"):"");
}

function removeEnemyTemplate(id) {
  const template=savedEnemies.find(item=>item.id===id);
  if(!template)return;
  modalForm(t(enemyDefault(id)?"gmEnemyRestore":"remove"),`<p>${esc(enemyTitle(template))}</p>`,()=>
    saveEnemyTemplates(savedEnemies.filter(item=>item.id!==id)),"",enemyDefault(id)?"gmEnemyRestore":"remove","danger");
}

function chooseMapEnemy() {
  const boardId=map.id;
  const templates=currentEnemyTemplates().map(template=>({template,id:enemyTemplatePlayset(template)?.id??""}));
  const groups=playsetGroups().flatMap(group=>{
    const options=templates.filter(entry=>entry.id===group.id).map(({template})=>option(template.id,enemyTitle(template))).join("");
    return options&&activePlayset?`<optgroup label="${esc(group.name)}">${options}</optgroup>`:options;
  }).join("");
  modalForm(t("gmAddEnemy"),`<label>${t("gmEnemyPick")}<select name="enemy">${groups}</select></label><p>${t("gmEnemyPlaceHelp")}</p>`,data=>{
    const template=templates.find(entry=>entry.template.id===data.get("enemy")&&(!entry.id||entry.id===activePlayset?.id))?.template;
    if(map?.id!==boardId||!template)return;
    enemyPlacement={mapId:boardId,template};
    brush="";
    drawMap();
  },"","gmEnemyPlaced");
}

function rollEnemy(template) {
  const [rank,...gear]=template.pools.map(pool=>pickGmWeighted(parseGmWeights(pool)??[]));
  const stats=Object.fromEntries(enemyStats.flatMap((key,i)=>{
    const range=template.ranges[i];
    return range?[[key,rollBetween(...range)]]:[];
  }));
  const title=enemyTitle(template);
  const name=[rank,template.human?bi(generateName()):title].filter(Boolean).join(" ");
  return {name,enemy:{title,rank,stats,gear,...(template.source?{source:template.source}:{})}};
}

async function placeMapEnemy({x,y}) {
  const {name,enemy}=rollEnemy(enemyPlacement.template);
  const token={id:uuid(),kind:"enemy",name: str(name,100),enemy,color:colors[1],image:"",x,y};
  selectedToken=token.id;
  await updateMap({...map,tokens:[...map.tokens,token]});
}

function normalizeMapEnemy(value) {
  if(!value||typeof value!=="object")return null;
  const source=value.source&&typeof value.source==="object"&&str(value.source.playset,120)?{
    playset:str(value.source.playset,120),page:n(value.source.page,1,9999),cost:n(value.source.cost,0,9999)
  }:null;
  return {title:str(value.title,100),rank:str(value.rank,100),
    stats:Object.fromEntries(enemyStats.filter(key=>Number.isFinite(value.stats?.[key])).map(key=>[key,n(value.stats[key],0,9999)])),
    gear:enemyPools.slice(1).map((_,i)=>str(Array.isArray(value.gear)?value.gear[i]:"",220)),...(source?{source}:{})};
}

function renderEnemyDetails(token) {
  const enemy=normalizeMapEnemy(token.enemy);
  if(!enemy)return "";
  return `<section class="map-pet-details"><h3>${esc(token.name)}</h3><p>${esc(enemy.title)}</p>
    ${enemy.source?`<p class="muted">${esc(bestiarySource(enemy.source))}</p>`:""}
    <dl class="gm-enemy-stats">${Object.entries(enemy.stats).map(([key,value])=>`<div><dt>${esc(enemyStatLabel(key,enemy.source))}</dt><dd>${value}</dd></div>`).join("")}
    ${enemy.source?`<div><dt>${t("gmScrapCost")}</dt><dd>${enemy.source.cost}</dd></div>`:""}
    ${enemyPools.slice(1).flatMap((key,i)=>enemy.source&&!enemy.gear[i]?[]:`<div><dt>${t(key)}</dt><dd>${esc(enemy.gear[i]||t("gmNothing"))}</dd></div>`).join("")}</dl></section>`;
}
