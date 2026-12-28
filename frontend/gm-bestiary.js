Object.assign(words,{
  gmBestiary:"Бестиарий|Bestiary",gmEnemyCreate:"Новый шаблон|New template",gmEnemyEdit:"Редактировать шаблон|Edit template",
  gmBestiaryHelp:"Задайте диапазоны и веса. Каждый клик по карте создаёт отдельного противника по выбранному шаблону.|Set ranges and weights. Each click on the map creates a new opponent from the selected template.",
  gmEnemyStats:"Диапазоны характеристик|Stat ranges",gmMinValue:"Минимум|Minimum",gmMaxValue:"Максимум|Maximum",
  gmPersonalName:"Случайное человеческое имя|Random human name",gmRank:"Звание|Rank",gmWeapon:"Оружие|Weapon",
  gmArmour:"Броня|Armor",gmLoadout:"Снаряжение|Gear",gmAddEnemy:"Добавить врага|Add enemy",
  gmStopEnemy:"Закончить расстановку|Finish placing",gmEnemyPlaceHelp:"Кликните по клетке, чтобы сгенерировать и поставить врага.|Click a cell to generate and place an enemy.",
  gmEnemyPlaced:"Режим расстановки|Placement mode",gmEnemyPick:"Шаблон врага|Enemy template",gmEnemyRestore:"Восстановить стандартный шаблон|Restore default template",
  gmEnemyInvalid:"Проверьте название, диапазоны и строки с весами.|Check the name, ranges, and weighted rows.",
  gmWeightHelp:"Одна строка на вариант: «вес | название». Веса относительные: 80, 15 и 5 дают 80%, 15% и 5%. Оставьте название после черты пустым для исхода «ничего».|One option per line: “weight | name”. Weights are proportional: 80, 15, and 5 give 80%, 15%, and 5%. Leave the name after the bar empty for a ‘nothing’ outcome.",
  gmNothing:"Ничего|Nothing"
});

const enemyStats=[...attributes,"health","wounds","armor"];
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
const enemyStatLabel=(key)=>key==="armor"?t("gmArmour"):t(key);
const enemyDefault=id=>defaultEnemies.find(template=>template.id===id);

function currentEnemyTemplates() {
  const templates=new Map(defaultEnemies.map(template=>[template.id,template]));
  for(const saved of savedEnemies)templates.set(saved.id,saved);
  return [...templates.values()];
}

function showBestiary() {
  main.innerHTML=gmSections()+`<section class="panel"><h1>${t("gmBestiary")}</h1><p>${t("gmBestiaryHelp")}</p>
    ${button("gmEnemyCreate","gmEnemyEdit","","primary")}
    <div class="grid gm-template-grid">${currentEnemyTemplates().map(template=>`<article class="panel">
    <h3>${esc(enemyTitle(template))}</h3>
    <p class="muted">${enemyStats.slice(0,4).map((key,i)=>`${esc(enemyStatLabel(key))} ${template.ranges[i].join("–")}`).join(" · ")}</p>
    <div class="actions">${button("edit","gmEnemyEdit",template.id)}</div></article>`).join("")}</div></section>`;
}

function saveEnemyTemplates(templates) {
  try{localStorage.setItem(enemyTemplateKey,JSON.stringify(templates));}
  catch{formError("storageError");return false;}
  savedEnemies=templates;
  showBestiary();
}

function editEnemyTemplate(id) {
  const template=currentEnemyTemplates().find(item=>item.id===id);
  const preset=template&&enemyDefault(template.id)&&!savedEnemies.some(saved=>saved.id===template.id);
  const ranges=template?.ranges??enemyStats.map((key,i)=>i<7?[20,40]:i===7?[8,12]:[0,1]);
  const pools=template?.pools??enemyPools.map(()=> "");
  modalForm(t(template?"gmEnemyEdit":"gmEnemyCreate"),
    input("name",template?enemyTitle(template):"","text","required maxlength=100")+
    `<label class="check"><input type="checkbox" name="human" ${template?.human?"checked":""}>${t("gmPersonalName")}</label>
    <fieldset><legend>${t("gmEnemyStats")}</legend>${enemyStats.map((key,i)=>`<div class="grid gm-range">
      <strong>${esc(enemyStatLabel(key))}</strong>${["gmMinValue","gmMaxValue"].map((label,j)=>`<label>${t(label)}<input type="number" name="${key}-${j}" min="0" max="9999" step="1" value="${ranges[i][j]}" required></label>`).join("")}</div>`).join("")}</fieldset>
    <p class="muted">${t("gmWeightHelp")}</p>`+enemyPools.map((key,i)=>`<label>${t(key)}<textarea name="${key}" rows="3" maxlength="16000">${esc(pools[i])}</textarea></label>`+(i?gmCatalogWeightField(key,["","weapon","armor",""][i]):"")).join(""),
    data=>{
      const name=String(data.get("name")).trim();
      const bounds=enemyStats.map(key=>[Number(data.get(key+"-0")),Number(data.get(key+"-1"))]);
      const lists=enemyPools.map(key=>String(data.get(key)));
      if(!name||bounds.some(([min,max])=>min>max)||lists.some(list=>!parseGmWeights(list))){
        formError("gmEnemyInvalid");return false;
      }
      const updated={id:template?.id??uuid(),title:preset&&name===enemyTitle(template)?template.title:name,human:data.has("human"),ranges:bounds,pools:lists};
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
  modalForm(t("gmAddEnemy"),`<label>${t("gmEnemyPick")}<select name="enemy">${currentEnemyTemplates().map(template=>
    option(template.id,enemyTitle(template))).join("")}</select></label><p>${t("gmEnemyPlaceHelp")}</p>`,data=>{
    const template=currentEnemyTemplates().find(item=>item.id===data.get("enemy"));
    if(map?.id!==boardId||!template)return;
    enemyPlacement={mapId:boardId,template};
    brush="";
    drawMap();
  },"","gmEnemyPlaced");
}

function rollEnemy(template) {
  const [rank,...gear]=template.pools.map(pool=>pickGmWeighted(parseGmWeights(pool)??[]));
  const stats=Object.fromEntries(template.ranges.map(([min,max],i)=>[enemyStats[i],rollBetween(min,max)]));
  const title=enemyTitle(template);
  const name=[rank,template.human?bi(generateName()):title].filter(Boolean).join(" ");
  return {name,enemy:{title,rank,stats,gear}};
}

async function placeMapEnemy({x,y}) {
  const {name,enemy}=rollEnemy(enemyPlacement.template);
  const token={id:uuid(),kind:"enemy",name: str(name,100),enemy,color:colors[1],image:"",x,y};
  selectedToken=token.id;
  await updateMap({...map,tokens:[...map.tokens,token]});
}

function normalizeMapEnemy(value) {
  if(!value||typeof value!=="object")return null;
  return {title:str(value.title,100),rank:str(value.rank,100),
    stats:Object.fromEntries(enemyStats.map(key=>[key,n(value.stats?.[key],0,9999)])),
    gear:enemyPools.slice(1).map((_,i)=>str(Array.isArray(value.gear)?value.gear[i]:"",220))};
}

function renderEnemyDetails(token) {
  const enemy=normalizeMapEnemy(token.enemy);
  if(!enemy)return "";
  return `<section class="map-pet-details"><h3>${esc(token.name)}</h3><p>${esc(enemy.title)}</p>
    <dl class="gm-enemy-stats">${enemyStats.map(key=>`<div><dt>${esc(enemyStatLabel(key))}</dt><dd>${enemy.stats[key]}</dd></div>`).join("")}
    ${enemyPools.slice(1).map((key,i)=>`<div><dt>${t(key)}</dt><dd>${esc(enemy.gear[i]||t("gmNothing"))}</dd></div>`).join("")}</dl></section>`;
}
