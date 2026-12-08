Object.assign(words,{
  maps:"Карты|Maps", mapNew:"Новая карта|New map", mapBlank:"Карта локации|Location map", mapName:"Название карты|Map name", mapGrid:"Клетки|Grid",
  mapRows:"Ряды|Rows", mapCols:"Столбцы|Columns", mapBackground:"Загрузить план|Upload map image", mapClear:"Убрать фон|Remove background",
  mapToken:"Добавить жетон|Add token", mapCrew:"Жетон персонажа|Character token", mapMarker:"Свободный жетон|Custom token",
  mapSelect:"Выберите жетон, затем клетку. Можно также перетаскивать жетоны или двигать их стрелками.|Select a token, then a cell. You can also drag tokens or move them with the arrow keys.",
  mapImageHelp:"Изображение видно под сеткой. Карта хранится в этом браузере.|The image sits beneath the grid. The map is saved in this browser.",
  mapDelete:"Удалить выбранную карту?|Delete the selected map?", mapExport:"Экспорт карты|Export map", mapImport:"Импорт карты|Import map",
  mapEmpty:"Добавьте карту локации, чтобы разместить жетоны экипажа.|Create a location map to place crew tokens.",
  mapColor:"Цвет жетона|Token color", mapImageError:"Выберите изображение PNG, JPEG, GIF, WebP или AVIF.|Choose a PNG, JPEG, GIF, WebP, or AVIF image.",
  mapFit:"Подогнать|Fit board", mapZoom:"Масштаб|Zoom", mapResize:"Настройки карты|Map settings", mapRemoveToken:"Убрать жетон|Remove token", mapDraw:"Рисовать карту|Draw the map", mapMove:"Двигать жетоны|Move tokens"
});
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
  const board=map;
  const pet=board.tokens.find(token=>token.id===selectedToken&&token.kind==="pet");
  const terrain=appMode==="gm"||Object.values(board.tiles||{}).some(type=>own(terrainTypes,type));
  area.innerHTML=`<section class="panel"><div class="toolbar"><label>${t("mapName")}<select id="map-picker">
      ${maps.map(row=>option(row.id,row.name,board.id)).join("")}</select></label><div class="actions">
      ${button("mapResize","mapSettings")}${button("share","mapExport","","primary")}</div></div>
      <div class="actions">${button("mapBackground","mapImage")}${board.image?button("mapClear","mapClear"):""}
      ${button("mapMarker","mapToken","","primary")}${button("mapCrew","mapCrew")}${appMode==="gm"?button("gmPetAdd","gmMapPet"):""}
      ${selectedToken?button("mapRemoveToken","mapRemoveToken","","danger"):""}</div><p class="muted">${t("mapSelect")}</p>
      <div class="stepper"><span>${t("mapZoom")}</span>${button("−","mapZoom","-1")}${button("mapFit","mapZoom","fit")}${button("+","mapZoom","1")}</div>
      <div class="actions" aria-label="${t("mapDraw")}">${button("mapMove","brush","","",`aria-pressed="${!brush}"`)}
      ${Object.entries(tileTypes).filter(([key])=>terrain||!own(terrainTypes,key)).map(([key,label])=>button(bi(label),"brush",key,"",`aria-pressed="${key===brush}"`)).join("")}</div>
      <div id="map-scroll"><div id="board" aria-label="${esc(board.name)}" style="--cols:${board.cols};--rows:${board.rows};--zoom:${mapZoom}">
      ${board.image?`<img class="board-image" alt="" src="${esc(board.image)}">`:""}<div class="board-grid"></div><div class="board-tiles">
      ${Object.entries(board.tiles||{}).map(([cell,type])=>`<i class="map-tile" data-type="${type}" style="--x:${Number(cell)%board.cols};--y:${Math.floor(Number(cell)/board.cols)}"></i>`).join("")}</div>
      ${board.tokens.map(token=>`<button class="map-token" type="button" aria-pressed="${selectedToken===token.id}"
      title="${esc(token.detail?`${token.name} — ${token.detail}`:token.name)}" aria-label="${esc(token.name)}" data-token="${token.id}"
      style="--x:${token.x};--y:${token.y};--token:${token.color}">${token.image?`<img alt="" src="${esc(token.image)}">`:token.kind==="pet"?"🐾":esc(Array.from(token.name)[0]||"•")}</button>`).join("")}</div></div>
      <div class="actions">${board.tokens.map(token=>button(token.name,"mapSelect",token.id,"",`aria-pressed="${token.id===selectedToken}"`)).join("")}</div>
      ${pet?renderPetDetails(pet):""}
      </section>`;
  $("#map-scroll").scrollTo(...coordinates);
}
const validImage=value=>typeof value==="string"&&/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(value);
function normalizeMap(data) {
  if(!data || typeof data.name!=="string"||!Array.isArray(data.tokens)) throw Error("map");
  const cols=n(data.cols,4,80),rows=n(data.rows,4,80);
  return {id:uuid(),name:str(data.name,100)||t("mapBlank"),cols,rows,image:validImage(data.image)?data.image:"",
    tiles:Object.fromEntries(Object.entries(data.tiles||{}).filter(([cell,type])=>/^\d+$/.test(cell)&&Number(cell)<cols*rows&&own(tileTypes,type)&&type!=="erase")),
    tokens:data.tokens.filter(token=>token&&typeof token==="object").map(token=>({
      id:uuid(),name:str(token.name,100)||t("unnamed"),color:colors.includes(token.color)?token.color:colors[0],
      image:validImage(token.image)?token.image:"",x:n(token.x,0,cols-1),y:n(token.y,0,rows-1),
      ...(token.kind==="pet"?{kind:"pet",detail:str(token.detail,300),pet:normalizePetStats(token.pet)}:{})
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
  modalForm(t(existing?"mapResize":"mapNew"),`${input("mapName",existing?map.name:t("mapBlank"),"text","required maxlength=100")}
    <div class="grid">${number("mapCols",existing?map.cols:16,4,80)}${number("mapRows",existing?map.rows:12,4,80)}</div>`,
  async data=>{
    const board=existing?structuredClone(map):{id:uuid(),image:"",tokens:[]};
    board.name=String(data.get("mapName")).trim()||t("mapBlank");
    const oldCols=board.cols;
    board.cols=n(data.get("mapCols"),4,80); board.rows=n(data.get("mapRows"),4,80);
    board.tiles=Object.fromEntries(Object.entries(board.tiles||{}).flatMap(([cell,type])=>{
      const x=Number(cell)%oldCols,y=Math.floor(Number(cell)/oldCols);
      return x<board.cols&&y<board.rows?[[x+y*board.cols,type]]:[];
    }));
    for(const token of board.tokens){token.x=Math.min(board.cols-1,token.x);token.y=Math.min(board.rows-1,token.y);}
    await updateMap(board,true);
  },existing?button("remove","mapDelete","","danger"):"");
}
async function mapToken(crew=false) {
  if(crew) {
    const {rows}=await readPage(null,"","");
    modalForm(t("mapCrew"),`<label>${t("search")}<input type="search" id="token-query"></label><label>${t("crew")}
      <select name="character" id="token-crew" required>${rows.map(c=>option(c.id,nameOf(c))).join("")}</select></label>`,
      async data=>{
        const c=await readRecord("crew",data.get("character"));
        if(c) await addMapToken(nameOf(c),c.portrait,colors[0]);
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
async function moveMapToken(id,x,y,focus=false) {
  const board=structuredClone(map), token=board.tokens.find(value=>value.id===id);
  if(!token) return;
  const nextX=clamp(x,0,board.cols-1),nextY=clamp(y,0,board.rows-1);
  if(nextX===token.x&&nextY===token.y) return;
  token.x=nextX;token.y=nextY;
  selectedToken=id;
  await updateMap(board);
  if(focus) document.querySelector('[data-token="'+id+'"]')?.focus({preventScroll:true});
}
let drag=null;
main.addEventListener("pointerdown",event=>{
  const token=event.target.closest("[data-token]");
  if(brush||!token||!event.isPrimary||event.button!==0) return;
  drag={id:token.dataset.token,x:event.clientX,y:event.clientY};
});
window.addEventListener("pointercancel",()=>{drag=null;});
window.addEventListener("pointerup",event=>{
  const board=$("#board");
  if(!drag||!board||!event.isPrimary) return;
  const from=drag; drag=null;
  if(Math.hypot(event.clientX-from.x,event.clientY-from.y)<5) return;
  const rect=board.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>=rect.right||event.clientY<rect.top||event.clientY>=rect.bottom) return;
  moveMapToken(from.id,Math.floor((event.clientX-rect.left)*map.cols/rect.width),Math.floor((event.clientY-rect.top)*map.rows/rect.height)).catch(report);
});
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
  const element=event.target.closest("[data-token]");
  if(element) {
    if(selectedToken!==element.dataset.token) { selectedToken=element.dataset.token;drawMap(); }
    return;
  }
  if(!selectedToken&&!brush) return;
  const rect=board.getBoundingClientRect();
  const x=clamp(Math.floor((event.clientX-rect.left)*map.cols/rect.width),0,map.cols-1);
  const y=clamp(Math.floor((event.clientY-rect.top)*map.rows/rect.height),0,map.rows-1);
  if(brush) {
    const cell=x+y*map.cols;
    const updated={...map,tiles:{...map.tiles}};
    if(brush==="erase")delete updated.tiles[cell];else updated.tiles[cell]=brush;
    updateMap(updated).catch(report);
    return;
  }
  moveMapToken(selectedToken,x,y).catch(report);
});
