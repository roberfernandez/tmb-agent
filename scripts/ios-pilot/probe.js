(async()=>{
 const report=data=>fetch('/event',{method:'POST',body:JSON.stringify(data),keepalive:true});
 addEventListener('error',e=>report({kind:'error',message:e.message}));
 addEventListener('unhandledrejection',e=>report({kind:'error',message:String(e.reason)}));
 try{
  if(location.pathname==='/'){
   const install=document.getElementById('installEye'),go=document.getElementById('openSafariEye');
   const dest=new URL(go.href);
   async function loadInstaller(){
    for(let n=1;n<=3;n++){
     try{const response=await fetch(install.href);return response.ok&&(await response.text()).includes('Ull.mount()')}
     catch(e){
      await report({kind:'installer-retry',attempt:n,message:String(e)}).catch(()=>{});
      if(n===3)throw e;
      await new Promise(resolve=>setTimeout(resolve,1500));
     }
    }
   }
   if(!install.offsetWidth||!go.offsetWidth||dest.origin!=='https://aplicacions.tmb.cat'||dest.search||
      !dest.hash.startsWith('#tmbagent?mode=manual')||new URL(install.href).origin!==location.origin||
      !await loadInstaller())throw Error('Pilot links');
   await report({kind:'pilot'});
   setTimeout(()=>location.replace('/engine'+dest.hash),6500);
   return;
  }
  const root=[...document.querySelectorAll('div')].find(x=>x.shadowRoot?.getElementById('go')).shadowRoot;
  const session=crypto.randomUUID();
 document.addEventListener('pointerdown',e=>report({kind:'pointer',session,id:e.composedPath()[0].id,x:e.clientX,y:e.clientY}),true);
 const video=root.getElementById('video');
 const control=document.createElement('video');
 control.muted=true;control.playsInline=true;control.loop=true;control.preload='auto';
 control.src='/control.mp4';
 control.style.cssText='position:fixed;right:0;bottom:0;width:105px;z-index:2147483647';
 const describe=v=>({ready:v.readyState,width:v.videoWidth,paused:v.paused,time:v.currentTime,
  mode:v.webkitPresentationMode,standard:!!v.requestPictureInPicture,
  enabled:document.pictureInPictureEnabled,webkit:v.webkitSupportsPresentationMode?.('picture-in-picture'),
  active:v.webkitPresentationMode==='picture-in-picture'||v.getRootNode().pictureInPictureElement===v,
  error:v.error?.code});
 const diag=(stage,v,err)=>report({kind:'video',session,stage,...describe(v),gesture:navigator.userActivation?.isActive,
   reason:err?String(err):''});
 for(const v of [video,control]){
  for(const name of ['playing','loadedmetadata','error','enterpictureinpicture','leavepictureinpicture','webkitpresentationmodechanged']){
   v.addEventListener(name,()=>diag((v===video?'ull':'control')+'-'+name,v));
  }
 }
 const bar=document.createElement('div');
 bar.style.cssText='position:fixed;left:12px;right:12px;top:34%;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px;z-index:2147483647;background:white';
 function action(name,fn){
  const b=document.createElement('button');b.textContent=name;b.style.cssText='min-height:54px;font-size:16px;touch-action:manipulation';
  b.id=name.replace(' ','-');b.onclick=()=>{report({kind:'action',name});fn();b.remove()};
  bar.append(b);
 }
 function attempt(v,label,legacy){
  diag(label,v);
  try{
   if(legacy&&v.webkitSetPresentationMode)v.webkitSetPresentationMode('picture-in-picture');
   else if(v.requestPictureInPicture)v.requestPictureInPicture().catch(e=>diag(label+'-reject',v,e));
   else v.webkitSetPresentationMode('picture-in-picture');
  }catch(e){diag(label+'-throw',v,e)}
  setTimeout(()=>diag(label+'-after',v),3000);
 }
 action('Ull WebKit',()=>{if(!describe(video).active)attempt(video,'warm-webkit',true)});
 action('Ull PiP',()=>{if(!describe(video).active)attempt(video,'warm-standard',false)});
 action('MP4 Play',()=>{control.style.top='12%';control.style.bottom='auto';document.body.append(control);control.play().catch(e=>diag('play-error',control,e))});
 action('MP4 PiP',()=>attempt(control,'mp4-standard',false));
 action('MP4 WK',()=>{if(!describe(control).active)attempt(control,'mp4-webkit',true)});
 const sample=()=>{
   const s=window.__tmbUll.state();
   return report({kind:'sample',session,on:s.on,reads:s.log?.reads||0,fails:s.log?.fails||0,
    pip:!!s.pip||describe(video).active,hidden:document.hidden,canvas:!!HTMLCanvasElement.prototype.captureStream,
    videoPiP:!!(document.pictureInPictureEnabled||HTMLVideoElement.prototype.webkitSetPresentationMode),
    pipError:root.getElementById('pipError').textContent.slice(0,160)});
  };
  root.getElementById('go').addEventListener('click',event=>{
   diag('before',video);
   setTimeout(()=>{diag('original-after',video);document.body.append(bar)},3500);
   report({kind:'tap',session,trusted:event.isTrusted,active:navigator.userActivation?.isActive});
   setTimeout(sample,500);
  },true);
  for(const name of ['enterpictureinpicture','leavepictureinpicture','webkitpresentationmodechanged']){
   root.getElementById('video').addEventListener(name,()=>setTimeout(sample,0));
  }
  await sample();setInterval(sample,2000);document.addEventListener('visibilitychange',sample);
 }catch(e){await report({kind:'error',message:String(e)})}
})();
