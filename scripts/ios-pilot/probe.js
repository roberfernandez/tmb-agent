/* Observador del motor real. No abre, cierra ni reproduce nada: solo registra. */
(async()=>{
 let dropped=0;
 const report=data=>fetch('/event',{method:'POST',body:JSON.stringify({...data,client:Date.now(),dropped}),keepalive:true}).catch(()=>{dropped++});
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
  const sample=()=>{
   const s=window.__tmbUll.state();
   return report({kind:'sample',session,on:s.on,reads:s.log?.reads||0,fails:s.log?.fails||0,longest:s.log?.longest,
    pip:s.pip,pipState:s.pipState,pipLast:s.pipLast,...describe(),pipError:root.getElementById('pipError').textContent.slice(0,160)});
  };
  await sample();setInterval(sample,2000);
  document.addEventListener('visibilitychange',()=>report({kind:'page',session,stage:'visibilitychange',...describe()}));
  const end=()=>{const log=window.__tmbUll.state().log;return log&&report({kind:'engine-log',session,text:log.text().slice(-3000)})};
  setInterval(end,30000);
 }catch(e){await report({kind:'error',message:String(e)})}
})();
