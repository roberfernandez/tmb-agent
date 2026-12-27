import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
test('Android links the signed 0.14.37 release',()=>{
 const base=new URL('../public/proves/servei/',import.meta.url)
 const html=readFileSync(new URL('index.html',base),'utf8')
 const href=html.match(/id="androidOption"[^>]*href="([^"]+)"/)[1]
 assert.match(href,/0\.14\.37\.apk$/)
 assert.equal(createHash('sha256').update(readFileSync(new URL(href,base))).digest('hex'),'bf7bd424c59ecfdd970df9a60cc5c04d906342aa44b2bede38afa406e591ea76')
})
test('offer installation or a newer release only, remembering confirmed versions offline',()=>{
 const html=readFileSync(new URL('../public/proves/servei/index.html',import.meta.url),'utf8')
 const source=html.slice(html.indexOf('const nativeInstalledKey'),html.indexOf('function nativeIntent'))
 const button={}, data=new Map()
 const localStorage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}
 function run(installed,reported,release='0.14.37'){
  const ctx={isAndroid:true,localStorage,$:()=>button,installed,reported}
  vm.runInNewContext(source.replace('0.14.37.apk',release+'.apk')+
   "localStorage.setItem(nativeInstalledKey,installed);refreshAndroidDownload(reported)",ctx)
 }
 run('false')
 assert.equal(button.hidden,false)
 assert.match(button.textContent,/instal·la/)
 run('true')
 assert.equal(button.hidden,true)
 run('true',undefined,'0.14.38')
 assert.equal(button.hidden,false)
 assert.match(button.textContent,/Actualitza.*0\.14\.38/)
 run('true','0.14.9')
 assert.equal(button.hidden,false)
 run('true','0.14.37')
 assert.equal(button.hidden,true)
 run('true','0.14.100')
 assert.equal(button.hidden,true)
 run('true',undefined,'0.14.38')
 assert.equal(button.hidden,true)
 run('false')
 assert.equal(data.has('tmb-servei-motor-version'),false)
 assert.match(html,/refreshAndroidDownload\(status.version\)/)
})
