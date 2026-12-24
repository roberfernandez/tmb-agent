(async()=>{
 const report=data=>fetch('/event',{method:'POST',body:JSON.stringify(data),keepalive:true});
 addEventListener('error',e=>report({kind:'error',message:e.message}));
 addEventListener('unhandledrejection',e=>report({kind:'error',message:String(e.reason)}));
 try{
  if(location.pathname==='/'){
   const install=document.getElementById('installEye'),go=document.getElementById('openSafariEye');
   const dest=new URL(go.href);
   if(!install.offsetWidth||!go.offsetWidth||dest.origin!=='https://aplicacions.tmb.cat'||dest.search||
      !dest.hash.startsWith('#tmbagent?mode=manual')||new URL(install.href).origin!==location.origin||
      !(await fetch(install.href)).ok)throw Error('Pilot links');
   await report({kind:'pilot'});
   setTimeout(()=>location.replace('/engine'+dest.hash),6500);
   return;
  }
  const root=[...document.querySelectorAll('div')].find(x=>x.shadowRoot?.getElementById('go')).shadowRoot;
  const session=crypto.randomUUID();
 document.addEventListener('pointerdown',e=>report({kind:'pointer',session,id:e.composedPath()[0].id,x:e.clientX,y:e.clientY}),true);
 const sample=()=>{
   const s=window.__tmbUll.state();
   return report({kind:'sample',session,on:s.on,reads:s.log?.reads||0,fails:s.log?.fails||0,
    pip:!!s.pip,hidden:document.hidden,canvas:!!HTMLCanvasElement.prototype.captureStream,
    videoPiP:!!(document.pictureInPictureEnabled||HTMLVideoElement.prototype.webkitSetPresentationMode),
    pipError:root.getElementById('pipError').textContent.slice(0,160)});
  };
  root.getElementById('go').addEventListener('click',event=>{
   report({kind:'tap',session,trusted:event.isTrusted,active:navigator.userActivation?.isActive});
   setTimeout(sample,500);
  },true);
  for(const name of ['enterpictureinpicture','leavepictureinpicture','webkitpresentationmodechanged']){
   root.getElementById('video').addEventListener(name,()=>setTimeout(sample,0));
  }
  await sample();setInterval(sample,2000);document.addEventListener('visibilitychange',sample);
 }catch(e){await report({kind:'error',message:String(e)})}
})();
