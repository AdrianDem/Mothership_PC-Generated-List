Object.assign(words,{
  gmTerrain:"Сгенерировать ландшафт|Generate landscape", gmTerrainType:"Тип ландшафта|Landscape type",
  gmForest:"Лес|Forest", gmCanyon:"Каньон|Canyon", gmMarsh:"Болото|Marsh", gmOutpost:"Аванпост|Outpost",
  gmTerrainPet:"Поставить случайного питомца|Place a random pet", gmPetAdd:"Добавить питомца|Add a pet",
  gmPetType:"Питомец|Pet", gmRandom:"Случайный|Random", gmNoPetCell:"На карте нет свободной клетки для питомца.|There is no free cell for a pet.",
  gmCharacter:"Сгенерировать персонажа|Generate a character", gmCharacterTag:"Персонаж гейм-мастера|Game Master character",
  gmCharacterName:"Имя (можно оставить пустым)|Name (optional)", gmCharacterHook:"Зацепка для отыгрыша|Roleplaying hook"
});

const landscapeTypes={forest:"gmForest",canyon:"gmCanyon",marsh:"gmMarsh",outpost:"gmOutpost"};
const petNames=["Доковый кот|Dock cat","Ремонтный робот|Repair robot","Белая птица|White bird",
  "Лабораторная улитка|Lab snail","Карманный дрон|Pocket drone","Старый пёс|Old dog"];

function outpostTile(x,y,cols,rows,midX,midY) {
  if(x===midX||y===midY)return "path";
  if(x<2||y<2||x>=cols-2||y>=rows-2)return "sand";
  if(x===midX-1||x===midX+1)return y===Math.floor((y<midY?midY:midY+rows)/2)?"door":"wall";
  if(y===2||y===rows-3||y===midY-1||y===midY+1||x===2||x===cols-3)return "wall";
  return "floor";
}

function generateLandscapeTiles(kind,cols,rows) {
  const tiles={};
  const phase=Math.random()*2*Math.PI;
  const midX=Math.floor(cols/2),midY=Math.floor(rows/2);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++) {
    const trail=midY+Math.round(Math.sin(x/4+phase)*Math.min(3,rows/6));
    const distance=Math.abs(y-trail);
    const patch=Math.sin(x/2+phase)+Math.cos(y/2-phase)+Math.random();
    let tile;
    switch(kind) {
      case "outpost": tile=outpostTile(x,y,cols,rows,midX,midY);break;
      case "canyon": tile=distance===0?"path":distance>=2+Math.floor(patch+2)?"rock":"sand";break;
      case "marsh": {
        const river=midX+Math.round(Math.sin(y/3+phase)*Math.min(4,cols/6));
        tile=distance===0?"path":Math.abs(x-river)<2?"water":patch>1.3?"forest":"grass";
        break;
      }
      default: tile=distance===0?"path":patch>1.1?"forest":patch<-1.15?"rock":"grass";
    }
    tiles[x+y*cols]=tile;
  }
  return tiles;
}

function petMapToken(board,choice="",name="") {
  const occupied=new Set(board.tokens.map(token=>token.x+token.y*board.cols));
  let cell=-1,best=Infinity;
  const middleX=(board.cols-1)/2,middleY=(board.rows-1)/2;
  for(let index=0;index<board.cols*board.rows;index++) {
    if(occupied.has(index)||["wall","water","rock","forest"].includes(board.tiles?.[index]))continue;
    const x=index%board.cols,y=Math.floor(index/board.cols);
    const distance=Math.abs(x-middleX)+Math.abs(y-middleY);
    if(distance<best){best=distance;cell=index;}
  }
  if(cell<0)return null;
  const index=choice===""?die(petNames.length)-1:n(choice,0,petNames.length-1);
  const table=gmTables.find(value=>value.id==="pet");
  return {id:uuid(),kind:"pet",name:name||bi(petNames[index]),detail:bi(table.entries[index].text),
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
  const options=option("","gmRandom","")+petNames.map((name,index)=>option(String(index),bi(name))).join("");
  modalForm(t("gmPetAdd"),`<label>${t("gmPetType")}<select name="pet">${options}</select></label>
    ${input("name","","text","maxlength=100")}`,async data=>{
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
