Object.assign(words,{
  wallpaperColorField:"Выбрать цвет для|Pick a color for",
  wallpaperPipette:"Пипетка с картинки|Pick from image", wallpaperScreenPipette:"Пипетка с экрана|Pick from screen",
  wallpaperAutoPalette:"Подобрать цвета|Match colors to image", wallpaperPickHelp:"Нажмите на нужное место картинки.|Click the spot you want to sample.",
  wallpaperSampleError:"Не удалось взять цвет. Выберите непрозрачный участок картинки.|Could not pick that color. Choose an opaque area of the image.",
  wallpaperScreenError:"Системная пипетка недоступна. Можно взять цвет с картинки.|Screen color picking is unavailable. You can pick from the image."
});

const colorHex=channels=>"#"+channels.map(value=>Math.round(value).toString(16).padStart(2,"0")).join("");

async function wallpaperCanvas(editor) {
  if(editor.canvas)return editor.canvas;
  const blob=editor.blob, image=new Image();
  image.src=editor.url;
  await image.decode();
  if(paletteEditor!==editor||editor.blob!==blob)return null;
  const scale=Math.min(1,600/Math.max(image.naturalWidth,image.naturalHeight));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  canvas.getContext("2d",{willReadFrequently:true}).drawImage(image,0,0,canvas.width,canvas.height);
  editor.canvas=canvas;
  return canvas;
}

function showWallpaperSampler(editor,canvas) {
  const sampler=editor.form.querySelector(".wallpaper-sampler");
  sampler.querySelector(".wallpaper-sample-image").replaceChildren(canvas);
  sampler.hidden=false;
  canvas.setAttribute("aria-label",t("wallpaperPickHelp"));
  canvas.onclick=event=>{
    const bounds=canvas.getBoundingClientRect();
    const x=clamp(Math.floor((event.clientX-bounds.left)*canvas.width/bounds.width),0,canvas.width-1);
    const y=clamp(Math.floor((event.clientY-bounds.top)*canvas.height/bounds.height),0,canvas.height-1);
    const [red,green,blue,alpha]=canvas.getContext("2d").getImageData(x,y,1,1).data;
    if(alpha<127){formError("wallpaperSampleError");return;}
    setWallpaperColor(editor,colorHex([red,green,blue]));
    sampler.hidden=true;
    editor.form.querySelector('[data-action="wallpaperPipette"]').focus();
  };
  canvas.scrollIntoView({block:"nearest"});
}

function setWallpaperColor(editor,color) {
  const field=editor.form.elements.wallpaperColorField.value;
  editor.form.elements[field].value=color;
  editor.form.querySelector("#form-error").hidden=true;
  renderPalettePreview(editor.form);
}

async function pickWallpaperColor(screen=false) {
  const editor=paletteEditor;
  if(screen) {
    try {
      const {sRGBHex}=await new window.EyeDropper().open();
      if(paletteEditor===editor)setWallpaperColor(editor,sRGBHex);
    } catch(error) {
      if(paletteEditor===editor&&error.name!=="AbortError")formError("wallpaperScreenError");
    }
    return;
  }
  try {
    const canvas=await wallpaperCanvas(editor);
    if(canvas)showWallpaperSampler(editor,canvas);
  } catch {if(paletteEditor===editor)formError("wallpaperSampleError");}
}

function samplePalette(canvas,light) {
  const {width,height}=canvas;
  const pixels=canvas.getContext("2d").getImageData(0,0,width,height).data;
  const buckets=new Map();
  for(let i=0;i<pixels.length;i+=16) {
    if(pixels[i+3]<127)continue;
    const red=pixels[i],green=pixels[i+1],blue=pixels[i+2];
    const key=(red>>4)*256+(green>>4)*16+(blue>>4);
    const bucket=buckets.get(key)??{count:0,sum:[0,0,0]};
    bucket.count++;
    bucket.sum[0]+=red;bucket.sum[1]+=green;bucket.sum[2]+=blue;
    buckets.set(key,bucket);
  }
  const colors=[...buckets.values()].sort((a,b)=>b.count-a.count);
  if(!colors.length)return null;
  const dominant=colors[0];
  let accent=dominant,bestScore=-1;
  for(const sample of colors) {
    const channels=sample.sum.map(value=>value/sample.count);
    const saturation=Math.max(...channels)-Math.min(...channels);
    const score=saturation*Math.sqrt(sample.count/dominant.count);
    if(score>bestScore){accent=sample;bestScore=score;}
  }
  const base=colorHex(dominant.sum.map(value=>value/dominant.count));
  const accentColor=colorHex(accent.sum.map(value=>value/accent.count));
  return {background:mixColors(base,light?"#f0f3f6":"#111719",0.72),
    panel:mixColors(base,light?"#ffffff":"#27313a",0.65),accent:mixColors(accentColor,light?"#111719":"#ffffff",0.18)};
}

async function matchWallpaperPalette() {
  const editor=paletteEditor;
  try {
    const canvas=await wallpaperCanvas(editor);
    if(!canvas)return;
    const colors=samplePalette(canvas,luminance(editor.form.elements.background.value)>0.179);
    if(!colors){formError("wallpaperSampleError");return;}
    for(const [key,value] of Object.entries(colors))editor.form.elements[key].value=value;
    editor.form.querySelector("#form-error").hidden=true;
    renderPalettePreview(editor.form);
  } catch {if(paletteEditor===editor)formError("wallpaperSampleError");}
}
