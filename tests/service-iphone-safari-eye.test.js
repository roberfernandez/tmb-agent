import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const pilot=readFileSync(new URL('../public/proves/servei/iphone/index.html',import.meta.url),'utf8');
const code=pilot.match(/function safariEyeUrl[\s\S]*?\n}/)[0];
const make=standalone=>new Function('OFFICIAL','standalone',code+'\nreturn safariEyeUrl')('https://aplicacions.tmb.cat/miralin/routes/4/stops/',standalone);

test('service travels only in the fragment, never to the server',()=>{
 const url=new URL(make(false)(new URLSearchParams({mode:'service',date:'2026-12-23',schedule:'600,610,EST,417,417,,,;610,640,CON,417,413,405,2,RET'})));
 assert.equal(url.origin+url.pathname+url.search,'https://aplicacions.tmb.cat/miralin/routes/4/stops/417');
 assert.match(url.hash,/^#tmbagent\?mode=service&date=2026-12-23&schedule=/);
});
test('installed icon asks for Safari and odd stops fall back to La Pau',()=>{
 assert.match(make(true)(new URLSearchParams({mode:'manual',train:'405',stop:'999/../x',via:'2'})),/^x-safari-https:\/\/aplicacions\.tmb\.cat\/miralin\/routes\/4\/stops\/413#/);
});

test('iPhone keeps the schedule out of both HTTP requests',()=>{
 const parent=readFileSync(new URL('../public/proves/servei/index.html',import.meta.url),'utf8');
 const open=new Function('location',parent.match(/function openIPhonePilot[\s\S]*?\n}/)[0]+';return openIPhonePilot');
 const loc={};
 const params=new URLSearchParams({mode:'service',date:'2026-12-23',schedule:'600,610,EST,417,417,,,;610,640,CON,417,413,405,2,RET'});
 open(loc)(params);
 const url=new URL(loc.href,'https://example.org/');
 assert.equal(url.search,'');
 const read=new Function('location','return '+pilot.match(/const request=(.*?),requestMode=/)[1]);
 const received=read(url);
 assert.equal(received.toString(),params.toString());
 const target=new URL(make(false)(received));
 assert.equal(target.search,'');
 assert.equal(new URLSearchParams(target.hash.split('?')[1]).get('schedule'),params.get('schedule'));
});

import {runInNewContext} from 'node:vm';
test('installation uses the exact production userscript and scopes it to Miralin',()=>{
 const path=pilot.match(/id="installEye"[^>]+href="([^"]+)"/)[1];
 assert.equal(path,'./el-meu-servei.user.js');
 const script=readFileSync(new URL('../public/proves/servei/iphone/'+path,import.meta.url),'utf8');
 assert.equal(script,readFileSync(new URL('../miralin-corporatiu-iphone-web/sortida/el-meu-servei.user.js',import.meta.url),'utf8'));
 assert.deepEqual(script.match(/^\/\/ @match.*$/gm).map(x=>x.split(/\s+/).pop()),['https://aplicacions.tmb.cat/miralin/*','https://roberfernandez.github.io/tmb-agent/proves/servei/iphone/*']);
});
for(const standalone of [true,false])for(const mode of ['manual','service','none']){
 test('pilot controls '+mode+' standalone='+standalone,()=>{
 const dom=Object.fromEntries([...pilot.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)].map(([tag,id])=>[id,{hidden:tag.includes(' hidden'),add(){},addEventListener(){},classList:{add(){}}}]));
 const params=mode==='manual'?'mode=manual&stop=417&train=405&via=2':mode==='service'?'mode=service&date=2026-12-23&schedule=610,640,CON,417,413,405,2,RET':'';
 runInNewContext(pilot.split('<script>')[1].split('</script>')[0],{
 document:{getElementById:id=>dom[id]},navigator:{userAgent:'iPhone',standalone},
 location:{hash:'#'+params+'&extra=private'},matchMedia:()=>({matches:false}),
 URLSearchParams,Option:function(){},addEventListener(){}
 });
 assert.equal(dom.safariCard.hidden,mode==='none');
 assert.equal(dom.choose.hidden,mode!=='none');
 if(mode==='none')return;
 const url=new URL(dom.directEye.href);
 assert.equal(url.origin,'https://aplicacions.tmb.cat');
 assert.equal(url.pathname,'/miralin/routes/4/stops/417');
 assert.equal(url.search,'');
 assert.equal(url.hash,'#tmbagent?'+new URLSearchParams(params)+'&motor='+pilot.match(/const MOTOR='([^']+)'/)[1]);
 assert.equal(dom.openSafariEye.href,(standalone?'x-safari-':'')+url.href);
 });
}
