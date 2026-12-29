import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
test('archived 0.14.37 APK remains intact',()=>{
 const apk=new URL('../public/proves/servei/downloads/El-meu-servei-motor-0.14.37.apk',import.meta.url)
 assert.equal(createHash('sha256').update(readFileSync(apk)).digest('hex'),'bf7bd424c59ecfdd970df9a60cc5c04d906342aa44b2bede38afa406e591ea76')
})
import vm from 'node:vm'
test('Android links the signed 0.14.45 release',()=>{
 const base=new URL('../public/proves/servei/',import.meta.url)
 const html=readFileSync(new URL('index.html',base),'utf8')
 const href=html.match(/id="androidOption"[^>]*href="([^"]+)"/)[1]
 assert.equal(href,'https://github.com/roberfernandez/tmb-agent/releases/download/el-meu-servei-motor-v0.14.45/El-meu-servei-motor-0.14.45.apk')
 assert.ok(html.includes("const nativeApkUrl='"+href+"'"))
})
test('offer installation or a newer release only, remembering confirmed versions offline',()=>{
 const html=readFileSync(new URL('../public/proves/servei/index.html',import.meta.url),'utf8')
 const source=html.slice(html.indexOf('const nativeInstalledKey'),html.indexOf('function nativeIntent'))
 const button={}, data=new Map()
 const localStorage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}
 function run(installed,reported,release='0.14.45'){
  const ctx={isAndroid:true,localStorage,$:()=>button,installed,reported}
  vm.runInNewContext(source.replace('0.14.45.apk',release+'.apk')+
   "localStorage.setItem(nativeInstalledKey,installed);refreshAndroidDownload(reported)",ctx)
 }
 run('false')
 assert.equal(button.hidden,false)
 assert.match(button.textContent,/instal·la/)
 run('true')
 assert.equal(button.hidden,false)
 run('true',undefined,'0.14.45')
 assert.equal(button.hidden,false)
 assert.match(button.textContent,/Actualitza.*0\.14\.45/)
 run('true','0.14.9')
 assert.equal(button.hidden,false)
 run('true','0.14.37')
 assert.equal(button.hidden,false)
 run('true','0.14.38')
 assert.equal(button.hidden,false)
 run('true','0.14.40')
 assert.equal(button.hidden,false)
 run('true','0.14.44')
 assert.equal(button.hidden,false)
 run('true','0.14.45')
 assert.equal(button.hidden,true)
 run('true','0.14.100')
 assert.equal(button.hidden,true)
 run('true',undefined,'0.14.45')
 assert.equal(button.hidden,true)
 run('false')
 assert.equal(data.has('tmb-servei-motor-version'),false)
 assert.match(html,/refreshAndroidDownload\(status.version\)/)
})
