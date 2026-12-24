import {createServer} from 'node:http';
import {readFileSync,appendFileSync,mkdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {jornada,faultAt} from './jornada.mjs';
const read=p=>readFileSync(p,'utf8');
const dir='public/proves/servei/iphone/';
const module={exports:{}};
runInNewContext(read('miralin-corporatiu-iphone-web/src/motor.js'),{module,TextDecoder,TextEncoder});
let demo=module.exports.Synthetic.demo(Date.now());   // «/jornada» el substitueix per un servei llarg amb avaries
const pilot=read(dir+'index.html');
const script=read(dir+'el-meu-servei.user.js');
// Misma política que envía Miralín; solo la portada del piloto necesita su script en línea.
const TMB="default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data: http:; style-src 'self' 'unsafe-inline'";
const lab='miralin-corporatiu-iphone-web/proves/laboratori/';
const out=process.env.ULL_EVENTS||'ios-results/events.jsonl';
mkdirSync(out.replace(/[^/]*$/,'')||'.',{recursive:true});
const log=data=>appendFileSync(out,JSON.stringify({...data,at:Date.now()})+'\n');
const server=createServer((req,res)=>{
 const send=(type,body,status=200)=>{
  res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
   'Content-Security-Policy':req.url==='/'?TMB.replace("script-src 'self'","script-src 'self' 'unsafe-inline'"):TMB});
  res.end(body);
 };
 const path=req.url;
 if(path==='/event'&&req.method==='POST'){
  let body='';req.on('data',d=>{if(body.length<16384)body+=d});
  req.on('end',()=>{try{log(JSON.parse(body));send('text/plain','ok')}catch{send('text/plain','bad',400)}});return;
 }
 if(path==='/')return send('text/html',pilot.replace('</body>','<script src="/probe.js"></script></body>'));
 if(path.startsWith('/lab/?')||path==='/lab/')return send('text/html',read(lab+'index.html'));
 if(path==='/lab/lab.js'||path==='/lab/fmp4.js')return send('text/javascript',read(lab+path.slice(5)));
 if(path==='/control.mp4'||path==='/lab/control.mp4'){
  const file=readFileSync('control.mp4');
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  const start=range?+range[1]:0,end=Math.min(file.length-1,range?.[2]?+range[2]:file.length-1);
  if(start>end){res.writeHead(416);return res.end()}
  res.writeHead(range?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1,
   ...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+file.length}:{})});
  return res.end(file.subarray(start,end+1));
 }
 if(path==='/probe.js')return send('text/javascript',read('scripts/ios-pilot/probe.js'));
 if(path==='/el-meu-servei.user.js')return send('text/javascript',script);
 if(path==='/engine')return send('text/html','<!doctype html><meta name="viewport" content="width=device-width"><body><script src="/el-meu-servei.user.js"></script><script src="/probe.js"></script></body>');
 // La jornada comença quan Safari la demana, no quan arrenca el servidor. L'horari viatja darrere de #.
 if(path.startsWith('/jornada')){
  demo=jornada(module.exports,Date.now(),+(new URL(path,'http://x').searchParams.get('min')||15));
  const {world,...plan}=demo;log({kind:'jornada',...plan});
  res.writeHead(302,{Location:'/engine#tmbagent?'+new URLSearchParams({mode:'service',date:demo.date,schedule:demo.schedule,alerts:'1',margin:'2'}),'Cache-Control':'no-store'});return res.end();
 }
 const stop=path.match(/^\/miralin\/routes\/4\/stops\/(4\d\d)$/);
 if(stop){
  const fault=faultAt(demo.faults,Date.now()),page=()=>send('text/html',demo.world.html(+stop[1],Date.now()));
  log({kind:'request',stop:+stop[1],fault});
  if(fault==='tall')return req.socket.destroy();
  if(fault==='500')return send('text/html','',500);
  if(fault==='lent')return void setTimeout(page,13500);
  return page();
 }
 if(path.includes('?'))log({kind:'query'});
 send('text/plain','missing',404);
});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/#mode=manual&train=405&stop=417&via=2'));
