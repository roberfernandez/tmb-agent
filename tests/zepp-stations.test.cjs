const vm=require('vm'),fs=require('fs'),assert=require('assert')
async function test(n,age=0,manual=false){
 let p,a,launch,query,h={}
 const stub=()=>{}, id=x=>x
 const c={Page:x=>p=x,App:x=>a=x,BaseApp:id,BasePage:id,getApp:()=>({_options:a}),getDeviceInfo:()=>({width:480,height:480}),createWidget:()=>({setProperty:stub}),deleteWidget:stub,setStatusBarVisible:stub,widget:{},align:{},prop:{},setInterval:stub,clearInterval:stub,setTimeout:stub,clearTimeout:stub,ui:{event:new Proxy({},{get:(_,k)=>k}),createWidget:()=>({addEventListener:(k,f)=>h[k]=f})},launchApp:o=>launch=o}
 function run(f,extra=''){vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace(/^import .*$/gm,'')+extra,{...c})}
 run('zepp-el-meu-servei/page/index.js',';touchWidget()')
 Object.assign(p,{fields:{},icons:{},put:stub,showIcon:stub,receivedAt:Date.now(),sampleAgeMs:age,data:{ok:true,active:true,display:{stationCode:String(n),stationWaiting:n%2===0}}})
 p.paint()
 const e={x:5,y:5}
 h.CLICK_DOWN(e);h.MOVE({x:100,y:5});h.CLICK_UP(e);assert(!launch)
 h.CLICK_DOWN(e);h.CLICK_UP(e);assert.equal(launch.appId,26217)
 run('zepp-miralin-l4/app.js');a.onCreate(manual?undefined:launch.params)
 run('zepp-miralin-l4/page/index.js');p.request=x=>{query=x.params.stop;return new Promise(stub)}
 p.onInit();p.build();await new Promise(setImmediate)
 assert.strictEqual(query,manual||age>30000||n<413||n>434?undefined:n)
 p.onDestroy()
}
;(async()=>{for(let n=412;n<=435;n++)await test(n);await test(432,31000);await test(432,0,true);console.log('PASS 26')})()
