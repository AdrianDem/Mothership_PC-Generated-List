Object.assign(words,{
  maps:"Карты|Maps", mapNew:"Новая карта|New map", mapBlank:"Карта локации|Location map", mapName:"Название карты|Map name", mapGrid:"Клетки|Grid",
  mapType:"Тип карты|Map type",mapEmptyGrid:"Пустая сетка|Blank grid",
  mapRows:"Ряды|Rows", mapCols:"Столбцы|Columns", mapBackground:"Загрузить план|Upload map image", mapClear:"Убрать фон|Remove background",
  mapToken:"Добавить жетон|Add token", mapCrew:"Жетон персонажа|Character token", mapMarker:"Свободный жетон|Custom token",
  mapSelect:"Выберите жетон, затем клетку. Можно также перетаскивать жетоны или двигать их стрелками.|Select a token, then a cell. You can also drag tokens or move them with the arrow keys.",
  mapImageHelp:"Изображение видно под сеткой. Карта хранится в этом браузере.|The image sits beneath the grid. The map is saved in this browser.",
  mapDelete:"Удалить выбранную карту?|Delete the selected map?", mapExport:"Экспорт карты|Export map", mapImport:"Импорт карты|Import map",
  mapEmpty:"Добавьте карту локации, чтобы разместить жетоны экипажа.|Create a location map to place crew tokens.",
  mapColor:"Цвет жетона|Token color", mapImageError:"Выберите изображение PNG, JPEG, GIF, WebP или AVIF.|Choose a PNG, JPEG, GIF, WebP, or AVIF image.",
  mapShowRoute:"Показывать маршрут|Show route",mapClearRoute:"Очистить маршрут|Clear route",
  mapFit:"Подогнать|Fit board", mapZoom:"Масштаб|Zoom", mapResize:"Настройки карты|Map settings", mapRemoveToken:"Убрать жетон|Remove token", mapDraw:"Рисовать карту|Draw the map", mapMove:"Двигать жетоны|Move tokens"
});
Object.assign(words,{
  fogEnable:"Включить туман войны|Enable fog of war", fogReveal:"Открыть клетки|Reveal cells",
  fogHide:"Закрыть клетки|Hide cells", fogOpenAll:"Открыть всю карту|Reveal all cells",
  fogCloseAll:"Закрыть всю карту|Hide all cells", fogPlayerCode:"Код для игроков содержит только открытое.|The player code contains only revealed content.",
  tokenConceal:"Скрыть жетон|Hide token",tokenReveal:"Показать жетон|Reveal token"
});
const fogBrush=value=>value==="fogReveal"||value==="fogHide";
const visibleMapCell=(board,cell)=>!board.fog||Object.hasOwn(board.fog,cell);
const visibleMapToken=(board,token)=>!token.hidden&&visibleMapCell(board,token.x+token.y*board.cols);
const allFogCells=board=>Object.fromEntries(Array.from({length:board.rows*board.cols},(_,cell)=>[cell,true]));

async function maskMapImage(board) {
  if(!board.image||!board.fog||Object.keys(board.fog).length===board.rows*board.cols)return board.image;
  if(!Object.keys(board.fog).length)return "";
  const image=new Image();
  image.src=board.image;
  await image.decode();
  const canvas=document.createElement("canvas");
  canvas.width=image.naturalWidth;
  canvas.height=image.naturalHeight;
  const context=canvas.getContext("2d");
  context.fillStyle="#151c20";
  context.fillRect(0,0,canvas.width,canvas.height);
  for(const key of Object.keys(board.fog)){
    const col=Number(key)%board.cols,row=Math.floor(Number(key)/board.cols);
    const x=Math.floor(col*canvas.width/board.cols),y=Math.floor(row*canvas.height/board.rows);
    const w=Math.floor((col+1)*canvas.width/board.cols)-x,h=Math.floor((row+1)*canvas.height/board.rows)-y;
    if(w>0&&h>0)context.drawImage(image,x,y,w,h,x,y,w,h);
  }
  return canvas.toDataURL("image/jpeg",.88);
}

async function playerMapSnapshot(board) {
  return {...board,image:await maskMapImage(board),
    tiles:Object.fromEntries(Object.entries(board.tiles||{}).filter(([cell])=>visibleMapCell(board,cell))),
    tokens:board.tokens.filter(token=>visibleMapToken(board,token)).map(token=>{
      if(token.kind!=="enemy")return token;
      const {enemy,kind,...visible}=token;
      return visible;
    })};
}

const terrainTypes={grass:"Трава|Grass",forest:"Растительность|Vegetation",sand:"Песок|Sand",rock:"Скалы|Rocks",water:"Вода|Water",path:"Тропа|Trail",
  void:"Вакуум|Vacuum",metal:"Металл|Metal",ice:"Лёд|Ice",lava:"Лава|Lava"};
const tileTypes={floor:"Пол|Floor",wall:"Стена|Wall",door:"Дверь|Door",erase:"Ластик|Erase",...terrainTypes};
let brush="", maps=[], map=null, selectedToken="", mapZoom=1, mapRenderSerial=0;
const mapDb=new Promise((resolve,reject)=>{
  const req=indexedDB.open("flight-ledger-maps",1);
  req.onupgradeneeded=()=>{
    req.result.createObjectStore("maps",{keyPath:"id"});
    req.result.createObjectStore("headers",{keyPath:"id"});
  };
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(new Error("blocked"));
});
mapDb.catch(()=>{});
async function mapIO(store,method,value) {
  const base=await mapDb;
  return new Promise((resolve,reject)=>{
    const tx=base.transaction(store);
    const req=value===undefined?tx.objectStore(store)[method]():tx.objectStore(store)[method](value);
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function mapWrite(board,deleted=false) {
  const base=await mapDb;
  return new Promise((resolve,reject)=>{
    const tx=base.transaction(["maps","headers"],"readwrite");
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error);
    const full=tx.objectStore("maps"), headers=tx.objectStore("headers");
    if (deleted) { full.delete(board.id); headers.delete(board.id); }
    else { full.put(board); headers.put({id:board.id,name:board.name}); }
  });
}
async function refreshMaps() {
  const serial=++mapRenderSerial;
  const rows=await mapIO("headers","getAll");
  if(serial!==mapRenderSerial||mainView!=="maps") return;
  maps=rows.sort((a,b)=>a.name.localeCompare(b.name,language));
  if(!map && maps.length) map=await mapIO("maps","get",maps[0].id);
  if(serial===mapRenderSerial&&mainView==="maps") drawMap();
}
function renderMaps() {
  main.innerHTML=`<section class="hero"><h1>${t("maps")}</h1>
    <div class="actions">${button("mapNew","mapNew","","primary")}${button("join","mapImport")}</div></section><div id="map-body">${t("loading")}</div>`;
  refreshMaps().catch(report);
}
const colors=["#d4fc86","#ffaaa3","#99ceff","#e1bbff","#ffcb87"];
function drawMap() {
  const area=$("#map-body");
  if(!area) return;
  const scroll=$("#map-scroll");
  const coordinates=scroll?[scroll.scrollLeft,scroll.scrollTop]:[0,0];
  if(!map){ area.innerHTML=`<div class="empty"><p>${t("mapEmpty")}</p></div>`; return; }
  const board=map, gm=appMode==="gm";
  if(!gm&&fogBrush(brush))brush="";
  const drawnTokens=gm?board.tokens:board.tokens.filter(token=>visibleMapToken(board,token)).map(token=>{
      if(token.kind!=="enemy")return token;
      const {enemy,kind,...visible}=token;
      return visible;
    });
  if(!drawnTokens.some(token=>token.id===selectedToken))selectedToken="";
  const selected=drawnTokens.find(token=>token.id===selectedToken);
  const placing=gm&&enemyPlacement?.mapId===board.id;
  const terrain=appMode==="gm"||Object.values(board.tiles||{}).some(type=>own(terrainTypes,type));
  area.innerHTML=`<section class="panel"><div class="toolbar"><label>${t("mapName")}<select id="map-picker">
      ${maps.map(row=>option(row.id,row.name,board.id)).join("")}</select></label><div class="actions">
      ${button("mapResize","mapSettings")}${button("share","mapExport","","primary")}</div></div>
      <div class="actions">${button("mapBackground","mapImage")}${board.image?button("mapClear","mapClear"):""}
      ${button("mapMarker","mapToken","","primary")}${button("mapCrew","mapCrew")}${appMode==="gm"?button("gmPetAdd","gmMapPet"):""}
      ${gm?button(placing?"gmStopEnemy":"gmAddEnemy",placing?"gmStopEnemy":"gmChooseEnemy"):""}
      ${selectedToken?button("mapRemoveToken","mapRemoveToken","","danger"):""}
      ${gm&&selected?button(selected.hidden?"tokenReveal":"tokenConceal","mapTokenVisibility",selected.id):""}</div><p class="muted">${t("mapSelect")}</p>
      <div class="actions">${button("mapShowRoute","mapShowRoute","","",`aria-pressed="${mapShowRoute}"`)}
      ${mapShowRoute&&selectedToken?button("mapClearRoute","mapClearRoute"):""}</div>
      <div class="stepper"><span>${t("mapZoom")}</span>${button("−","mapZoom","-1")}${button("mapFit","mapZoom","fit")}${button("+","mapZoom","1")}</div>
      <div class="actions" aria-label="${t("mapDraw")}">${button("mapMove","brush","","",`aria-pressed="${!brush}"`)}
      ${Object.entries(tileTypes).filter(([key])=>terrain||!own(terrainTypes,key)).map(([key,label])=>button(bi(label),"brush",key,"",`aria-pressed="${key===brush}"`)).join("")}</div>
      ${brush?mapPaintControls():""}
      ${placing?`<p class="muted" role="status">${t("gmEnemyPlaceHelp")} <strong>${esc(enemyTitle(enemyPlacement.template))}</strong></p>`:""}
      ${gm?`<div class="actions">${board.fog?
        ["fogReveal","fogHide"].map(key=>button(key,"brush",key,"",`aria-pressed="${key===brush}"`)).join("")+
        button("fogOpenAll","mapFog","open")+button("fogCloseAll","mapFog","close"):
        button("fogEnable","mapFog","close")}</div>`:""}
      <div id="map-scroll"><div id="board" class="${brush?"map-painting":placing?"map-placing":""}" aria-label="${esc(board.name)}" style="--cols:${board.cols};--rows:${board.rows};--zoom:${mapZoom}">
      ${board.image?`<img class="board-image" alt="" src="${esc(board.image)}">`:""}<div class="board-grid"></div><div class="board-tiles">
      ${Object.entries(board.tiles||{}).filter(([cell])=>gm||visibleMapCell(board,cell)).map(([cell,type])=>`<i class="map-tile" data-type="${type}" style="--x:${Number(cell)%board.cols};--y:${Math.floor(Number(cell)/board.cols)}"></i>`).join("")}</div>
      ${board.fog?`<div class="board-tiles map-fog ${gm?"gm-fog":""}">${Array.from({length:board.cols*board.rows},(_,cell)=>
        visibleMapCell(board,cell)?"":`<i class="map-tile fog-cell" style="--x:${cell%board.cols};--y:${Math.floor(cell/board.cols)}"></i>`).join("")}</div>`:""}
      <canvas class="board-route" aria-hidden="true"></canvas><div class="board-tiles board-preview"></div>
      ${drawnTokens.map(token=>`<button class="map-token ${token.hidden?"token-concealed":""}" type="button" aria-pressed="${selectedToken===token.id}"
      title="${esc(token.detail?`${token.name} — ${token.detail}`:token.name)}" aria-label="${esc(token.name)}" data-token="${token.id}"
      style="--x:${token.x};--y:${token.y};--token:${token.color}">${token.image?`<img alt="" src="${esc(token.image)}">`:token.kind==="pet"?petIcon(token):esc(Array.from(token.name)[0]||"•")}</button>`).join("")}</div></div>
      <div class="actions">${drawnTokens.map(token=>button(token.name,"mapSelect",token.id,"",`aria-pressed="${token.id===selectedToken}"`)).join("")}</div>
      ${selected?.kind==="pet"?renderPetDetails(selected):gm&&selected?.kind==="enemy"?renderEnemyDetails(selected):""}
      </section>`;
  $("#map-scroll").scrollTo(...coordinates);
  renderMapRoute();
}
const validImage=value=>typeof value==="string"&&/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(value);
function normalizeFog(fog,cols,rows) {
  return Object.fromEntries(Object.keys(fog).filter(cell=>/^(0|[1-9]\d*)$/.test(cell)&&Number(cell)<cols*rows).map(cell=>[cell,true]));
}
function normalizeMap(data) {
  if(!data || typeof data.name!=="string"||!Array.isArray(data.tokens)) throw Error("map");
  const cols=n(data.cols,4,80),rows=n(data.rows,4,80);
  return {id:uuid(),name:str(data.name,100)||t("mapBlank"),cols,rows,image:validImage(data.image)?data.image:"",
    ...(data.fog&&typeof data.fog==="object"?{fog:normalizeFog(data.fog,cols,rows)}:{}),
    tiles:Object.fromEntries(Object.entries(data.tiles||{}).filter(([cell,type])=>/^\d+$/.test(cell)&&Number(cell)<cols*rows&&own(tileTypes,type)&&type!=="erase")),
    tokens:data.tokens.filter(token=>token&&typeof token==="object").map(token=>({
      id:uuid(),name:str(token.name,100)||t("unnamed"),color:colors.includes(token.color)?token.color:colors[0],
      image:validImage(token.image)?token.image:"",...(token.hidden===true?{hidden:true}:{}),x:n(token.x,0,cols-1),y:n(token.y,0,rows-1),
      ...(token.kind==="pet"?{kind:"pet",detail:str(token.detail,300),pet:normalizePetStats(token.pet)}:{}),
      ...(token.kind==="enemy"?{kind:"enemy",enemy:normalizeMapEnemy(token.enemy)}:{})
    }))};
}
async function updateMap(board, refresh=false) {
  const previous=map;
  map=board;
  if(!refresh)drawMap();
  try { await mapWrite(board); }
  catch(error) {
    if(map===board){map=previous;drawMap();}
    throw error;
  }
  if(refresh&&map===board)await refreshMaps();
}
function mapSettings(existing) {
  const types=existing?"":`<label>${t("mapType")}<select name="mapType">${option("","mapEmptyGrid")}${Object.entries(landscapeTypes).map(([id,label])=>option(id,label)).join("")}</select></label>`;
  modalForm(t(existing?"mapResize":"mapNew"),`${types}${input("mapName",existing?map.name:"","text",`maxlength="100" ${existing?"required":""} placeholder="${esc(t("mapBlank"))}"`)}
    <div class="grid">${number("mapCols",existing?map.cols:16,4,80)}${number("mapRows",existing?map.rows:12,4,80)}</div>`,
  async data=>{
    const board=existing?structuredClone(map):{id:uuid(),image:"",tokens:[]};
    const type=data.get("mapType"), generated=!existing&&own(landscapeTypes,type);
    board.name=String(data.get("mapName")).trim()||t(generated?landscapeTypes[type]:"mapBlank");
    const oldCols=board.cols;
    board.cols=n(data.get("mapCols"),4,80); board.rows=n(data.get("mapRows"),4,80);
    board.tiles=generated?generateLandscapeTiles(type,board.cols,board.rows):Object.fromEntries(Object.entries(board.tiles||{}).flatMap(([cell,type])=>{
      const x=Number(cell)%oldCols,y=Math.floor(Number(cell)/oldCols);
      return x<board.cols&&y<board.rows?[[x+y*board.cols,type]]:[];
    }));
    if(board.fog)board.fog=Object.fromEntries(Object.keys(board.fog).flatMap(cell=>{
      const x=Number(cell)%oldCols,y=Math.floor(Number(cell)/oldCols);
      return x<board.cols&&y<board.rows?[[x+y*board.cols,true]]:[];
    }));
    for(const token of board.tokens){token.x=Math.min(board.cols-1,token.x);token.y=Math.min(board.rows-1,token.y);}
    await updateMap(board,true);
  },existing?button("remove","mapDelete","","danger"):"");
}
async function mapToken(crew=false) {
  if(crew) {
    const {rows}=await readPage(null,"","",activePlaysetIds());
    modalForm(t("mapCrew"),`<label>${t("search")}<input type="search" id="token-query"></label><label>${t("crew")}
      <select name="character" id="token-crew" required>${rows.map(c=>option(c.id,nameOf(c))).join("")}</select></label>`,
      async data=>{
        const c=await readRecord("crew",data.get("character"));
        if(c&&visibleCrewMember(c)&&matchesActivePlayset(c.playset))await addMapToken(nameOf(c),c.portrait,colors[0]);
      });
    return;
  }
  modalForm(t("mapMarker"),`${input("name","","text","required maxlength=100")}
    <label>${t("mapColor")}<select name="color">${colors.map(c=>option(c,c)).join("")}</select></label>
    <label>${t("portrait")}<input type="file" name="tokenImage" accept="image/png,image/jpeg,image/gif,image/webp,image/avif"></label>`,
    async data=>{
      const file=data.get("tokenImage");
      let portrait="";
      if(file?.size) {
        try {portrait=await imageData(file,192,true);}
        catch {formError("mapImageError");return false;}
      }
      await addMapToken(String(data.get("name")).trim()||t("unnamed"),portrait,data.get("color"));
    });
}
async function addMapToken(name,image,color) {
  const board=structuredClone(map);
  const used=new Set(board.tokens.map(token=>token.x+token.y*board.cols));
  let cell=0;
  while(used.has(cell)&&cell<board.cols*board.rows-1) cell++;
  const token={id:uuid(),name,image,color,x:cell%board.cols,y:Math.floor(cell/board.cols)};
  board.tokens.push(token);
  selectedToken=token.id;
  await updateMap(board);
}
async function moveMapToken(id,x,y,focus=false,route=[]) {
  const board=structuredClone(map), token=board.tokens.find(value=>value.id===id);
  if(!token) return;
  const nextX=clamp(x,0,board.cols-1),nextY=clamp(y,0,board.rows-1);
  if(nextX===token.x&&nextY===token.y) return;
  if(mapShowRoute)rememberMapRoute(board,token,[...route,{x:nextX,y:nextY}]);
  token.x=nextX;token.y=nextY;
  selectedToken=id;
  await updateMap(board);
  if(focus) document.querySelector('[data-token="'+id+'"]')?.focus({preventScroll:true});
}
let drag=null;
main.addEventListener("pointerdown",event=>{
  const token=event.target.closest("[data-token]");
  if(brush||(appMode==="gm"&&enemyPlacement?.mapId===map?.id)||!token||!event.isPrimary||event.button!==0) return;
  const start=map.tokens.find(value=>value.id===token.dataset.token);
  if(!start)return;
  token.setPointerCapture(event.pointerId);
  drag={id:start.id,mapId:map.id,pointer:event.pointerId,x:event.clientX,y:event.clientY,token,route:[{x:start.x,y:start.y}]};
});
main.addEventListener("pointermove",event=>{
  if(drag?.pointer!==event.pointerId||drag.mapId!==map?.id||Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<5)return;
  const point=mapCellAt(map,$("#board"),event);
  if(!point)return;
  const last=drag.route.at(-1);
  if(last.x===point.x&&last.y===point.y)return;
  if(drag.route.length>=320)drag.route.shift();
  drag.route.push(point);
  drag.token.style.visibility=appMode==="gm"||visibleMapCell(map,point.x+point.y*map.cols)?"":"hidden";
  drag.token.style.setProperty("--x",point.x);
  drag.token.style.setProperty("--y",point.y);
  renderMapRoute(drag.id,drag.route);
});
function endMapDrag(event,cancelled=false) {
  if(drag?.pointer!==event.pointerId)return;
  const from=drag;drag=null;
  const board=$("#board");
  if(!board||from.mapId!==map?.id)return;
  if(Math.hypot(event.clientX-from.x,event.clientY-from.y)<5&&!cancelled&&from.route.length===1)return;
  const point=cancelled?null:mapCellAt(map,board,event);
  if(!point){drawMap();return;}
  const token=map.tokens.find(value=>value.id===from.id);
  if(!token)return;
  if(token.x===point.x&&token.y===point.y){
    if(mapShowRoute&&from.route.length>1)rememberMapRoute(map,token,[...from.route,point]);
    selectedToken=token.id;
    drawMap();
    return;
  }
  moveMapToken(from.id,point.x,point.y,false,from.route).catch(report);
}
window.addEventListener("pointercancel",event=>endMapDrag(event,true));
main.addEventListener("lostpointercapture",event=>endMapDrag(event,true));
window.addEventListener("pointerup",event=>endMapDrag(event));
main.addEventListener("keydown",event=>{
  const id=event.target.dataset.token;
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  if(!id||!delta) return;
  event.preventDefault();
  const token=map.tokens.find(value=>value.id===id);
  if(token) moveMapToken(id,token.x+delta[0],token.y+delta[1],true).catch(report);
});
main.addEventListener("click",event=>{
  const board=event.target.closest("#board");
  if(!board) return;
  if(brush)return;
  if(appMode==="gm"&&enemyPlacement?.mapId===map.id&&event.detail>0){
    const point=mapCellAt(map,board,event);
    if(point)placeMapEnemy(point).catch(report);
    return;
  }
  const element=event.target.closest("[data-token]");
  if(element){
    if(selectedToken!==element.dataset.token){selectedToken=element.dataset.token;drawMap();}
    return;
  }
  if(event.detail===0)return;
  const point=mapCellAt(map,board,event);
  if(point&&selectedToken)moveMapToken(selectedToken,point.x,point.y).catch(report);
});
