Object.assign(words,{
  gmForest:"Лес|Forest", gmCanyon:"Каньон|Canyon", gmMarsh:"Болото|Marsh", gmOutpost:"Аванпост|Outpost",
  gmOrbitalBase:"Орбитальная база|Orbital base", gmDerelict:"Корабль-призрак|Derelict ship", gmAsteroidMine:"Астероидная шахта|Asteroid mine",
  gmLaboratory:"Исследовательская лаборатория|Research laboratory", gmUnderwaterBunker:"Подводный бункер|Underwater bunker",
  gmSpaceport:"Космопорт|Spaceport", gmUrban:"Городской квартал|City block", gmTunnels:"Тоннели и пещеры|Tunnels and caves",
  gmBar:"Бар|Bar", gmPlayerShip:"Корабль экипажа|Crew ship", gmOffice:"Офисный этаж|Office floor",
  gmCargo:"Склад и погрузочная зона|Cargo warehouse", gmClinic:"Медпункт|Clinic",
  gmFloodedCity:"Затопленный город|Flooded city", gmIceStation:"Ледовая станция|Ice station", gmVolcano:"Вулканическая кальдера|Volcanic caldera"
});

const landscapeTypes={forest:"gmForest",canyon:"gmCanyon",marsh:"gmMarsh",outpost:"gmOutpost",
  orbital:"gmOrbitalBase",derelict:"gmDerelict",mine:"gmAsteroidMine",lab:"gmLaboratory",
  spaceport:"gmSpaceport",urban:"gmUrban",tunnels:"gmTunnels",bar:"gmBar",
  ship:"gmPlayerShip",office:"gmOffice",cargo:"gmCargo",clinic:"gmClinic",
  bunker:"gmUnderwaterBunker",flooded:"gmFloodedCity",ice:"gmIceStation",volcano:"gmVolcano"};

function outpostTile({x,y,cols,rows,midX,midY},outside) {
  if(x===midX||y===midY)return "path";
  if(x<1||y<1||x>=cols-1||y>=rows-1)return outside;
  if(x===midX-1||x===midX+1)return y===Math.floor((y<midY?midY:midY+rows)/2)?"door":"wall";
  if(y===1||y===rows-2||y===midY-1||y===midY+1||x===1||x===cols-2)return "wall";
  return "floor";
}

function orbitalTile({x,y,cols,rows,midX,midY,dx,dy}) {
  if(x===0||y===0||x===cols-1||y===rows-1)return "void";
  if(dx===0||dy===0)return "metal";
  const spoke=dx<=1||dy<=1;
  if(spoke)return "wall";
  const dock=(dx>=Math.max(2,midX-3)&&dy<=3)||(dy>=Math.max(2,midY-3)&&dx<=3);
  if(!dock)return "void";
  if(dx===2||dy===2)return (x+y)%3===0?"door":"metal";
  return x===1||y===1||x===cols-2||y===rows-2?"wall":"floor";
}

function derelictTile({x,y,cols,midY,dy,rows,patch}) {
  const half=Math.min(midY-1,2+Math.floor(Math.sin(Math.PI*x/(cols-1))*rows/3));
  if(x===0||x===cols-1||dy>half)return "void";
  if(dy===half)return patch>2.6?"void":"wall";
  if(dy===0)return "metal";
  if(x%5===0)return dy===1?"door":"wall";
  return patch>1.8?"metal":"floor";
}

function laboratoryTile({x,y,cols,rows,dy}) {
  if(x===0||y===0||x===cols-1||y===rows-1)return "wall";
  if(dy===0)return "metal";
  if(dy===1)return x%5===2?"door":"wall";
  if(x%5===0)return "wall";
  return x%5===3&&y%3===0?"metal":"floor";
}

function bunkerTile({x,y,dx,dy,midY,midX}) {
  const halfWidth=midX-2, halfHeight=midY-2;
  if(dx>halfWidth||dy>halfHeight)return x===midX&&y>midY?"metal":"water";
  if(dy===halfHeight||dx===halfWidth)return x===midX&&y>midY?"door":"wall";
  if(dx===0||dy===0)return "metal";
  if(dx===1)return dy===1?"door":"wall";
  return (x+2*y)%7===0?"metal":"floor";
}

function locationEdge(x,y,cols,rows) {
  return x===0||y===0||x===cols-1||y===rows-1;
}

function servicedFloor({x,y,cols,rows,midY,dy},roomWidth,feature) {
  if(locationEdge(x,y,cols,rows))return x===0&&dy===0?"door":"wall";
  if(dy===0)return "metal";
  if(dy===1)return x%roomWidth===2?"door":"wall";
  if(x%roomWidth===0)return "wall";
  return feature(x,y,midY)?"metal":"floor";
}

const terrainStyles={
  forest:({distance,patch})=>distance===0?"path":patch>1.1?"forest":patch<-1.15?"rock":"grass",
  canyon:({distance,patch})=>distance===0?"path":distance>=2+Math.floor(patch+2)?"rock":"sand",
  marsh:({distance,x,y,midX,phase,cols,patch})=>{
    const river=midX+Math.round(Math.sin(y/3+phase)*Math.min(4,cols/6));
    return distance===0?"path":Math.abs(x-river)<2?"water":patch>1.3?"forest":"grass";
  },
  outpost:cell=>outpostTile(cell,"sand"), orbital:orbitalTile, derelict:derelictTile,
  mine:({distance,dx,y,patch})=>distance===0||dx===1?"metal":patch>0.8?"rock":y%4===0?"path":"sand",
  lab:laboratoryTile, bunker:bunkerTile,
  spaceport:({x,y,cols,rows,midX,midY})=>{
    if(x===midX||y===midY)return "path";
    if(x>midX)return x===cols-2||y%Math.max(4,Math.floor(rows/3))===1?"path":"metal";
    if(locationEdge(x,y,cols,rows))return "sand";
    if(x===1||x===midX-1||y===1||y===rows-2||y===midY-1||y===midY+1)
      return x===midX-1&&y%4===2?"door":"wall";
    return "floor";
  },
  urban:({x,y})=>{
    const col=x%8,row=y%7;
    if(col<2||row<2)return "path";
    if((col===7&&row>4)||(row===6&&col>5))return "grass";
    if(col===2||row===2||col===7||row===6)return col===2&&row===4?"door":"wall";
    return "floor";
  },
  tunnels:({x,y,cols,rows,phase,midY,patch})=>{
    if(locationEdge(x,y,cols,rows))return x===0&&y===midY?"path":"rock";
    const channel=midY+Math.round(Math.sin(x/4+phase)*Math.min(3,rows/7));
    const distance=Math.min(Math.abs(y-channel),Math.abs(y-midY));
    if(distance<=1)return distance===0?"path":"floor";
    return distance<rows/3&&Math.abs(Math.sin(x/3+phase))>.44&&patch>-.8?"floor":"rock";
  },
  bar:({x,y,cols,rows,midX,midY})=>{
    if(locationEdge(x,y,cols,rows))return y===rows-1&&x===midX?"door":"wall";
    if(y===2&&x>1&&x<cols-2)return x===midX?"door":"metal";
    if(x>midX+1&&y>3&&y<midY+2&&y%3===0&&x%3===0)return "metal";
    return "floor";
  },
  ship:({x,y,cols,rows,dy})=>{
    if(locationEdge(x,y,cols,rows))return "void";
    const width=Math.min(Math.floor((rows-3)/2),Math.min(x,cols-1-x)+1);
    if(dy>width)return "void";
    if(dy===width)return x===Math.floor(cols/2)&&y>rows/2?"door":"wall";
    if(dy===0)return x===1||x===cols-2?"wall":"metal";
    if(x%5===0)return dy===1?"door":"wall";
    return x<3||x>cols-4?"metal":"floor";
  },
  office:cell=>servicedFloor(cell,5,(x,y)=>x%5===3&&y%3===0),
  clinic:cell=>servicedFloor(cell,4,(x,y,midY)=>x%4===1&&Math.abs(y-midY)===2),
  cargo:({x,y,cols,rows,midY})=>{
    if(locationEdge(x,y,cols,rows))return x===0&&y===midY?"door":"wall";
    if(y===midY||x===1||x===cols-2)return "path";
    return x%4===2&&y%3!==0?"metal":"floor";
  },
  flooded:({x,y,dx,dy})=>{
    if(dx===0||dy===0)return "metal";
    if(x%6===0||y%5===0)return "water";
    if(x%6===1||y%5===1)return "wall";
    return "floor";
  },
  ice:cell=>{
    const tile=outpostTile(cell,"ice");
    return tile==="ice"&&cell.patch>1.8?"rock":tile;
  },
  volcano:({distance,patch})=>distance===0?"path":patch>0.4?"lava":patch<-0.65?"rock":"sand"
};

function generateLandscapeTiles(kind,cols,rows) {
  const tiles={};
  const phase=Math.random()*2*Math.PI;
  const midX=Math.floor(cols/2),midY=Math.floor(rows/2);
  const style=own(terrainStyles,kind)?terrainStyles[kind]:terrainStyles.forest;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++) {
    const trail=midY+Math.round(Math.sin(x/4+phase)*Math.min(3,rows/6));
    const patch=Math.sin(x/2+phase)+Math.cos(y/2-phase)+Math.random();
    tiles[x+y*cols]=style({x,y,cols,rows,midX,midY,dx:Math.abs(x-midX),dy:Math.abs(y-midY),distance:Math.abs(y-trail),patch,phase});
  }
  return tiles;
}
