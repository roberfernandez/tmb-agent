import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

await import('../miralin-corporatiu-iphone-web/proves/laboratori/fmp4.js');
const {init,fragment}=globalThis.FMP4;
const classify=rows=>{
 const file=join(mkdtempSync(join(tmpdir(),'ull-')),'events.jsonl');
 writeFileSync(file,rows.map(r=>JSON.stringify(r)+'\n').join(''));
 return JSON.parse(execFileSync(process.platform==='win32'?'python':'python3',['-X','utf8','scripts/ios-pilot/analitza.py',file],{encoding:'utf8'}));
};
const mode=(at,m,enabled=true)=>({kind:'video',stage:'webkitpresentationmodechanged',mode:m,enabled,at});

test('mode without entry is a cancelled start, never an open window',()=>{
 const r=classify([{kind:'tap',at:0},mode(100,'picture-in-picture'),mode(5400,'inline'),{kind:'video',stage:'leavepictureinpicture',at:5900}]);
 assert.equal(r.attempts.length,1);assert.equal(r.verdict,'inici-cancel·lat');assert.equal(r.attempts[0].openingMs,null);
});
test('confirmed entry and later close are told apart',()=>{
 const open=[{kind:'tap',at:0},mode(100,'picture-in-picture'),{kind:'video',stage:'enterpictureinpicture',at:700}];
 assert.equal(classify(open).verdict,'oberta');
 const r=classify([...open,mode(60700,'inline')]);
 assert.equal(r.verdict,'oberta-i-tancada');assert.equal(r.attempts[0].seconds,60);
});
test('a device without PiP is never a PiP result',()=>{
 assert.equal(classify([{kind:'tap',at:0},mode(100,'picture-in-picture',false),mode(5400,'inline',false)]).verdict,'no-compatible');
});
test('fragment offsets point exactly at the first frame',()=>{
 const bytes=fragment(3,2**32+5,[{data:new Uint8Array([1,2,3]),duration:1000},{data:new Uint8Array([4]),duration:5000}]);
 const view=new DataView(bytes.buffer),moof=view.getUint32(0),at=Buffer.from(bytes).indexOf('trun');
 assert.equal(view.getUint32(at+8),2);assert.equal(view.getUint32(at+12),moof+8);assert.equal(bytes[moof+8],1);
 const time=Buffer.from(bytes).indexOf('tfdt');assert.equal(view.getUint32(time+8),1);assert.equal(view.getUint32(time+12),5);
 const head=init({width:352,height:136,codec:'avc1.42001f',config:new Uint8Array([1,66,0,31])});
 assert.ok(Buffer.from(head).includes('avcC'));
});
test('engine only trusts enterpictureinpicture as an open window',()=>{
 const code=readFileSync(new URL('../miralin-corporatiu-iphone-web/src/ull.js',import.meta.url),'utf8');
 assert.match(code,/addEventListener\('enterpictureinpicture', e => this\.opened/);
 assert.doesNotMatch(code,/active[^\n]*webkitPresentationMode === 'picture-in-picture'/);
});
