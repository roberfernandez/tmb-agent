import test from 'node:test';
import assert from 'node:assert/strict';
import {iphonePilotAllowed} from '../src/launcher-access.js';
import {serviceUrl} from '../public/proves/servei/iphone/ull-link.js';
test('Ull excludes missing, expired, wrong and forged accounts and network failures',async()=>{
 const session={user:{id:'other'},expires_at:Date.now()/1000+120,access_token:'test'};
 const store={getItem:()=>JSON.stringify(session)};
 const api=async url=>Response.json(url.endsWith('/user')?{id:'other'}:{ok:true,can_manage:true});
 assert.equal(await iphonePilotAllowed({getItem:()=>null},api),false);
 assert.equal(await iphonePilotAllowed(store,api),false);
 assert.equal(await iphonePilotAllowed(store,async()=>{throw Error()}),false);
 session.user.id='forged';
 assert.equal(await iphonePilotAllowed(store,api),false);
 session.expires_at=0;
 assert.equal(await iphonePilotAllowed(store,api),false);
});
test('Ull transfers only service fields in fragment to the official origin',()=>{
 assert.equal(serviceUrl('#mode=other'),null);
 const url=new URL(serviceUrl('#mode=manual&stop=418&train=405&token=secret'));
 assert.equal(url.origin,'https://aplicacions.tmb.cat');
 assert.equal(url.search,'');
 assert.match(url.pathname,/stops\/418$/);
 assert.match(url.hash,/train=405/);
 assert.doesNotMatch(url.hash,/secret/);
 assert.match(serviceUrl('#mode=service&schedule=1,2,CON,422'),/stops\/422#/);
});