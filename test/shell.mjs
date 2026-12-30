import {english} from '../src/en.js'
import {icon} from '../src/art.js'
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
for(const prefix of ['','_new/']) for(const path of ['index.html','404.html']) {
  const file=new URL('../'+prefix+path,import.meta.url)
  if(prefix && !existsSync(file)) continue
  const source=readFileSync(file,'utf8')
  for(const [,name,markup] of source.matchAll(/<i data-icon="(\w+)">(.*?)<\/i>/g)) {
    if(markup)assert.equal(markup,icon(name),path+' icon '+name)
  }
  const decoded=value=>value.replaceAll('&amp;','&').replaceAll('&quot;','"')
  for(const [,key,value] of source.matchAll(/data-text="(\w+)"[^>]*>([^<]+)/g)) {
    assert.equal(decoded(value),english[key],path+' text '+key)
  }
  for(const [,key,value] of source.matchAll(/data-(?:title|alt|label|placeholder|content)="(\w+)" (?:title|alt|aria-label|placeholder|content)="([^"]*)"/g)) {
    assert.equal(decoded(value),english[key],path+' attribute '+key)
  }
  console.log('Checked',prefix+path)
}
