Object.assign(words,{
  gmForest:"Лес|Forest", gmCanyon:"Каньон|Canyon", gmMarsh:"Болото|Marsh", gmOutpost:"Аванпост|Outpost",
  gmOrbitalBase:"Орбитальная база|Orbital base", gmDerelict:"Корабль-призрак|Derelict ship", gmAsteroidMine:"Астероидная шахта|Asteroid mine",
  gmLaboratory:"Исследовательская лаборатория|Research laboratory", gmUnderwaterBunker:"Подводный бункер|Underwater bunker",
  gmFloodedCity:"Затопленный город|Flooded city", gmIceStation:"Ледовая станция|Ice station", gmVolcano:"Вулканическая кальдера|Volcanic caldera"
});

const landscapeTypes={forest:"gmForest",canyon:"gmCanyon",marsh:"gmMarsh",outpost:"gmOutpost",
  orbital:"gmOrbitalBase",derelict:"gmDerelict",mine:"gmAsteroidMine",lab:"gmLaboratory",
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
