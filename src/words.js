import {english} from './en.js'
import {swatches} from './palettes.js'

export const locale='en'
const pseudo=typeof location!=='undefined' && new URL(location.href).searchParams.get('pseudo')==='1'
const digits=new Intl.NumberFormat(locale,{maximumFractionDigits:2})
const forms=new Intl.PluralRules(locale)
export const tips=Object.fromEntries(Object.entries(english).map(([k,v])=>[k,pseudo?'⟦'+v+'⟧':v]))
export function t(key,values={}) {
  if(!Object.hasOwn(tips,key)) throw Error('Unknown key '+key)
  return tips[key].replace(/\{(\w+)\}/g,(_,k)=>{
    if(!Object.hasOwn(values,k)) throw Error('Missing '+key+'.'+k)
    return typeof values[k]==='number'?digits.format(values[k]):String(values[k])
  })
}
export function sheet(paper,count,column,row) {
  const key='sheet_'+forms.select(count)
  return t(Object.hasOwn(tips,key)?key:'sheet_other',{paper:t('paper'+paper),count,column,row})
}
export function translate() {
  for(const [attr,prop] of Object.entries({text:'textContent',label:'aria-label',content:'content',title:'title',alt:'alt',placeholder:'placeholder'})) {
    for(const el of document.querySelectorAll('[data-'+attr+']')) {
      const value=t(el.dataset[attr])
      if(prop==='textContent') el.textContent=value
      else el.setAttribute(prop,value)
    }
  }
  const brand=document.querySelector('.brand h1')
  if(brand?.textContent===english.name) {
    const bloom=document.createElement('span')
    bloom.textContent=english.name.slice(5)
    brand.replaceChildren(english.name.slice(0,5),bloom)
  }
}
const group=(prefix,size,offset=0)=>Array.from({length:size},(_,i)=>t(prefix+(i+offset)))
export const inks=group('ink',5)
export const styleNames=group('motif',7)
export const palettes=swatches.map((colours,i)=>[t('palette'+i),...colours])
export const pdfLabels=[t('name'),...group('stitch',7,1)]
