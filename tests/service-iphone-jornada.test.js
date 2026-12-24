import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {jornada,faultAt} from '../scripts/ios-pilot/jornada.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),module={exports:{}};
runInNewContext(read('miralin-corporatiu-iphone-web/src/motor.js'),{module,TextDecoder,TextEncoder});
const Motor=module.exports;

// Node no té DOMParser. L'anàlisi de l'HTML ja es prova a WebKit; aquí només cal la mateixa taula.
const board=html=>{
 const track=n=>{
  const body=html.split("tableArrivals"+n+"_data'>")[1].split('</tbody>')[0],rows=[...body.matchAll(/<tr>(.*?)<\/tr>/g)].map(r=>[...r[1].matchAll(/<\/span>(.*?)<\/td>/g)].map(c=>c[1]));
  return {number:n,present:true,visible:true,rows};
 };
 return {via1:track(1),via2:track(2),mdm:'06:06',footer:''};
};

/** El motor real contra la jornada, amb rellotge simulat i sense pantalla. */
function run(minutes){
 const from=Date.UTC(2026,11,24,8,0,20),j=jornada(Motor,from,minutes),seen=[],kinds=new Set(),trains=new Set(),fails=new Set();
 const sink={active:[],post(a,silent){this.active=this.active.filter(x=>x.tag!==a.tag).concat(a);if(!silent)seen.push(a.tag);return true},cancel(tag){this.active=this.active.filter(x=>x.tag!==tag)}};
 const alerts=new Motor.Alerts(Object.assign(Motor.newSettings(),{enabled:true,margin:2}),sink,()=>{});
 const engine=new Motor.Engine(alerts);engine.startService(new Motor.Plan(j.date,j.schedule),false,from);
 let now=from,recovered=0,down=false;
 for(;!engine.stopped&&now<from+(minutes+5)*60000;now+=250){
  const r=engine.dequeuePoll(now);
  if(r){
   const fault=faultAt(j.faults,now);let reply={failure:'offline'};
   if(fault){fails.add(fault);down=true}
   else{
    const at=stop=>board(j.world.html(stop,now));
    reply={reading:Motor.interpret(r,at(r.stop),r.kind===Motor.KIND.connection?at(r.destination):null,now)};
    if(down){recovered++;down=false}
   }
   engine.complete(r,reply,now);
  }
  engine.tick(now);kinds.add(engine.kind);if(engine.kind===Motor.KIND.driving)trains.add(engine.train);
 }
 return {j,engine,now,seen,kinds,trains,fails,recovered};
}
for(const minutes of [15,30,60])test('synthetic shift of '+minutes+' min covers trains, relief, alerts, faults and end',()=>{
 const r=run(minutes);
 assert.ok(r.engine.stopped,'service ends by itself');
 const real=(r.j.end-Date.UTC(2026,11,24,8,0,20))/60000;assert.ok(real>=minutes&&real<=minutes+1,'lasts what it says: '+real);
 assert.ok(r.now>=r.j.end-60000&&r.now<r.j.end+60000,`ends at ${new Date(r.now)} vs ${new Date(r.j.end)}`);
 assert.deepEqual([...r.trains],r.j.trains.filter((t,i,a)=>a.indexOf(t)===i));
 assert.ok(r.kinds.has(Motor.KIND.pickup)&&r.kinds.has(Motor.KIND.driving));
 assert.equal(r.fails.size,Math.min(3,r.j.faults.length));
 assert.ok(r.recovered>=r.j.faults.length/2,'recovers after faults seen while polling: '+r.recovered);
 assert.ok(r.seen.length>=1,'alerts sound');
 if(minutes>15)assert.ok(r.j.transfers>=1&&r.j.trains.length>=2);
 console.log(minutes,'min ·',r.j.schedule.split(';').length,'rows · kinds',[...r.kinds].join(),'· alerts',r.seen.join(' '),'· faults',r.j.faults.length);
});
test('versions, update links and install page agree',()=>{
 const v=read('miralin-corporatiu-iphone-web/VERSIO').trim(),page=read('public/proves/servei/iphone/index.html');
 const meta=read('public/proves/servei/iphone/el-meu-servei.meta.js'),script=read('public/proves/servei/iphone/el-meu-servei.user.js');
 assert.ok(script.startsWith(meta));assert.match(meta,new RegExp('@version +'+v.replaceAll('.','\\.')));
 assert.ok(page.includes(`const MOTOR='${v}'`)&&page.includes(`name="motor-iphone" content="${v}"`));
 assert.match(meta,/@updateURL .*\/proves\/servei\/iphone\/el-meu-servei\.meta\.js\n/);
 assert.doesNotMatch(read('miralin-corporatiu-iphone-web/sortida/el-meu-servei-prova.user.js').slice(0,900),/updateURL|github\.io/);
});
test('window without maintenance audio is the default',()=>{
 const code=read('miralin-corporatiu-iphone-web/src/ull.js');
 assert.match(code,/<select id="mode"><option value="pip">/);assert.match(code,/\|\| 'pip'; \$\('mode'\)/);
});

test('observers of long runs avoid the 64 KB keepalive quota that silenced them',()=>{
 for(const p of ['scripts/ios-pilot/probe.js','miralin-corporatiu-iphone-web/proves/laboratori/lab.js'])assert.doesNotMatch(read(p),/keepalive\s*:/,p);
});
