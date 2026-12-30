import {swatches} from './palettes.js'

const pseudo=typeof location!=='undefined' && new URL(location.href).searchParams.get('pseudo')==='1'
const group=(prefix,size,offset=0)=>Array.from({length:size},(_,i)=>t(prefix+(i+offset)))
const isolate=s=>'\u2066'+s+'\u2069'
export const tips={}
export let locale,inks,styleNames,palettes,pdfLabels
let digits,forms,variants,rtl,sequence=0

function use(pack) {
  locale=pack.lang
  rtl=locale==='ar'||locale==='ur'
  digits=new Intl.NumberFormat(locale,{maximumFractionDigits:2})
  forms=new Intl.PluralRules(locale)
  variants=pack.forms
  for(const [key,text] of Object.entries(pack.words)) tips[key]=pseudo?'⟦'+text+'⟧':text
  inks=group('ink',5)
  styleNames=group('motif',7)
  palettes=swatches.map((colours,i)=>[t('palette'+i),...colours])
  pdfLabels=[t('name'),...group('stitch',7,1)]
}
const english=async()=>({lang:'en',words:(await import('./en.js')).english})
use(await globalThis.loadoutWords || await english())

export function t(key,values={},form) {
  if(!Object.hasOwn(tips,key)) throw Error('Unknown key '+key)
  let pattern=variants?.[key]?.[form] ?? tips[key]
  if(rtl) pattern=pattern.replace(/\{width\}\s*×\s*\{height\}/g,isolate)
  return pattern.replace(/\{(\w+)\}/g,(_,k)=>{
    if(!Object.hasOwn(values,k)) throw Error('Missing '+key+'.'+k)
    const numeric=typeof values[k]==='number'
    const value=numeric?digits.format(values[k]):String(values[k])
    if(rtl && (numeric||k==='colour'||k==='paper'&&key!=='pdfName')) return isolate(value)
    return value
  })
}
export function sheet(paper,count,column,row) {
  const form=forms.select(count)
  return t(count===1?'sheet_one':'sheet_other',{paper:t('paper'+paper),count,column,row},form)
}

// Change only labels and number formatters. The image, undo stack and focus
// stay live, including when IndexedDB cannot save the work.
export async function chooseLanguage(lang) {
  const order=++sequence
  try {
    let pack
    if(lang==='en') pack=await english()
    else {
      const response=await fetch('/locales/'+lang+'.json',{credentials:'omit',signal:AbortSignal.timeout(8000)})
      if(!response.ok) return false
      pack=await response.json()
    }
    if(order!==sequence || pack.lang!==lang || !pack.words ||
       Object.keys(tips).some(key=>typeof pack.words[key]!=='string')) return false
    use(pack)
    document.documentElement.lang=locale
    document.documentElement.dir=rtl?'rtl':'ltr'
    const address=new URL(location.href)
    address.searchParams.set('lang',locale)
    history.replaceState(history.state,'',address)
    try{localStorage.setItem('loadout.language',locale)}catch{}
    translate()
    return true
  } catch { return false }
}

export function translate() {
  for(const [attr,prop] of Object.entries({text:'textContent',label:'aria-label',content:'content',title:'title',alt:'alt',placeholder:'placeholder'})) {
    for(const el of document.querySelectorAll('[data-'+attr+']')) {
      const value=t(el.dataset[attr])
      if(prop==='textContent') el.textContent=value
      else el.setAttribute(prop,value)
    }
  }
  const modern=document.documentElement.dataset.look==='new'
  const address=new URL('https://stainbloom.deadlymind.com/')
  if(modern) address.searchParams.set('look','new')
  if(locale!=='en') address.searchParams.set('lang',locale)
  const brand=document.querySelector('.brand h1')
  if(brand) {
    if(!pseudo) {
      const bloom=document.createElement('span')
      bloom.textContent=tips.name.slice(5)
      brand.replaceChildren(tips.name.slice(0,5),bloom)
    }
    if(locale!=='en') {
      document.title=tips.name+' · '+tips.tagline
      for(const meta of document.querySelectorAll('meta[data-content="name"]'))meta.content=document.title
    }
    document.querySelector('link[rel="canonical"]').href=address.href
    document.querySelector('meta[property="og:url"]').content=address.href
    const image=address.origin+(locale==='en'?'/share.jpg':'/social/'+locale+'.jpg')
    for(const meta of document.querySelectorAll('meta[property="og:image"],meta[name="twitter:image"]'))meta.content=image
  } else {
    const home=document.querySelector('.missing a')
    if(home) home.href=address.pathname+address.search
  }
  globalThis.loadoutShow?.()
}
