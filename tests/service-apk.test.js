import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
test('Android offers the signed 0.14.37 release also after a previous installation',()=>{
 const base=new URL('../public/proves/servei/',import.meta.url)
 const html=readFileSync(new URL('index.html',base),'utf8')
 const href=html.match(/id="androidOption"[^>]*href="([^"]+)"/)[1]
 assert.match(href,/0\.14\.37\.apk$/)
 assert.equal(createHash('sha256').update(readFileSync(new URL(href,base))).digest('hex'),'bf7bd424c59ecfdd970df9a60cc5c04d906342aa44b2bede38afa406e591ea76')
 for(const installed of ['true',null]){
  const button={}
  vm.runInNewContext(html.slice(html.indexOf('const nativeInstalledKey'),html.indexOf('function nativeIntent'))+'refreshAndroidDownload()', {isAndroid:true,localStorage:{getItem:()=>installed},$:()=>button})
  assert.equal(button.href,href)
  assert.equal(button.hidden,false)
  assert.match(button.textContent,/0\.14\.37/)
 }
})
