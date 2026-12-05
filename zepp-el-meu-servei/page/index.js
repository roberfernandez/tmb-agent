import * as ui from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
const GOLD=0xffdf00, WHITE=0xffffff, MUTED=0xbcbcbc
const present=v=>v&&v!=='—'&&v!=='--'
function countDown(value, elapsed){
 const m=String(value||'').match(/^(~?)(\d+)[′'](\d{2})(?:″|'')$/)
 if(!m)return value||'--'
 const left=Math.max(0,Number(m[2])*60+Number(m[3])-elapsed)
 return m[1]+Math.floor(left/60)+'′'+String(left%60).padStart(2,'0')+'″'
}
function ageText(value, elapsed){
 const m=String(value||'').match(/^(\d+)([sm])$/)
 if(!m||m[2]==='m')return value||'—'
 const seconds=Number(m[1])+elapsed
 return seconds<60?seconds+'s':Math.floor(seconds/60)+'m'
}
Page(BasePage({
 build(){
  this.fields={}
  const field=(name,x,y,w,h,size,color)=>{this.fields[name]=ui.createWidget(ui.widget.TEXT,{x,y,w,h,text:'',text_size:size,color,align_h:ui.align.CENTER_H,align_v:ui.align.CENTER_V,text_style:ui.text_style.WRAP})}
  field('age',120,24,240,34,24,MUTED)
  field('station',35,64,410,59,39,GOLD)
  field('track',110,123,260,36,28,WHITE)
  field('mode',80,161,320,32,22,GOLD)
  field('train',60,193,360,91,80,GOLD)
  field('leftLabel',37,289,190,34,22,MUTED)
  field('left',37,323,190,58,42,WHITE)
  field('rightLabel',246,289,197,34,22,MUTED)
  field('right',235,323,213,58,42,WHITE)
  field('laps',90,382,300,25,20,MUTED)
  ui.createWidget(ui.widget.FILL_RECT,{x:136,y:411,w:208,h:38,radius:12,color:WHITE})
  field('clock',136,411,208,38,26,0x000000)
  this.renderMessage('Connectant…')
  this.refresh()
  this.refreshTimer=setInterval(()=>this.refresh(),10000)
  this.tickTimer=setInterval(()=>this.paint(),1000)
 },
 put(key,text){if(this.fields&&this.fields[key])this.fields[key].setProperty(ui.prop.TEXT,String(text||''))},
 renderMessage(message){
  if(!this.fields)return
  for(const key of Object.keys(this.fields))this.put(key,'')
  this.put('station',message);this.put('clock','—')
 },
 paint(){
  if(!this.fields||!this.data)return
  const data=this.data
  if(!data.ok){this.renderMessage('Motor no disponible');return}
  if(!data.active){this.renderMessage('Motor aturat');return}
  if(Date.now()-data.timestamp>30000){this.renderMessage('Dades antigues');return}
  const d=data.display
  if(!d){this.renderMessage('Actualitza el motor');return}
  if(Date.now()-d.sampledAt>30000){this.renderMessage('Dades antigues');return}
  const elapsed=Math.max(0,Math.floor((Date.now()-d.sampledAt)/1000))
  const waiting=d.stationWaiting||d.waitingForTrain||d.activity==='EST'
  const hasTrain=present(d.train)
  const waitingTrain=waiting&&hasTrain
  const mode=d.stationWaiting?'EST':d.activity
  this.put('age','↻ '+ageText(d.age,elapsed))
  this.put('station',d.station)
  this.put('track',present(d.track)?'Via '+d.track:'')
  this.put('mode',mode)
  this.put('train',d.stationWaiting?d.stationCode:hasTrain?d.train:mode||'—')
  this.put('leftLabel',waitingTrain?'Nostre tren':hasTrain&&!waiting?(d.doubleChevron?'⌃⌃':'⌃'):'')
  this.put('left',waitingTrain?d.train:hasTrain&&!waiting?d.headway:'')
  this.put('rightLabel','Temps restant')
  this.put('right',countDown(d.countdown,elapsed))
  this.put('laps',d.projectedLaps>0?'+'+d.projectedLaps+'×77′':'')
  this.put('clock',d.clock||'—')
 },
 refresh(){
  if(this.busy||!this.fields)return
  this.busy=true
  this.request({method:'STATUS'}).then(data=>{
   this.busy=false
   if(!this.fields)return
   this.data=data;this.paint()
  }).catch(()=>{this.busy=false;if(this.fields){this.data=null;this.renderMessage('Sense connexió')}})
 },
 onDestroy(){
  if(this.refreshTimer!=null)clearInterval(this.refreshTimer)
  if(this.tickTimer!=null)clearInterval(this.tickTimer)
  this.fields=null;this.data=null
 }
}))
