Object.assign(words,{
  mapStroke:"Режим рисования|Drawing mode",mapBrushMode:"Кисть|Brush",
  mapLineMode:"Линия|Line",mapFillMode:"Заливка|Fill",mapBrushRadius:"Радиус кисти (клетки)|Brush radius (cells)",
  mapStrokeHelp:"Кисть и линия работают при зажатой кнопке. Заливка меняет соседние клетки одного типа.|Drag with the brush or line tool. Fill changes connected cells of the same type."
});

let mapPaintMode="brush",mapPaintRadius=0,mapStroke=null;

function mapCellAt(board,element,event,keepInBounds=false) {
  const box=element.getBoundingClientRect();
  const x=Math.floor((event.clientX-box.left)*board.cols/box.width);
  const y=Math.floor((event.clientY-box.top)*board.rows/box.height);
  if(!keepInBounds&&(x<0||y<0||x>=board.cols||y>=board.rows))return null;
  return {x:clamp(x,0,board.cols-1),y:clamp(y,0,board.rows-1)};
}

function traceMapLine(from,to,visit) {
  let {x,y}=from;
  const dx=Math.abs(to.x-x),dy=-Math.abs(to.y-y);
  const sx=Math.sign(to.x-x),sy=Math.sign(to.y-y);
  let error=dx+dy;
  while(true){
    visit(x,y);
    if(x===to.x&&y===to.y)return;
    const next=2*error;
    if(next>=dy){error+=dy;x+=sx;}
    if(next<=dx){error+=dx;y+=sy;}
  }
}

function collectMapBrush(board,from,to,radius,cells=new Set()) {
  traceMapLine(from,to,(x,y)=>{
    for(let row=Math.max(0,y-radius);row<=Math.min(board.rows-1,y+radius);row++){
      for(let col=Math.max(0,x-radius);col<=Math.min(board.cols-1,x+radius);col++){
        if((row-y)**2+(col-x)**2<=radius**2)cells.add(col+row*board.cols);
      }
    }
  });
  return cells;
}

function readMapMaterial(board,material,cell) {
  return fogBrush(material)?visibleMapCell(board,cell):board.tiles?.[cell];
}

function collectMapFill(board,start,material) {
  const first=start.x+start.y*board.cols, previous=readMapMaterial(board,material,first);
  const cells=new Set([first]);
  for(const cell of cells){
    const x=cell%board.cols,y=Math.floor(cell/board.cols);
    for(const [col,row] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
      if(col<0||row<0||col>=board.cols||row>=board.rows)continue;
      const next=col+row*board.cols;
      if(readMapMaterial(board,material,next)===previous)cells.add(next);
    }
  }
  return cells;
}

function paintMapCells(board,material,cells) {
  if(fogBrush(material)){
    const fog={...board.fog};
    for(const cell of cells){
      if(material==="fogReveal")fog[cell]=true;else delete fog[cell];
    }
    return {...board,fog};
  }
  const tiles={...board.tiles};
  for(const cell of cells){
    if(material==="erase")delete tiles[cell];else tiles[cell]=material;
  }
  return {...board,tiles};
}

function mapPaintControls() {
  const modes=[["brush","mapBrushMode"],["line","mapLineMode"],["fill","mapFillMode"]];
  return `<div class="actions map-paint-controls" aria-label="${t("mapStroke")}">${modes.map(([key,label])=>
    button(label,"mapPaintMode",key,"",`aria-pressed="${mapPaintMode===key}"`)).join("")}
    <label>${t("mapBrushRadius")}<select id="map-paint-radius" ${mapPaintMode==="fill"?"disabled":""}>
      ${Array.from({length:6},(_,value)=>option(String(value),String(value),String(mapPaintRadius))).join("")}
    </select></label></div><p class="muted">${t("mapStrokeHelp")}</p>`;
}

function extendMapStroke(stroke,event) {
  const point=mapCellAt(stroke.board,stroke.element,event,true);
  if(stroke.last&&point.x===stroke.last.x&&point.y===stroke.last.y)return;
  if(stroke.mode==="line"||!stroke.last){
    stroke.cells=stroke.mode==="fill"?collectMapFill(stroke.board,point,stroke.material):
      collectMapBrush(stroke.board,stroke.from,point,stroke.radius);
    for(const [cell,tile] of stroke.shown){
      if(stroke.cells.has(cell))continue;
      tile.remove();
      stroke.shown.delete(cell);
    }
  } else if(stroke.mode==="brush"){
    collectMapBrush(stroke.board,stroke.last,point,stroke.radius,stroke.cells);
  } else return;
  stroke.last=point;
  const fragment=document.createDocumentFragment();
  for(const cell of stroke.cells){
    if(stroke.shown.has(cell))continue;
    const tile=document.createElement("i");
    stroke.shown.set(cell,tile);
    tile.className="map-tile";
    tile.dataset.type=stroke.material;
    tile.style.setProperty("--x",cell%stroke.board.cols);
    tile.style.setProperty("--y",Math.floor(cell/stroke.board.cols));
    fragment.append(tile);
  }
  stroke.preview.append(fragment);
}

main.addEventListener("change",event=>{
  if(event.target.id==="map-paint-radius")mapPaintRadius=n(event.target.value,0,5);
});

main.addEventListener("pointerdown",event=>{
  const element=event.target.closest("#board");
  if(!element||!map||!brush||!event.isPrimary||event.button!==0||mapStroke)return;
  if(fogBrush(brush)&&(appMode!=="gm"||!map.fog))return;
  event.preventDefault();
  element.setPointerCapture(event.pointerId);
  mapStroke={board:map,element,id:event.pointerId,from:mapCellAt(map,element,event,true),last:null,
    material:brush,mode:mapPaintMode,radius:mapPaintRadius,preview:element.querySelector(".board-preview"),shown:new Map()};
  extendMapStroke(mapStroke,event);
});

main.addEventListener("pointermove",event=>{
  if(mapStroke?.id===event.pointerId)extendMapStroke(mapStroke,event);
});

function finishMapStroke(event,commit) {
  if(mapStroke?.id!==event.pointerId)return;
  const stroke=mapStroke;
  mapStroke=null;
  if(commit&&map===stroke.board&&stroke.element.isConnected){
    extendMapStroke(stroke,event);
    updateMap(paintMapCells(stroke.board,stroke.material,stroke.cells)).catch(report);
  }else stroke.preview.replaceChildren();
}

window.addEventListener("pointerup",event=>finishMapStroke(event,true));
window.addEventListener("pointercancel",event=>finishMapStroke(event,false));
main.addEventListener("lostpointercapture",event=>finishMapStroke(event,false));


let mapShowRoute=false;
const mapRoutes=new Map();
const routeKey=(board,id)=>board.id+":"+id;
function routeCells(previous,points) {
  const route=previous.slice();
  for(const point of points){
    const from=route.at(-1);
    if(!from){route.push(point);continue;}
    traceMapLine(from,point,(x,y)=>{
      if(x!==from.x||y!==from.y)route.push({x,y});
    });
  }
  return route.slice(-320);
}
function rememberMapRoute(board,token,points) {
  const key=routeKey(board,token.id),previous=mapRoutes.get(key)??[{x:token.x,y:token.y}];
  if(mapRoutes.size>=100&&!mapRoutes.has(key))mapRoutes.delete(mapRoutes.keys().next().value);
  mapRoutes.set(key,routeCells(previous,points));
}
function renderMapRoute(tokenId=selectedToken,preview=[]) {
  const canvas=$("#board .board-route");
  if(!map||!canvas)return;
  canvas.hidden=!mapShowRoute||!tokenId||Boolean(brush);
  if(canvas.hidden)return;
  const cellSize=16;
  const width=map.cols*cellSize,height=map.rows*cellSize;
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const ctx=canvas.getContext("2d");
  ctx.clearRect(0,0,width,height);
  const trail=routeCells(mapRoutes.get(routeKey(map,tokenId))??[],preview);
  const visible=point=>point.x<map.cols&&point.y<map.rows&&(appMode==="gm"||visibleMapCell(map,point.x+point.y*map.cols));
  ctx.beginPath();
  let joined=false;
  for(const point of trail){
    if(!visible(point)){joined=false;continue;}
    const x=(point.x+.5)*cellSize,y=(point.y+.5)*cellSize;
    if(joined)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    joined=true;
  }
  ctx.lineWidth=3.8;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle="#181f24";ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle="#d4fc86";ctx.setLineDash([4,3]);ctx.stroke();
}
