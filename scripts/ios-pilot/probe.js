/* Observador del motor real. No abre, cierra ni reproduce nada: solo registra. */
(async()=>{
 let dropped=0;
 // Sense «keepalive», que té un límit de 64 KB pendents i en proves llargues deixava de registrar als 4 minuts, sense cap error.
 // La resposta es llegeix sencera i un enviament fallit es repeteix; l'hora bona és la de «client».
 const report=async data=>{
  const body=JSON.stringify({...data,client:Date.now(),dropped});
  for(let i=0;i<4;i++){
   try{const r=await fetch('/event',{method:'POST',body});await r.text();if(r.ok)return}catch{}
   await new Promise(r=>setTimeout(r,1500));
  }
  dropped++;
 };
 addEventListener('error',e=>report({kind:'error',message:e.message}));
 addEventListener('unhandledrejection',e=>report({kind:'error',message:String(e.reason)}));
 try{
  if(location.pathname==='/'){
   const install=document.getElementById('installEye'),go=document.getElementById('openSafariEye');
   const dest=new URL(go.href);
   if(!install.offsetWidth||!go.offsetWidth||dest.origin!=='https://aplicacions.tmb.cat'||dest.search||
      !dest.hash.startsWith('#tmbagent?mode=manual')||new URL(install.href).origin!==location.origin)throw Error('Pilot links');
   await report({kind:'pilot'});
   setTimeout(()=>location.replace('/engine'+dest.hash),1500);
   return;
  }
  const root=[...document.querySelectorAll('div')].find(x=>x.shadowRoot?.getElementById('go')).shadowRoot;
  const session=crypto.randomUUID(),video=root.getElementById('video');
  const describe=()=>({ready:video.readyState,width:video.videoWidth,paused:video.paused,time:video.currentTime,
   mode:video.webkitPresentationMode,enabled:document.pictureInPictureEnabled,
   webkit:video.webkitSupportsPresentationMode?.('picture-in-picture'),hidden:document.hidden,focus:document.hasFocus()});
  for(const name of ['playing','pause','loadedmetadata','error','enterpictureinpicture','leavepictureinpicture','webkitpresentationmodechanged'])
   video.addEventListener(name,()=>report({kind:'video',session,stage:'ull-'+name,...describe()}));
  document.addEventListener('pointerdown',e=>report({kind:'pointer',session,id:e.composedPath()[0].id}),true);
  root.getElementById('go').addEventListener('click',e=>report({kind:'tap',session,trusted:e.isTrusted,...describe()}),true);
  // El color de la franja es mira al canvas, no a les variables: és el que veu l'usuari.
  const ctx=root.getElementById('canvas').getContext('2d');let n=0;
  const sample=()=>{
   const s=window.__tmbUll.state(),old=s.received?Date.now()-s.received:0;let red=null;
   if(old>24000||n++%5===0){const p=ctx.getImageData(40,240,1,1).data;red=p[0]>170&&p[1]<60&&p[2]<90}
   return report({kind:'sample',session,on:s.on,reads:s.log?.reads||0,fails:s.log?.fails||0,longest:s.log?.longest,
    version:s.version,engineKind:s.engine?.kind,train:s.engine?.train,stop:s.engine?.stop,label:s.engine?.label,polling:s.polling,received:s.received,red,alerting:s.alerting,alerts:s.alerts.map(a=>a.tag),stalls:s.stalls,
    pip:s.pip,pipState:s.pipState,pipLast:s.pipLast,...describe(),pipError:root.getElementById('pipError').textContent.slice(0,160)});
  };
  await sample();setInterval(sample,2000);
  for(const name of ['focus','blur','pagehide','pageshow'])addEventListener(name,()=>report({kind:'page',session,stage:name,...describe()}));
  document.addEventListener('visibilitychange',()=>report({kind:'page',session,stage:'visibilitychange',...describe()}));
  const end=()=>{const log=window.__tmbUll.state().log;return log&&report({kind:'engine-log',session,text:log.text().slice(0,9000)})};
  setInterval(end,30000);
 }catch(e){await report({kind:'error',message:String(e)})}
})();
