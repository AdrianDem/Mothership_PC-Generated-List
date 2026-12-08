Object.assign(words,{
  gmTerrain:"Сгенерировать ландшафт|Generate landscape", gmTerrainType:"Тип ландшафта|Landscape type",
  gmTerrainPet:"Поставить случайного питомца|Place a random pet", gmPetAdd:"Добавить питомца|Add a pet",
  gmPetType:"Питомец|Pet", gmRandom:"Случайный|Random", gmNoPetCell:"На карте нет свободной клетки для питомца.|There is no free cell for a pet.",
  gmCharacter:"Сгенерировать персонажа|Generate a character", gmCharacterTag:"Персонаж гейм-мастера|Game Master character",
  gmCharacterName:"Имя (можно оставить пустым)|Name (optional)", gmCharacterHook:"Зацепка для отыгрыша|Roleplaying hook",
  petOrganic:"Органический питомец|Organic pet", petSynthetic:"Синтетический питомец|Synthetic pet",
  petWiki:"Типы из вики|Wiki types", petOriginal:"Авторские питомцы|Original pets", petRulesLink:"Правила питомцев (RU)|Pet rules (RU)",
  petInstincts:"Инстинкты|Instincts", petRestOrganic:"Преимущество на испытания отдыха|Advantage on Rest Saves",
  petRestSynthetic:"+5 к испытаниям отдыха|+5 to Rest Saves"
});

const petProfiles={organic:{label:"petOrganic",wounds:1,health:10,bonus:40,rest:"petRestOrganic"},
  synthetic:{label:"petSynthetic",wounds:2,health:15,bonus:30,rest:"petRestSynthetic"}};
const petSpecies=[["Доковый кот|Dock cat","organic"],["Ремонтный робот|Repair robot","synthetic"],["Белая птица|White bird","organic"],
  ["Лабораторная улитка|Lab snail","organic"],["Карманный дрон|Pocket drone","synthetic"],["Старый пёс|Old dog","organic"]];
const petWikiLink=()=>`<a href="https://www.mothershiprpg.ru/rules/equipment.html" target="_blank" rel="noopener noreferrer">${t("petRulesLink")}</a>`;

function normalizePetStats(value) {
  if(!own(petProfiles,value?.type)||!Number.isInteger(value.instincts))return null;
  const {bonus}=petProfiles[value.type];
  if(value.instincts<bonus+2||value.instincts>bonus+20)return null;
  return {type:value.type,instincts:value.instincts};
}

function renderPetDetails(token) {
  const stats=normalizePetStats(token.pet);
  const profile=stats?petProfiles[stats.type]:null;
  return `<div class="map-pet-details"><strong>${esc(token.name)}</strong>${profile?
    `<p>${t(profile.label)} · ${t("health")} ${profile.health} · ${t("wounds")} ${profile.wounds} · ${t("petInstincts")} ${stats.instincts}</p>
    <p class="muted">${t(profile.rest)} · ${petWikiLink()}</p>`:""}${token.detail?`<p>${esc(token.detail)}</p>`:""}</div>`;
}

function petMapToken(board,choice="",name="") {
  const occupied=new Set(board.tokens.map(token=>token.x+token.y*board.cols));
  let cell=-1,best=Infinity;
  const middleX=(board.cols-1)/2,middleY=(board.rows-1)/2;
  for(let index=0;index<board.cols*board.rows;index++) {
    if(occupied.has(index)||["wall","water","rock","forest","void","lava"].includes(board.tiles?.[index]))continue;
    const x=index%board.cols,y=Math.floor(index/board.cols);
    const distance=Math.abs(x-middleX)+Math.abs(y-middleY);
    if(distance<best){best=distance;cell=index;}
  }
  if(cell<0)return null;
  const type=choice||pick([...Object.keys(petProfiles),...petSpecies.map((_,index)=>String(index))]);
  const index=own(petProfiles,type)?-1:n(type,0,petSpecies.length-1);
  const profileType=index<0?type:petSpecies[index][1];
  const profile=petProfiles[profileType];
  const title=index<0?t(profile.label):bi(petSpecies[index][0]);
  const detail=index<0?"":bi(gmTables.find(value=>value.id==="pet").entries[index].text);
  return {id:uuid(),kind:"pet",name:name||title,detail,pet:{type:profileType,instincts:two()+profile.bonus},
    image:"",color:colors[3],x:cell%board.cols,y:Math.floor(cell/board.cols)};
}

function createGmLandscape() {
  const options=Object.entries(landscapeTypes).map(([key,label])=>option(key,label,"forest")).join("");
  modalForm(t("gmTerrain"),`${input("mapName","","text","maxlength=100")}
    <label>${t("gmTerrainType")}<select name="terrain">${options}</select></label>
    <div class="grid">${number("mapCols",24,10,48)}${number("mapRows",16,10,36)}</div>
    <label class="check"><input type="checkbox" name="pet">${t("gmTerrainPet")}</label>`,async data=>{
    const kind=data.get("terrain"), cols=n(data.get("mapCols"),10,48), rows=n(data.get("mapRows"),10,36);
    const name=String(data.get("mapName")).trim()||t(landscapeTypes[kind]);
    const board={id:uuid(),name,cols,rows,image:"",tiles:generateLandscapeTiles(kind,cols,rows),tokens:[]};
    if(data.has("pet")) {
      const token=petMapToken(board);
      if(token)board.tokens.push(token);
    }
    await mapWrite(board);
    map=board;selectedToken=board.tokens[0]?.id??"";brush="";mapZoom=1;
    mainView="maps";
    render({top:true});
  },"","create");
}

function chooseGmMapPet() {
  const id=map.id;
  const wiki=Object.entries(petProfiles).map(([type,profile])=>option(type,profile.label)).join("");
  const original=petSpecies.map(([name],index)=>option(String(index),bi(name))).join("");
  const options=option("","gmRandom","")+`<optgroup label="${esc(t("petWiki"))}">${wiki}</optgroup><optgroup label="${esc(t("petOriginal"))}">${original}</optgroup>`;
  modalForm(t("gmPetAdd"),`<label>${t("gmPetType")}<select name="pet">${options}</select></label>
    ${input("name","","text","maxlength=100")}<p>${petWikiLink()}</p>`,async data=>{
    if(map?.id!==id)return;
    const board=structuredClone(map);
    const token=petMapToken(board,data.get("pet"),String(data.get("name")).trim());
    if(!token){formError("gmNoPetCell");return false;}
    board.tokens.push(token);
    selectedToken=token.id;brush="";
    await updateMap(board);
  },"","create");
}

function generateGmCharacter() {
  modalForm(t("gmCharacter"),`<label>${t("role")}<select name="role">${option("","gmRandom","")}${classOptions("")}</select></label>
    ${input("gmCharacterName","","text","maxlength=120")}`,async data=>{
    const selected=data.get("role");
    const role=classKeys.includes(selected)?selected:pick(classKeys);
    const record=draftCharacter(role,pick(attributes.slice(0,4)));
    record.name=String(data.get("gmCharacterName")).trim();
    if(!record.name)record.generatedName=generateName();
    record.controller="gm";
    const hook=rollGmTable(gmTables.find(table=>table.id==="npc"));
    record.notes=`${t("gmCharacterHook")}\n${bi(hook.text)}`;
    await openNew(record);
  },"","create");
}
