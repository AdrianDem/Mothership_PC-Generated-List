Object.assign(words,{
  gmTerrain:"Сгенерировать ландшафт|Generate landscape", gmTerrainType:"Тип ландшафта|Landscape type",
  gmTerrainPet:"Поставить случайного питомца|Place a random pet", gmPetAdd:"Добавить питомца|Add a pet",
  gmPetType:"Питомец|Pet", gmRandom:"Случайный|Random", gmNoPetCell:"На карте нет свободной клетки для питомца.|There is no free cell for a pet.",
  gmCharacter:"Сгенерировать персонажа|Generate a character", gmCharacterTag:"Персонаж гейм-мастера|Game Master character",
  gmCharacterName:"Имя (можно оставить пустым)|Name (optional)", gmCharacterHook:"Зацепка для отыгрыша|Roleplaying hook",
  petOrganic:"Органический питомец|Organic pet", petSynthetic:"Синтетический питомец|Synthetic pet",
  petWiki:"Типы из вики|Wiki types", petOriginal:"Авторские питомцы|Original pets", petRulesLink:"Правила питомцев (RU)|Pet rules (RU)",
  petCustomize:"Настроить характеристики|Customize stats",petPreview:"Превью питомца|Pet preview",petReroll:"Перебросить|Reroll",
  petInstincts:"Инстинкты|Instincts", petRestOrganic:"Преимущество на испытания отдыха|Advantage on Rest Saves",
  petRestSynthetic:"+5 к испытаниям отдыха|+5 to Rest Saves"
});

const petProfiles={organic:{label:"petOrganic",wounds:1,health:10,bonus:40,rest:"petRestOrganic"},
  synthetic:{label:"petSynthetic",wounds:2,health:15,bonus:30,rest:"petRestSynthetic"}};
const petSpecies=[
  ["Доковый кот|Dock cat","organic","🐈",[6,10],1],["Ремонтный робот|Repair robot","synthetic","🤖",[12,18],2],
  ["Белая птица|White bird","organic","🕊",[4,8],1],["Лабораторная улитка|Lab snail","organic","🐌",[5,11],1],
  ["Карманный дрон|Pocket drone","synthetic","🛸",[6,12],1],["Старый пёс|Old dog","organic","🐕",[9,15],2]
];
const petWikiLink=()=>`<a href="https://www.mothershiprpg.ru/rules/equipment.html" target="_blank" rel="noopener noreferrer">${t("petRulesLink")}</a>`;

function normalizePetStats(value) {
  if(!own(petProfiles,value?.type)||!Number.isInteger(value.instincts)||value.instincts<0||value.instincts>100)return null;
  const profile=petProfiles[value.type];
  return {type:value.type,instincts:value.instincts,
    health:Number.isInteger(value.health)?n(value.health,1,999):profile.health,
    wounds:Number.isInteger(value.wounds)?n(value.wounds,1,99):profile.wounds,
    ...(Number.isInteger(value.species)&&petSpecies[value.species]?.[1]===value.type?{species:value.species}:{})};
}

function petIcon(token) {
  return petSpecies[token.pet?.species]?.[2]??(token.pet?.type==="synthetic"?"🤖":"🐾");
}

function rollPetProfile(choice) {
  const selected=choice||String(die(petSpecies.length)-1);
  const index=own(petProfiles,selected)?-1:Number(selected);
  const species=petSpecies[index];
  const type=species?.[1]??selected;
  const profile=petProfiles[type];
  const name=species?bi(species[0]):t(profile.label);
  const detail=species?bi(gmTables.find(table=>table.id==="pet").entries[index].text):"";
  return {name,detail,pet:{type,instincts:two()+profile.bonus,
    health:species?rollBetween(...species[3]):profile.health,wounds:species?.[4]??profile.wounds,
    ...(species?{species:index}:{})}};
}

function renderPetDetails(token) {
  const stats=normalizePetStats(token.pet);
  const profile=stats?petProfiles[stats.type]:null;
  return `<div class="map-pet-details"><strong>${esc(token.name)}</strong>${profile?
    `<p>${t(profile.label)} · ${t("health")} ${stats.health} · ${t("wounds")} ${stats.wounds} · ${t("petInstincts")} ${stats.instincts}</p>
    <p class="muted">${t(profile.rest)} · ${petWikiLink()}</p>`:""}${token.detail?`<p>${esc(token.detail)}</p>`:""}</div>`;
}

function petMapToken(board,profile=rollPetProfile("")) {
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
  return {id:uuid(),kind:"pet",...profile,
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
    map=board;selectedToken=board.tokens[0]?.id??"";brush="";enemyPlacement=null;mapZoom=1;
    mainView="maps";
    render({top:true});
  },"","create");
}

function chooseGmMapPet() {
  const id=map.id;
  const wiki=Object.entries(petProfiles).map(([type,profile])=>option(type,profile.label)).join("");
  const original=petSpecies.map(([name],index)=>option(String(index),bi(name))).join("");
  const options=option("","gmRandom","")+`<optgroup label="${esc(t("petWiki"))}">${wiki}</optgroup><optgroup label="${esc(t("petOriginal"))}">${original}</optgroup>`;
  let generated;
  modalForm(t("gmPetAdd"),`<label>${t("gmPetType")}<select name="pet">${options}</select></label>
    <div class="pet-preview"><span id="pet-preview-icon" aria-hidden="true"></span><img id="pet-preview-image" alt="" hidden><strong id="pet-preview-title"></strong></div>
    ${input("name","","text","maxlength=100")}${textarea("desc","")}
    <label>${t("portrait")}<input type="file" name="petImage" accept="image/png,image/jpeg,image/gif,image/webp,image/avif"></label>
    <fieldset><legend>${t("petCustomize")}</legend><div class="grid">${number("health",10,1,999)}${number("wounds",1,1,99)}
    ${number("petInstincts",40,0,100)}</div></fieldset><button type="button" id="pet-reroll">${t("petReroll")}</button><p>${petWikiLink()}</p>`,async data=>{
    if(map?.id!==id)return;
    const board=structuredClone(map);
    const token=petMapToken(board,{name:String(data.get("name")).trim()||generated.name,
      detail:String(data.get("desc")).trim().slice(0,300)||generated.detail,
      pet:{...generated.pet,health:Number(data.get("health")),wounds:Number(data.get("wounds")),instincts:Number(data.get("petInstincts"))}});
    if(!token){formError("gmNoPetCell");return false;}
    const file=data.get("petImage");
    if(file?.size){
      try{token.image=await imageData(file,192,true);}
      catch{formError("mapImageError");return false;}
    }
    if(map?.id!==id)return;
    selectedToken=token.id;brush="";enemyPlacement=null;
    await updateMap({...map,tokens:[...map.tokens,token]});
  },"","create");
  const form=modal.querySelector("form");
  const preview=()=>{
    generated=rollPetProfile(form.elements.pet.value);
    form.querySelector("#pet-preview-icon").textContent=petIcon(generated);
    form.querySelector("#pet-preview-title").textContent=generated.name;
    form.elements.health.value=generated.pet.health;
    form.elements.wounds.value=generated.pet.wounds;
    form.elements.petInstincts.value=generated.pet.instincts;
  };
  form.elements.petImage.addEventListener("change",async()=>{
    const file=form.elements.petImage.files[0], image=form.querySelector("#pet-preview-image");
    image.hidden=true;
    try{
      if(file){
        const src=await imageData(file,192,true);
        if(form.isConnected&&form.elements.petImage.files[0]===file){image.src=src;image.hidden=false;}
      }
    }catch{if(form.isConnected&&form.elements.petImage.files[0]===file)formError("mapImageError");}
  });
  form.elements.pet.addEventListener("change",preview);
  form.querySelector("#pet-reroll").addEventListener("click",preview);
  preview();
}

function generateGmCharacter() {
  const playset=activePlayset;
  modalForm(t("gmCharacter"),`${playset?`<p>${t("playset")} · <strong dir="auto">${esc(playset.name)}</strong></p>`:""}
    <label>${t("role")}<select name="role">${option("","gmRandom","")}${classOptions("")}</select></label>
    ${input("gmCharacterName","","text","maxlength=120")}`,async data=>{
    const selected=data.get("role");
    const role=classKeys.includes(selected)?selected:pick(classKeys);
    const record=draftCharacter(role,pick(attributes.slice(0,4)));
    if(playset)record.playset={...playset};
    record.name=String(data.get("gmCharacterName")).trim();
    if(!record.name)record.generatedName=generateName();
    record.controller="gm";
    const hook=rollGmTable(gmTables.find(table=>table.id==="npc"));
    record.notes=`${t("gmCharacterHook")}\n${bi(hook.text)}`;
    await openNew(record);
  },"","create");
}
