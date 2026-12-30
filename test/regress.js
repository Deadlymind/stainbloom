import {draft} from '../src/draft.js'

const $=id=>document.getElementById(id)
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export async function controls(){
  const results={}
  results.small=[...document.querySelectorAll('button,a,summary,input:not([hidden]),select')].filter(el=>{
    const b=(el.closest('label')||el).getBoundingClientRect()
    return b.width && (b.width<43.99 || b.height<43.99)
  }).map(el=>el.id || el.textContent)
  const normal=[...document.querySelectorAll('*')].filter(el=>el.clientWidth).map(el=>[el,el.style.fontSize,parseFloat(getComputedStyle(el).fontSize)])
  for(const [el,,size] of normal) el.style.fontSize=size*2+'px'
  const title=$('heading').getBoundingClientRect(), size=$('dimensions').getBoundingClientRect()
  results.large=document.documentElement.scrollWidth<=innerWidth && size.top>=title.bottom-1 &&
    ['open','camera'].every(id=>$(id).getBoundingClientRect().right<=innerWidth)
  if(!results.large) results.layout={innerWidth,scroll:document.documentElement.scrollWidth,mode:$('view').dataset.mode,
    titleBottom:title.bottom,sizeTop:size.top,offenders:normal.filter(([e])=>e.getBoundingClientRect().right>innerWidth).map(([e])=>e.id||e.tagName)}
  for(const [el,font] of normal) el.style.fontSize=font
  $('styles').children[1].click()
  $('reset').click()
  $('restore')?.click()
  results.undo=$('styles').children[1].getAttribute('aria-pressed')==='true'
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>({
    getTracks:()=>[{stop:()=>results.stopped=true}]
  })},configurable:true})
  const video=document.querySelector('video')
  Object.defineProperty(video,'srcObject',{value:null,writable:true,configurable:true})
  video.play=async()=>{}
  $('camera').click()
  await pause(30)
  Object.defineProperty(document,'hidden',{value:true,configurable:true})
  document.dispatchEvent(new Event('visibilitychange'))
  await pause(30)
  results.camera=Boolean(results.stopped && !$('capture').open)
  delete document.hidden
  $('capture').close()
  const d=await draft()
  d.record.mask.fill(0)
  d.record.mask[d.image.width*402-1]=1
  await draft(d.record)
  return results
}
export async function clipped(){
  const warned=$('edge')?.innerText
  const d=await draft()
  d.record.mask=null
  await draft(d.record)
  return !!warned && !$('edge').hidden
}
export function recovered(){
  return $('view').dataset.mode==='stain' && !$('error').hidden && $('clear').disabled &&
    $('view').getContext('2d').getImageData(0,0,$('view').width,$('view').height).data.some(Boolean)
}
export async function firstPaint(){
  const html=await fetch('./').then(r=>r.text())
  const page=new DOMParser().parseFromString(html,'text/html')
  return Boolean(page.querySelector('h1') && page.querySelector('main img') && page.querySelector('main p') && page.querySelector('button'))
}

export async function enlargedTitle(){
  await document.fonts.ready
  const sizes=Array.from(document.querySelectorAll('body,body *'),el=>[el,parseFloat(getComputedStyle(el).fontSize)])
  for(const [el,size] of sizes)el.style.setProperty('font-size',size*2+'px','important')
  const node=document.querySelector('.intro p [data-text="tagline"]').firstChild
  const start=node.textContent.lastIndexOf(' ')+1
  const word=document.createRange()
  word.setStart(node,start)
  word.setEnd(node,node.length)
  return word.getClientRects().length===1 && document.documentElement.scrollWidth<=innerWidth
}
