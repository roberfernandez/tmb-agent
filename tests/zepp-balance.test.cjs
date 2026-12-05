const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../zepp-el-meu-servei/page/index.js'),'utf8').replace(/^import .*$/gm,'');
test('Balance requests current data, refreshes only on page and reports stale state',async()=>{
 let page, displayed='', cleared=false, timer, queries=0, response={ok:true,active:true,title:'EST',summary:'Tren 417',timestamp:Date.now()};
 const ui={widget:{TEXT:1,BUTTON:2},align:{CENTER_H:1,CENTER_V:1},text_style:{WRAP:1},prop:{TEXT:1},createWidget:()=>({setProperty:(_,v)=>displayed=v})};
 vm.runInNewContext(source,{ui,BasePage:x=>x,Page:x=>page=x,Date,setInterval:fn=>{timer=fn;return 7},clearInterval:id=>{assert.equal(id,7);cleared=true}});
 page.request=async()=>{queries++;return response};
 page.build();await new Promise(setImmediate);assert.match(displayed,/Tren 417/);assert.equal(queries,1);
 response={...response,timestamp:Date.now()-60000};timer();await new Promise(setImmediate);assert.equal(displayed,'Dades antigues');
 page.onDestroy();assert.ok(cleared);timer();assert.equal(queries,2);
});
