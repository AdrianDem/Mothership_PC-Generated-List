const portraitAtlasSources=/*__PORTRAIT_ATLAS__*/[];
const portraitSize=192;
const portraitTiles=new Map();
let portraitAtlases;

function preloadPortraits() {
  portraitAtlases??=Promise.all(portraitAtlasSources.map(source=>{
    const image=new Image();
    image.src=source;
    return image.decode().then(()=>image);
  }));
  return portraitAtlases;
}

// Each tuple locates the left and right irises and their average height on a tile.
const crewPortraitEyes=[
  [81,118,94],[80,118,93],[78,114,94],[79,117,86],
  [79,116,91],[77,116,95],[79,117,92],[82,120,88],
  [80,119,91],[78,116,97],[79,117,92],[81,120,90],
  [80,119,85],[79,118,93],[78,116,89],[84,122,87]
];
const shavedPortraitEyes=[
  [79,119,87],[78,118,87],[79,117,84],[79,117,83],
  [79,118,82],[78,119,81],[79,117,78],[80,118,78]
];
const malePortraitEyes=[
  [78,114,77],[79,114,78],[80,116,76],[79,114,76],[78,114,80],[78,116,78],
  [76,114,77],[78,114,78],[80,116,77],[80,114,76],[78,116,79],[78,116,78],
  [77,116,75],[78,118,75],[80,117,76],[80,115,76],[78,116,79],[78,118,77]
];
const femalePortraitEyes=[
  [80,118,87],[82,123,77],[78,115,83],[82,120,82],[81,120,84],[78,118,80],
  [81,119,86],[80,120,78],[78,115,82],[82,120,82],[81,120,84],[78,119,78],
  [80,121,83],[80,122,80],[78,117,82],[80,120,81],[82,122,84],[80,123,79]
];
const additionalFaceEyes=[
  [75,118,75],[74,120,77],[76,116,77],[76,118,77],[75,118,74],[76,120,73],[75,119,74],[76,118,72],
  [75,118,69],[75,121,66],[74,119,70],[77,118,73],[75,122,68],[77,117,69],[76,119,71],[76,118,68]
];
const portraitEyesByAtlas=[crewPortraitEyes,shavedPortraitEyes,malePortraitEyes,femalePortraitEyes,additionalFaceEyes];

function portraitTile(images,face,hair,{age,gender}) {
  const shaved=hair>=4;
  const tailored=Number.isInteger(age)||Boolean(gender);
  const male=gender==="male"||(gender!=="female"&&face%2===0);
  const atlas=tailored?(male?2:3):Number(shaved);
  const ageBand=age==null?1:age<30?0:age<50?1:2;
  const tile=tailored?ageBand*6+hair:shaved?(hair-4)*4+face:face*4+hair;
  const columns=tailored?6:4;
  return readPortraitTile(images,atlas,tile,columns);
}

function readPortraitTile(images,atlas,tile,columns) {
  const cacheKey=atlas*20+tile;
  const tailored=atlas>=2;
  if(portraitTiles.has(cacheKey))return portraitTiles.get(cacheKey);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=portraitSize;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  const eyes=portraitEyesByAtlas[atlas][tile];
  if(atlas===4){
    const edge=images[atlas].naturalWidth/4;
    ctx.drawImage(images[atlas],(tile%4)*edge+.5,Math.floor(tile/4)*edge+.5,edge-1,edge-1,0,0,192,192);
  }else ctx.drawImage(images[atlas],(tile%columns)*192,Math.floor(tile/columns)*192+3,192,188,0,0,192,192);
  const [left,right,height]=eyes;
  const pixels=ctx.getImageData(0,0,192,192);
  if(atlas===4)removeAtlasBackground(pixels);
  const result={pixels,left,right,height:atlas===4?height:height-1,tailored};
  portraitTiles.set(cacheKey,result);
  return result;
}

function removeAtlasBackground(pixels) {
  const source=pixels.data;
  // The added atlas shares a slate backdrop. Flood-fill from the top and edges
  // so similar shadows inside the character do not make holes in the face.
  const queue=new Set();
  for(let i=0;i<192;i++){
    queue.add(i);
    queue.add(i*192);
    queue.add(i*192+191);
  }
  for(const cell of queue){
    const i=cell*4,r=source[i],g=source[i+1],b=source[i+2];
    if(r>35||g>43||b>54||b<g||g<r)continue;
    source[i+3]=0;
    const x=cell%192,y=Math.floor(cell/192);
    if(x>0)queue.add(cell-1);
    if(x<191)queue.add(cell+1);
    if(y>0)queue.add(cell-192);
    if(y<191)queue.add(cell+192);
  }
}

// Use a hairless photo for the face. The style supplies only hair pixels,
// so iris, nose, cheeks and jaw stay attached to the face variant.
const modularPortraitTiles=new Map();
function modularPortraitTile(images,a,character) {
  const faceVariant=a.faceVariant??0,hairVariant=a.hairVariant??0;
  const atlas=character.gender==="female"||(character.gender!=="male"&&faceVariant%2===1)?3:2;
  const sourceIndex=faceVariant%3;
  const key=[atlas,a.faceCatalog??1,a.faceCatalog===2?faceVariant:sourceIndex,a.hair,hairVariant].join(":");
  if(modularPortraitTiles.has(key))return modularPortraitTiles.get(key);
  const face=a.faceCatalog===2?(faceVariant<8?readPortraitTile(images,4,(atlas===3?0:8)+faceVariant,4):
    readPortraitTile(images,atlas,faceVariant===8?5:11,6)):
    sourceIndex===1?readPortraitTile(images,1,atlas===2?6:4,4):readPortraitTile(images,atlas,sourceIndex===0?5:11,6);
  if(a.hair===5)return {...face,tailored:true};
  const hairAtlas=hairVariant<6?atlas:0;
  const hairColumns=hairAtlas===0?4:6;
  const hairIndex=hairAtlas===0?(hairVariant-6)*4+Math.min(a.hair,3):((hairVariant%3)*6+a.hair);
  const hair=a.hair===4&&hairAtlas===0?readPortraitTile(images,1,hairVariant-6,4):
    readPortraitTile(images,hairAtlas,hairIndex,hairColumns);
  const center=(face.left+face.right)/2,hairCenter=(hair.left+hair.right)/2;
  const flip=hairVariant%2?-1:1, spread=1+((hairVariant%5)-2)*.07;
  const pixels=new ImageData(new Uint8ClampedArray(face.pixels.data),192,192);
  const matte=hair.pixels.data;
  for(let y=0;y<Math.min(153,face.height+52);y++){
    for(let x=14;x<179;x++){
      const dx=x-center,ey=y-face.height;
      const fringe=portraitClamp((-4-ey)/15);
      const side=a.hair===2||a.hair===3?portraitClamp((Math.abs(dx)-31)/10)*portraitClamp((40-ey)/22):0;
      const shape=portraitClamp((76-Math.abs(dx))/15)*Math.max(fringe,side);
      if(shape<=0)continue;
      const hx=Math.round(hairCenter+dx*flip/spread);
      const hy=Math.round(hair.height+ey+((hairVariant%5)-2)*1.5);
      if(hx<0||hx>=192||hy<0||hy>=192)continue;
      const j=(hy*192+hx)*4,i=(y*192+x)*4;
      const [r,g,b]=[matte[j],matte[j+1],matte[j+2]];
      const light=(r+2*g+b)/4;
      const color=portraitClamp((146-light)/42)*portraitClamp((38-r+b)/17);
      const alpha=shape*color*matte[j+3]/255;
      if(alpha<.03)continue;
      for(let channel=0;channel<3;channel++)pixels.data[i+channel]=pixels.data[i+channel]*(1-alpha)+matte[j+channel]*alpha;
      pixels.data[i+3]=Math.max(pixels.data[i+3],alpha*255);
    }
  }
  const tile={...face,pixels,tailored:true};
  if(modularPortraitTiles.size>=24)modularPortraitTiles.delete(modularPortraitTiles.keys().next().value);
  modularPortraitTiles.set(key,tile);
  return tile;
}

const portraitRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const portraitClamp=value=>Math.max(0,Math.min(1,value));
function portraitMask(x,y,rx,ry) {
  return portraitClamp(1-(x/rx)**2-(y/ry)**2);
}

function paintPortraitScene(ctx,backdrop) {
  const base=portraitFields.backdrop.colors[backdrop];
  const light=ctx.createRadialGradient(64,54,1,86,71,143);
  light.addColorStop(0,base);
  light.addColorStop(1,"#121419");
  ctx.fillStyle=light;
  ctx.fillRect(0,0,192,192);
  ctx.save();
  ctx.filter="blur(3px)";
  ctx.strokeStyle="#c2d4d328";
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(-2,158);
  ctx.lineTo(32,111);ctx.lineTo(32,43);ctx.lineTo(61,14);ctx.lineTo(141,14);
  ctx.lineTo(171,43);ctx.lineTo(171,111);ctx.lineTo(197,142);
  ctx.stroke();
  const beacon=["#9baea9","#c9785f","#94bab8","#7684a8","#cbb57a"][backdrop];
  ctx.fillStyle=beacon;
  ctx.globalAlpha=.46;
  ctx.fillRect(10,38,5,21);ctx.fillRect(177,43,4,12);
  ctx.restore();
}

function portraitSkinReference(pixels,center,eyeY) {
  let total=0,count=0;
  for(let y=eyeY-20;y<eyeY-10;y++){
    for(let x=center-6;x<=center+6;x++){
      const i=(y*192+x)*4;
      if(pixels[i]-pixels[i+2]<10)continue;
      total+=pixels[i]*.3+pixels[i+1]*.6+pixels[i+2]*.1;
      count++;
    }
  }
  return count?total/count:128;
}

function paintPortraitSubject(ctx,a,tile,age) {
  const source=tile.pixels.data;
  const rendered=ctx.createImageData(192,192);
  const target=rendered.data;
  const {left,right,height:eyeY}=tile;
  const center=Math.round((left+right)/2);
  const skin=portraitFields.skin.colors[a.skin];
  const hair=portraitFields.hairColor.colors[a.hairColor];
  const skinTint=skin?portraitRgb(skin):null;
  const hairTint=hair?portraitRgb(hair):null;
  const eyeTint=portraitRgb(portraitFields.eyeColor.colors[a.eyeColor]);
  const suitTint=portraitRgb(portraitFields.outfit.colors[a.outfit]);
  const skinReference=portraitSkinReference(source,center,eyeY);
  const mouthY=eyeY+40;
  const noseY=eyeY+25;
  const eyeStretch=[1,1.33,.81,1.14][a.eyes];
  const noseStretch=[1,.79,1.12][a.nose];
  const aging=portraitClamp(((age??30)-25)/75);
  const maturity=portraitClamp(((age??30)-10)/90);
  const young=portraitClamp((40-(age??30))/30);
  const shades=[-.55,-.25,0,.24,.49,-.48,-.22,.04,.27,.54];
  const variation=shades[a.faceVariant]??0;
  const mouthLift=[0,2.4,-5.5][a.mouth];

  for(let y=0;y<192;y++){
    for(let x=0;x<192;x++){
      const i=(y*192+x)*4, dx=x-center;
      if(!source[i+3])continue;
      const eyeX=x<center?left:right;
      const ex=x-eyeX, ey=y-eyeY;
      const eye=portraitMask(ex,ey,17,13);
      const nose=portraitMask(dx,y-noseY,21,18);
      const mouth=portraitMask(dx,y-mouthY,28,16);
      const sx=x+dx*(noseStretch-1+variation*.35)*nose+ex*variation*.27*eye;
      const sy=y+ey*(eyeStretch-1+variation*.24)*eye+variation*3*nose+((maturity-.22)*1.2)*mouth+mouthLift*(.35-2*(dx/26)**2)*mouth;
      const ix=Math.floor(sx), iy=Math.floor(sy);
      const px=sx-ix,py=sy-iy;
      const j=(iy*192+ix)*4;
      const sample=channel=>{
        const k=j+channel;
        const upper=source[k]+(source[k+4]-source[k])*px;
        const lower=source[k+768]+(source[k+772]-source[k+768])*px;
        return upper+(lower-upper)*py;
      };
      const moved=ix>=0&&ix<191&&iy>=0&&iy<191&&(px!==0||py!==0);
      const r=moved?sample(0):source[j];
      const g=moved?sample(1):source[j+1];
      const b=moved?sample(2):source[j+2];
      const l=.3*r+.6*g+.1*b;
      const neutral=portraitClamp((20-(r-b))/21);
      const aboveJaw=portraitClamp((mouthY+37-y)/20);
      const neck=portraitMask(dx,y-172,41,38)*portraitClamp((r-b)/22);
      const skinArea=portraitClamp((r-b-6)/20)*portraitClamp((y-28)/34)*Math.max(aboveJaw,neck);
      const hairArea=a.hair===5?0:portraitClamp((eyeY+12-y)/19)*portraitClamp((120-l)/55)
        *portraitClamp((80-Math.abs(dx))/25)*portraitClamp((31-r+b)/19);
      const suit=portraitClamp((y-mouthY-11)/30)*(1-neck)*Math.max(neutral*.9,portraitClamp((Math.abs(dx)-35)/30));
      const iris=portraitMask(ex,ey,4,3.8)*portraitClamp((134-l)/65)*.85;
      const beardY=y-mouthY;
      const upperLip=portraitMask(dx,beardY+8,22,6)*portraitClamp((2-beardY)/8);
      const chin=portraitMask(dx,beardY-14,37,22)*(1-portraitMask(dx,beardY,20,10));
      const stubble=((x*29+y*17+x*y*3)%23<10)?1:.38;
      const facialHair=(a.beard===2?upperLip*.85:a.beard===3?Math.max(chin,upperLip)*.78:
        a.beard===1?chin*.37:0)*stubble;

      for(let c=0;c<3;c++){
        let value=c===0?r:c===1?g:b;
        if(young&&skinArea>.19&&x>2&&x<189&&y>2&&y<189&&eye<.22){
          const k=(y*192+x)*4+c;
          const softened=(source[k-8]+source[k+8]+source[k-1536]+source[k+1536])/4;
          value+=(softened-value)*skinArea*young*.24;
        }
        if(skinTint)value+=(skinTint[c]*.82+ (l-skinReference)*.92-value)*skinArea*.76;
        if(hairTint)value+=(hairTint[c]*.68+(l-37)*.86-value)*hairArea*.69;
        value+=((170+(l-80)*.8)-value)*hairArea*aging*.66;
        value+=(suitTint[c]*.75+(l-49)*1.12-value)*suit*.78;
        value+=(eyeTint[c]*.64+(l-48)*.9-value)*iris;
        value+=((hairTint?.[c]??37)*.55+l*.29-value)*facialHair;
        target[i+c]=value;
      }
      target[i+3]=source[i+3];
    }
  }
  const layer=document.createElement("canvas");
  layer.width=layer.height=192;
  layer.getContext("2d").putImageData(rendered,0,0);
  ctx.drawImage(layer,0,0);
}

function paintPortraitDetail(ctx,a,{left,right,height:y,pixels}) {
  const center=(left+right)/2;
  const path=(d,stroke,width,fill)=>{
    const shape=new Path2D(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(shape);}
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(shape);
  };
  ctx.save();
  ctx.translate(center,y);
  ctx.lineCap=ctx.lineJoin="round";
  const badgeY=y+84;
  const badgeX=Math.round(center)+49;
  if(a.outfit!==2&&badgeY<187&&pixels.data[(badgeY*192+badgeX+12)*4+3]>235){
    ctx.rotate(-.07);
    ctx.fillStyle=a.outfit===3?"#8b8871":"#a59463";
    ctx.fillRect(49,87,12,4);
    ctx.fillStyle="#333638";
    ctx.fillRect(52,88,6,1);
    ctx.rotate(.07);
  }
  switch(a.detail){
    case 1:
      path("M28 -9Q25 2 22 17","#713e3db8",1.15);
      path("M29 -9Q26 2 23 16","#c19b8488",.7);
      break;
    case 2:
      for(let i=0;i<34;i++){
        const x=(i*313%61)-30, dy=11+(i*137%11);
        ctx.fillStyle=i%3?"#6346345e":"#573a3780";
        ctx.beginPath();ctx.arc(x,dy,.34+(i%4)*.12,0,Math.PI*2);ctx.fill();
      }
      break;
    case 3: {
      const glass=ctx.createLinearGradient(0,-11,0,12);
      glass.addColorStop(0,"#151f2adf");glass.addColorStop(.44,"#4558639c");glass.addColorStop(1,"#19252ac9");
      path("M-43 -6Q0 -16 43 -6L40 7Q18 15 0 7Q-18 15 -40 7Z","#24262b",2,glass);
      path("M-36 -5Q0 -13 32 -7","#a9b5b378",1);
      break;
    }
    case 4:
      path("M-35 5L-34 18L-21 27L-20 37 M34 4L33 17L22 26L21 36","#28343bc4",1.2);
      path("M-34 5L-33 17L-20 26L-19 35 M35 5L34 18L23 27L22 36","#c8cbc47d",.6);
      break;
    case 5: {
      const metal=ctx.createLinearGradient(12,-8,24,7);
      metal.addColorStop(0,"#837e74");metal.addColorStop(1,"#23272a");
      path("M11 -5L18 -8L26 -4L27 3L22 9L14 8L10 3Z","#393535",1.2,metal);
      path("M15 0A4 3.5 0 1 1 23 0A4 3.5 0 1 1 15 0","#1a2225",1.4,"#9c7658");
      break;
    }
  }
  ctx.restore();
}

function drawPortrait(canvas,a,images,character) {
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("Canvas unavailable");
  const tile=a.faceVariant===undefined?portraitTile(images,a.face,a.hair,character):modularPortraitTile(images,a,character);
  paintPortraitScene(ctx,a.backdrop);
  ctx.save();
  if(tile.tailored){
    ctx.translate(96,0);
    ctx.scale([1,1.04,1.11,.92][a.face]+((a.faceVariant??4)-4)*.009,1);
    ctx.translate(-96,0);
  }
  paintPortraitSubject(ctx,a,tile,character.age);
  paintPortraitDetail(ctx,a,tile);
  addPortraitAge(ctx,tile,character.age);
  paintPortraitOutfit(ctx,a,tile);
  paintPortraitImplants(ctx,tile,character);
  ctx.restore();
  const vignette=ctx.createRadialGradient(92,88,55,96,96,137);
  vignette.addColorStop(0,"#0e111600");
  vignette.addColorStop(1,"#0e111670");
  ctx.fillStyle=vignette;
  ctx.fillRect(0,0,192,192);
}

function addPortraitAge(ctx,tile,age) {
  const weight=portraitClamp(((age??30)-25)/75);
  if(!weight)return;
  const {left,right,height:y}=tile, center=(left+right)/2;
  ctx.save();
  ctx.translate(center,y);
  ctx.strokeStyle=`rgba(46,27,22,${weight*.38})`;
  ctx.lineWidth=.85;
  for(const path of ["M-19 -22 Q0 -26 18 -22","M-15 -18 Q0 -21 16 -18",
    "M-27 4 Q-19 8 -11 4 M11 4 Q19 8 27 4","M-16 20 Q-23 27 -21 36 M16 20 Q23 27 21 36"]){
    ctx.stroke(new Path2D(path));
  }
  ctx.restore();
}

function paintPortraitOutfit(ctx,a,tile) {
  // The actual portrait is a head-and-shoulders crop.
  const center=(tile.left+tile.right)/2, y=tile.height;
  const anchor=Math.min(161,y+74);
  ctx.save();
  ctx.translate(center,anchor);
  ctx.lineWidth=1.35;
  const sew=(d,fill,edge)=>{
    const shape=new Path2D(d);
    ctx.fillStyle=fill;ctx.fill(shape);
    ctx.strokeStyle=edge;ctx.stroke(shape);
  };
  if(a.outfit===3){
    sew("M-52 -1 L-32 -6 -22 31 -48 36Z","#313947","#747e89");
    sew("M52 -1 L32 -6 22 31 48 36Z","#313947","#747e89");
    sew("M-24 23 L24 23 38 45 -38 45Z","#404959","#91938b");
  }else if(a.outfit===1){
    sew("M-49 14 Q0 32 49 14 L53 26 Q0 48 -53 26Z","#81513c","#c18e67");
    sew("M-43 21 Q0 35 43 21 L45 25 Q0 41 -45 25Z","#463f40","#9f8b77");
  }else if(a.outfit===2){
    sew("M-50 1 L-30 4 -8 42 -35 29Z","#adb9be","#737f85");
    sew("M50 1 L30 4 8 42 35 29Z","#adb9be","#737f85");
  }else{
    ctx.strokeStyle="#b9ada37d";
    ctx.stroke(new Path2D("M0 25 L0 46 M-37 34 L-19 34 M19 34 L37 34"));
  }
  ctx.restore();
}

function paintPortraitImplants(ctx,tile,character) {
  const {left,right,height:y}=tile;
  ctx.save();
  for(const [side,x] of [["right",left],["left",right]]){
    if(hasVisibleImplant(character,"eye",side)){
      ctx.strokeStyle="#30373d";ctx.lineWidth=2.2;
      ctx.beginPath();ctx.ellipse(x,y,6,4.7,0,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle="#88e8db";ctx.lineWidth=1.05;ctx.stroke();
      ctx.fillStyle="#befff1";ctx.fillRect(x-1,y-1,2,2);
    }
    if(hasVisibleImplant(character,"arm",side)){
      const flip=side==="left"?-1:1;
      ctx.save();
      ctx.translate(side==="left"?161:31,176);
      ctx.scale(flip,1);
      const shell=new Path2D("M-17 9 L-11 -7 L2 -12 L13 -5 L16 18 L-13 18Z");
      const metal=ctx.createLinearGradient(-8,-9,12,16);
      metal.addColorStop(0,"#a8b7b9");metal.addColorStop(.4,"#526165");metal.addColorStop(1,"#303a3e");
      ctx.fillStyle=metal;ctx.fill(shell);
      ctx.strokeStyle="#22353d";ctx.lineWidth=1.4;ctx.stroke(shell);
      ctx.stroke(new Path2D("M-11 0 L6 -5 L11 8 M-13 9 L5 3"));
      ctx.fillStyle="#7ff2d7";ctx.fillRect(2,7,5,2);
      ctx.restore();
    }
  }
  ctx.restore();
}
