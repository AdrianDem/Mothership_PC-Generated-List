let wallpaper=null, wallpaperUrl="";
const defaultWallpaperOpacity=55;
let wallpaperDb;

function openWallpaperDb() {
  if(!wallpaperDb)wallpaperDb=new Promise((resolve,reject)=>{
    const request=indexedDB.open("flight-ledger-appearance",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("appearance");
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  }).catch(error=>{wallpaperDb=null;throw error;});
  return wallpaperDb;
}

function paintWallpaper(layer,url,opacity) {
  layer.hidden=!url;
  layer.style.backgroundImage=url?`url("${url}")`:"";
  layer.style.opacity=String(opacity/100);
}

function applyWallpaper(value) {
  if(wallpaperUrl)URL.revokeObjectURL(wallpaperUrl);
  wallpaper=value?.blob instanceof Blob?{blob:value.blob,opacity:n(value.opacity||defaultWallpaperOpacity,15,85)}:null;
  wallpaperUrl=wallpaper?URL.createObjectURL(wallpaper.blob):"";
  paintWallpaper($("#theme-wallpaper"),wallpaperUrl,wallpaper?.opacity??defaultWallpaperOpacity);
}

const wallpaperReady=openWallpaperDb().then(database=>new Promise((resolve,reject)=>{
  const request=database.transaction("appearance").objectStore("appearance").get("wallpaper");
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
})).then(applyWallpaper).catch(error=>console.error(error));

async function saveWallpaper(value) {
  const database=await openWallpaperDb();
  await new Promise((resolve,reject)=>{
    const transaction=database.transaction("appearance","readwrite");
    transaction.oncomplete=resolve;
    transaction.onabort=()=>reject(transaction.error);
    const store=transaction.objectStore("appearance");
    if(value)store.put(value,"wallpaper");
    else store.delete("wallpaper");
  });
  applyWallpaper(value);
}

async function optimizeWallpaper(file) {
  if(file.size>32*1024*1024)throw Error("Image exceeds 32 MiB");
  const source=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=source;
    await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)throw Error("Invalid image dimensions");
    const scale=Math.min(1,2560/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("Image encoding failed")),"image/webp",0.84));
  } finally {URL.revokeObjectURL(source);}
}
