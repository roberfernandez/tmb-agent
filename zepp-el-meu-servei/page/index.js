import * as ui from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
import { launchApp } from '@zos/router'

let stop = 0, expires = 0
let lastOpen = -Infinity
function touchWidget(type, options) {
  const item = ui.createWidget(type, options)
  let down = null
  item.addEventListener(ui.event.CLICK_DOWN, e => {
    down = {x:e.x, y:e.y, time:Date.now()}
  })
  item.addEventListener(ui.event.MOVE_OUT, () => { down = null })
  item.addEventListener(ui.event.MOVE, e => {
    if (down && (Math.abs(e.x-down.x)>18 || Math.abs(e.y-down.y)>18)) down=null
  })
  item.addEventListener(ui.event.CLICK_UP, e => {
    const start = down
    down = null
    const now = Date.now()
    if (!start || now-start.time>550 || now-lastOpen<900 ||
        Math.abs(e.x-start.x)>18 || Math.abs(e.y-start.y)>18) return
    lastOpen = now
    launchApp({appId:26217, url:'page/index', params:JSON.stringify({serviceStop:now<=expires?stop:0})})
  })
  return item
}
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
  this.fields={};this.icons={}
  touchWidget(ui.widget.IMG,{x:0,y:0,w:480,h:480,src:'front9000.png'})
  // Native separators, independent of the PNG palette or conversion.
  const divider=(x,y,w,h)=>touchWidget(ui.widget.FILL_RECT,{x,y,w,h,color:0x999da3,radius:0})
  divider(72,128,336,3)
  divider(65,251,350,3)
  divider(239,261,3,70)
  const icon=(name,x,y,w,h,src)=>{this.icons[name]=touchWidget(ui.widget.IMG,{x,y,w,h,src});this.icons[name].setProperty(ui.prop.VISIBLE,false)}
  icon('refresh',115,95,30,30,'refresh.png')
  icon('single',113,264,44,30,'chevron.png')
  icon('double',113,264,44,30,'double-chevron.png')
  const field=(name,x,y,w,h,size,color)=>{this.fields[name]=touchWidget(ui.widget.TEXT,{x,y,w,h,text:'',text_size:size,color,align_h:ui.align.CENTER_H,align_v:ui.align.CENTER_V,text_style:ui.text_style.WRAP})}
  field('age',151,93,94,32,26,WHITE)
  field('station',65,39,350,52,38,GOLD)
  field('track',249,93,136,32,28,WHITE)
  field('mode',80,132,320,27,24,GOLD)
  field('train',70,155,340,94,100,GOLD)
  field('leftLabel',59,261,150,30,22,WHITE)
  field('left',59,294,150,43,44,WHITE)
  field('rightLabel',249,261,172,30,21,MUTED)
  field('right',249,294,172,43,43,WHITE)
  field('laps',145,335,190,23,20,WHITE)
  field('clock',140,410,200,37,31,0x000000)
  this.renderMessage('Connectant…')
  this.refresh()
  this.refreshTimer=setInterval(()=>this.refresh(),5000)
  this.tickTimer=setInterval(()=>this.paint(),1000)
 },
 put(key,text){if(this.fields&&this.fields[key])this.fields[key].setProperty(ui.prop.TEXT,String(text||''))},
 showIcon(key,visible){if(this.icons&&this.icons[key])this.icons[key].setProperty(ui.prop.VISIBLE,visible)},
 renderMessage(message){
  stop=0; expires=0
  if(!this.fields)return
  for(const key of Object.keys(this.fields))this.put(key,'')
  for(const key of Object.keys(this.icons))this.showIcon(key,false)
  this.put('station',message);this.put('clock','—')
 },
 paint(){
  if(!this.fields||!this.data)return
  const data=this.data
  if(!data.ok){this.renderMessage('Motor no disponible');return}
  if(!data.active){this.renderMessage('Motor aturat');return}
  if(Date.now()-this.receivedAt>30000){this.renderMessage('Dades antigues');return}
  const d=data.display
  if(!d){this.renderMessage('Actualitza el motor');return}
  const elapsedMs=Math.max(0,Date.now()-this.receivedAt)+this.sampleAgeMs
  if(elapsedMs>30000){this.renderMessage('Dades antigues');return}
  const code=Number(d.stationCode)
  stop=Number.isInteger(code)&&code>=413&&code<=434?code:0
  expires=Date.now()+30000-elapsedMs
  const elapsed=Math.floor(elapsedMs/1000)
  const waiting=d.stationWaiting||d.waitingForTrain||d.activity==='EST'
  const hasTrain=present(d.train)
  const waitingTrain=waiting&&hasTrain
  const mode=d.stationWaiting?'EST':d.activity
  this.showIcon('refresh',true)
  this.put('age',ageText(d.age,elapsed))
  this.put('station',d.station)
  this.put('track',present(d.track)?'Via '+d.track:'')
  this.put('mode',mode)
  this.put('train',d.stationWaiting?d.stationCode:hasTrain?d.train:mode||'—')
  this.put('leftLabel',waitingTrain?'El meu tren':'')
  this.showIcon('single',!!(hasTrain&&!waiting&&!d.doubleChevron))
  this.showIcon('double',!!(hasTrain&&!waiting&&d.doubleChevron))
  this.put('left',waitingTrain?d.train:hasTrain&&!waiting?d.headway:'')
  this.put('rightLabel','Temps restant')
  this.put('right',countDown(d.countdown,elapsed))
  this.put('laps',d.projectedLaps>0?'+'+d.projectedLaps+'×77′':'')
  this.put('clock',d.clock||'—')
 },
 refresh(){
  if(this.busy||!this.fields)return
  this.busy=true
  const sentAt=Date.now()
  this.request({method:'STATUS'}).then(data=>{
   this.busy=false
   if(!this.fields)return
   const sameSample=this.data&&this.data.display&&data.display&&this.data.display.sampledAt===data.display.sampledAt
   const receipt=Date.now()
   if(!sameSample)this.receivedAt=receipt
   const delta=data.display&&Number.isFinite(data.timestamp)&&Number.isFinite(data.display.sampledAt)?Math.max(0,data.timestamp-data.display.sampledAt):0
   if(!sameSample)this.sampleAgeMs=delta+Math.min(5000,Math.max(0,receipt-sentAt)/2)
   this.data=data;this.paint()
  }).catch(()=>{this.busy=false;if(this.fields){this.data=null;this.renderMessage('Sense connexió')}})
 },
 onDestroy(){
  if(this.refreshTimer!=null)clearInterval(this.refreshTimer)
  if(this.tickTimer!=null)clearInterval(this.tickTimer)
  this.fields=null;this.data=null
 }
}))
