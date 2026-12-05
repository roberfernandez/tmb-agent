import * as ui from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
Page(BasePage({
 build(){
  ui.createWidget(ui.widget.TEXT,{x:45,y:65,w:390,h:40,text:'EL MEU SERVEI',text_size:28,color:0xffffff,align_h:ui.align.CENTER_H})
  this.result=ui.createWidget(ui.widget.TEXT,{x:40,y:115,w:400,h:200,text:'Connectant...',text_size:30,color:0xffffff,align_h:ui.align.CENTER_H,align_v:ui.align.CENTER_V,text_style:ui.text_style.WRAP})
  ui.createWidget(ui.widget.BUTTON,{x:90,y:345,w:300,h:55,radius:22,normal_color:0x246c9a,press_color:0x164261,text:'Actualitza',text_size:25,click_func:()=>this.refresh()})
  this.refresh()
  this.refreshTimer=setInterval(()=>this.refresh(),10000)
 },
 refresh(){
  if(this.busy||!this.result)return
  this.busy=true
  this.request({method:'STATUS'}).then(data=>{
   this.busy=false
   if(!this.result)return
   let text=!data.ok?'Motor no disponible':!data.active?'Motor aturat':Date.now()-data.timestamp>30000?'Dades antigues':data.title+'\n\n'+data.summary
   this.result.setProperty(ui.prop.TEXT,text)
  }).catch(()=>{this.busy=false;if(this.result)this.result.setProperty(ui.prop.TEXT,'Sense connexio amb el motor')})
 },
 onDestroy(){if(this.refreshTimer!=null)clearInterval(this.refreshTimer);this.refreshTimer=null;this.result=null}
}))
