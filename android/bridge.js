let nativePort;
let nextRequest=0;
const nativeRequests=new Map();
const nativePortReady=new Promise(resolve=>{
  function openChannel(event) {
    if(event.data!=="flight-ledger-native"||event.ports.length!==1)return;
    window.removeEventListener("message",openChannel);
    nativePort=event.ports[0];
    nativePort.onmessage=({data})=>{
      const response=JSON.parse(data);
      const request=nativeRequests.get(response.id);
      if(!request)return;
      if(response.progress){request.onProgress?.onmessage?.(response.progress);return;}
      nativeRequests.delete(response.id);
      clearTimeout(request.abort);
      if(response.error)request.reject(new Error(response.error));else request.resolve(response.result);
    };
    resolve();
  }
  window.addEventListener("message",openChannel);
});
async function nativeInvoke(command,args) {
  let timer;
  try {
    await Promise.race([nativePortReady,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error("Native connection unavailable")),5000);
    })]);
  } finally {clearTimeout(timer);}
  return new Promise((resolve,reject)=>{
    const id=++nextRequest;
    const abort=setTimeout(()=>{
      nativeRequests.delete(id);
      reject(new Error("Native request timed out"));
    },300000);
    const {onProgress,...parameters}=args;
    nativeRequests.set(id,{resolve,reject,abort,onProgress});
    try {nativePort.postMessage(JSON.stringify({id,command,args:parameters}));}
    catch(error){nativeRequests.delete(id);clearTimeout(abort);reject(error);}
  });
}
window.flightLedgerBack=()=>{
  if(modal.open){modal.close();return true;}
  if(document.documentElement.classList.contains("mobile-nav-open")){setMobileMenu(false);return true;}
  if(mainView==="profile"){tab="sheet";mainView="crew";render({top:true});return true;}
  if(mainView!=="crew"){mainView="crew";render({top:true});return true;}
  return false;
};
