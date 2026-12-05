const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../zepp-el-meu-servei/page/index.js'),'utf8').replace(/^import .*$/gm,'');
test('Ull fields, live countdown, station waiting, stale state and timer cleanup',async()=>{
 let page,now=100000,queries=0;const timers=[],cleared=[];
 const display={train:'403',station:'Llacuna',track:'2',age:'8s',activity:'',stationWaiting:false,waitingForTrain:false,stationCode:'421',headway:'5′11″',doubleChevron:true,countdown:'~8′43″',projectedLaps:1,clock:'≈12:02',sampledAt:now};
 let response={ok:true,active:true,timestamp:now,display};
 const ui={widget:{TEXT:1,IMG:2},align:{CENTER_H:1,CENTER_V:1},text_style:{WRAP:1},prop:{TEXT:1,VISIBLE:2},createWidget:()=>({value:'',visible:true,setProperty(prop,v){if(prop===2)this.visible=v;else this.value=v}})};
 vm.runInNewContext(source,{ui,BasePage:x=>x,Page:x=>page=x,Date:{now:()=>now},setInterval:fn=>{timers.push(fn);return timers.length},clearInterval:id=>cleared.push(id)});
 page.request=async()=>{queries++;return response};
 page.build();await new Promise(setImmediate);
 const val=k=>page.fields[k].value;
 assert.equal(val('train'),'403');assert.equal(val('left'),'5′11″');assert.equal(val('leftLabel'),'');assert.equal(page.icons.double.visible,true);assert.equal(page.icons.single.visible,false);assert.equal(val('right'),'~8′43″');assert.equal(val('clock'),'≈12:02');assert.equal(val('laps'),'+1×77′');
 now+=1000;timers[1]();assert.equal(val('right'),'~8′42″');assert.equal(val('age'),'9s');assert.equal(queries,1);
 response={...response,timestamp:now,display:{...display,activity:'EST',stationWaiting:true,waitingForTrain:true,train:'413',sampledAt:now}};timers[0]();await new Promise(setImmediate);
 assert.equal(val('mode'),'EST');assert.equal(val('train'),'421');assert.equal(val('leftLabel'),'Nostre tren');assert.equal(val('left'),'413');assert.equal(page.icons.double.visible,false);assert.equal(page.icons.single.visible,false);
 now+=31000;timers[0]();await new Promise(setImmediate);timers[1]();assert.equal(val('station'),'Dades antigues');assert.equal(val('train'),'');
 page.onDestroy();assert.deepEqual(cleared,[1,2]);timers[0]();assert.equal(queries,3);
});
