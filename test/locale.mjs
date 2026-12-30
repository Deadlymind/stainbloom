import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {languages,loadPack} from '../tools/packs.mjs'

const startup=await readFile(new URL('../language-start.js',import.meta.url),'utf8')
async function open({query,saved,browser=[],lang,offline,delay}) {
  const html={lang:'en',dataset:{}}
  const requests=[]
  let expire
  const window={}
  runInNewContext(startup,{
    window,document:{documentElement:html},location:{search:query?'?lang='+query:''},
    navigator:{languages:browser},URLSearchParams,AbortController,
    localStorage:{getItem(key){
      assert.equal(key,'loadout.language')
      if(saved===false)throw Error('Storage disabled')
      return saved
    }},
    setTimeout(fn,ms){assert.equal(ms,800);expire=fn},clearTimeout(){expire=null},
    async fetch(path,{signal}){
      requests.push(path)
      if(offline)throw Error('No network')
      if(delay)return new Promise((_,reject)=>signal.onabort=()=>reject(Error('Timeout')))
      return {ok:true,json:()=>loadPack(path.split('/').pop().split('.')[0])}
    }
  })
  const requested=delay||offline?query:lang
  assert.deepEqual(requests,requested==='en'?[]:['/locales/'+requested+'.json'])
  assert.equal('arriving' in html.dataset,requested!=='en')
  if(delay)expire()
  const pack=await window.loadoutWords
  assert.equal(pack?.lang||'en',lang)
  assert.equal(html.lang,lang)
  assert.equal(html.dir,['ur','ar'].includes(lang)?'rtl':'ltr')
  if(lang!=='en')window.loadoutShow()
  assert(!('arriving' in html.dataset))
}
await open({query:'ur',saved:'de',browser:['hi-IN'],lang:'ur'})
await open({query:'unknown',saved:'fr',browser:['pt-PT'],lang:'fr'})
await open({saved:false,browser:['ga-IE','ar-EG'],lang:'ar'})
await open({browser:['sv-SE'],lang:'en'})
await open({query:'en',saved:'ko',lang:'en'})
await open({query:'ar',offline:true,lang:'en'})
await open({query:'ja',delay:true,lang:'en'})

for(const lang of languages){
  const pack=await loadPack(lang)
  globalThis.loadoutWords=pack
  const {sheet}=await import('../src/words.js?'+lang)
  for(const count of [1,2,3,5,12,16]){
    const pattern=count===1?pack.words.sheet_one:(count<5?pack.forms.sheet_other?.few:undefined)??pack.words.sheet_other
    const digits=new Intl.NumberFormat(lang)
    const expected=pattern.replace('{paper}',pack.words.paperA4).replace('{count}',digits.format(count))
      .replace('{column}',digits.format(2)).replace('{row}',digits.format(1))
    assert.equal(sheet('A4',count,2,1).replace(/[\u2066\u2069]/g,''),expected,lang+' COUNT='+count)
  }
}
console.log('Checked early selection, storage and network failures, timeout, all twenty dictionaries and sheet counts')
