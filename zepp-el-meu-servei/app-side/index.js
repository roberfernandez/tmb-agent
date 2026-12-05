import { BaseSideService } from '@zeppos/zml/base-side'
AppSideService(BaseSideService({
 onRequest(req,res) {
  if(req.method!=='STATUS'){res(null,{ok:false,error:'Peticio desconeguda'});return}
  fetch({url:'http://127.0.0.1:18766/status',method:'GET'}).then(response=>{
   const body=typeof response.body==='string'?JSON.parse(response.body):response.body
   if(!body||body.protocol!==1)throw new Error('Resposta invalida')
   res(null,{ok:true,...body})
  }).catch(error=>res(null,{ok:false,error:String(error).slice(0,100)}))
 }
}))
