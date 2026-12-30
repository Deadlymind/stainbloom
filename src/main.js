import {t,translate,sheet,inks,palettes,styleNames,tips,pdfLabels,chooseLanguage,locale} from './words.js'
import {findCoin,toMillimetres,diameterValue} from './coin.js'
import {design,place} from './flowers.js'
import {pdf} from './pdf.js'
import {loadFile,resize,select} from './photo.js'
import {example,embroider,icon,flowerIcon} from './art.js'
import {draft} from './draft.js'
import {lengths,patchFor} from './supplies.js'
import {pack,unpack} from './work.js'
import {mountFrame,modern} from './frame.mjs'

const $=id=>document.getElementById(id)
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const canvas=()=>document.createElement('canvas')
const viewLayer=canvas(), stitched=canvas(), marked=canvas()
let state,image,w,h, paths=[], motifs=[], tool='select', before=false, history=[]
let zoom=1,focus,scale,ox,oy,cursor,drag, painting=false,markLayer
let opening=0, previousWork, patch, shopping, amounts, fitsHoop=false
let unsaved=false,pending=0,guard,lastWrite,freshExample=false
const patchLabel=()=>t('patch',{width:patch.w,height:patch.h})

$('app').inert=true
translate()
for(const i of document.querySelectorAll('[data-icon]:empty')) i.innerHTML=icon(i.dataset.icon)
function named(tag,name) {
  const el=document.createElement(tag)
  el.title=name
  el.setAttribute('aria-label',name)
  return el
}
styleNames.forEach((name,i)=>{
  const button=document.createElement('button')
  button.innerHTML=flowerIcon(i)
  button.append(name)
  $('styles').append(button)
})
for(const [name,...colours] of palettes) {
  const button=named('button',name)
  for(const colour of colours) {
    const chip=document.createElement('span')
    chip.style.backgroundColor=colour
    button.append(chip)
  }
  $('palettes').append(button)
}
for(const name of inks) {
  const input=named('input',name)
  input.type='color'
  $('inks').append(input)
}
const view=$('view'), ctx=view.getContext('2d')
function showNotice(el) {
  // Focus may move to the correction field in this event. Scroll afterwards,
  // with no focus change or motion if the alert is already in view.
  requestAnimationFrame(()=>{
    if(!el.hidden) el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  })
}
function warn(message='') {
  $('error').hidden=!message
  $('error').textContent=message
  if(message && message!==tips.working) showNotice($('error'))
}
function save() {
  return saveDraft(state,image)
}
function saveDraft(record,photo) {
  freshExample=false
  pending++
  lastWrite=draft(record,photo,guard).then(()=>{
    unsaved=false
    $('saveError').hidden=true
  }).catch(error=>{
    unsaved=true
    if($('saveError').hidden) showNotice($('saveError'))
    $('saveError').hidden=false
    $('saveError').textContent=error.message==='conflict'?tips.conflict:tips.storage
  }).finally(()=>pending--)
  return lastWrite
}
function validCoin() {
  return state.coin && state.diameter>=5 && state.diameter<=60 && $('diameter').validity.valid
}
function setPicture(photo,previous) {
  if(image) {
    previousWork={image,state,history}
    $('restore').hidden=false
  }
  image=photo
  w=photo.width;h=photo.height
  for(const layer of [viewLayer,stitched,marked]) {layer.width=w; layer.height=h}
  viewLayer.getContext('2d').putImageData(image,0,0)
  markLayer=marked.getContext('2d').createImageData(w,h)
  state=previous||{mode:'coin',mask:new Uint8Array(w*h),seed:1,style:0,colours:palettes[0].slice(1),diameter:'',paper:'A4'}
  const lostMask=!(state.mask instanceof Uint8Array) || state.mask.length!==w*h
  if(lostMask) {
    state.mask=new Uint8Array(w*h)
    state.mode=state.coin?'stain':'coin'
  }
  tool='select'; history=[]; motifs=[];paths=[]; zoom=1; before=false; drag=null; painting=false
  focus=cursor={x:w/2,y:h/2}
  $('kind').textContent=state.example?tips.example:tips.yours
  state.diameter=diameterValue(state.diameter)
  $('diameter').value=state.diameter
  $('width').max=Math.min(w,h)
  $('paper').value=state.paper
  $('mirror').checked=!!state.mirror
  $('hole').checked=!!state.hole
  $('coinHint').textContent=state.coin?tips.found:tips.pin
  syncMask()
  warn()
  mode(state.mode,false)
  if(lostMask) warn(tips.recover)
}
function syncMask() {
  const d=markLayer.data
  for(let i=0;i<state.mask.length;i++) {
    d[i*4]=240; d[i*4+1]=37; d[i*4+2]=107; d[i*4+3]=state.mask[i]?161:0
  }
  marked.getContext('2d').putImageData(markLayer,0,0)
}
function update() {
  const {mode,style,colours,coin}=state
  $('heading').textContent=mode==='design'?tips.step3:mode==='stain'?tips.step2:tips.step1
  for(const key of ['coin','stain','design']) {
    $(key+'Panel').hidden=mode!==key
    $('go'+key[0].toUpperCase()+key.slice(1)).setAttribute('aria-pressed',key===mode)
  }
  $('compare').hidden=mode!=='design'
  $('compare').querySelector('span').textContent=before?tips.after:tips.before
  $('width').disabled=!coin
  if(coin) $('width').value=2*coin.rx
  $('undo').disabled=!history.length
  $('clear').disabled=!state.mask.some(Boolean)
  for (const id of ['add','erase','select']) $(id).setAttribute('aria-pressed',tool===id)
  $('brushRow').hidden=tool==='select'
  Array.from($('styles').children).forEach((el,i)=>el.setAttribute('aria-pressed',i===style))
  Array.from($('palettes').children).forEach((el,i)=>el.setAttribute('aria-pressed',palettes[i].slice(1).every((c,k)=>c===colours[k])))
  Array.from($('inks').children).forEach((el,i)=>el.value=colours[i])
  view.dataset.mode=mode
  if(!modern) view.parentElement.classList.toggle('editing',!state.example || mode!=='design')
  paint()
}

function dimensions() {
  const map=toMillimetres(state.coin,+state.diameter)
  let l=Infinity,r=-Infinity,top=Infinity,b=-Infinity, clipped=false
  const inside=(x,y)=>Math.hypot(x-w/2,y-h/2)<w*.488
  fitsHoop=w===1160 && h===900 && (!patch || patch.corners.every(([x,y])=>inside(x,y)))
  for (const {path} of paths) for (const [, ...coords] of path) {
    for (let i=0;i<coords.length;i+=2) {
      if(coords[i]<0 || coords[i+1]<0 || coords[i]>w || coords[i+1]>h) clipped=true
      if(fitsHoop && !inside(coords[i],coords[i+1])) fitsHoop=false
      const [x,y]=map(coords[i],coords[i+1])
      l=Math.min(l,x); r=Math.max(r,x); top=Math.min(top,y); b=Math.max(b,y)
    }
  }
  $('dimensions').textContent=t('dimensions',{width:Math.ceil(r-l),height:Math.ceil(b-top)})
  $('edge').hidden=!clipped
}

function redraw(rearrange=false) {
  if(rearrange || !motifs.length) motifs=place(state.mask,w,state.seed)
  paths=design(motifs,state.style)
  embroider(stitched,paths,state.colours)
  patch=state.hole?patchFor(state.mask,w,state.coin,+state.diameter):null
  amounts=lengths(paths,state.coin,+state.diameter)
  designLabels()
  before=false
}
function designLabels() {
  $('patchHint').hidden=!patch
  $('patchHint').textContent=patch?patchLabel():''
  shopping=amounts.map(amount=>t('metres',{amount}))
  $('shop').replaceChildren(...state.colours.map((colour,index)=>{
    const row=document.createElement('li')
    row.style.setProperty('--colour',colour)
    row.textContent=t('length',{colour:colour.toUpperCase(),length:shopping[index]})
    return row
  }))
  dimensions()
}
function mode(next,persist=true) {
  if (next!=='coin' && !validCoin()) {
    mode('coin')
    warn(tips.scale)
    if(state.coin) $('diameter').focus()
    else view.focus()
    return
  }
  warn()
  if(next==='design' && !state.mask.some(Boolean)) {
    mode('stain')
    warn(tips.needStain)
    view.focus()
    return
  }
  state.mode=next; before=false
  if(next==='design') redraw(true)
  if(next==='coin' && state.coin) cursor={x:state.coin.x,y:state.coin.y}
  if(zoom>1) {zoom=1;focus={x:w/2,y:h/2}}
  if(persist) save()
  update()
}
function fitCanvas() {
  const box=view.getBoundingClientRect()
  const density=Math.min(3,Math.max(1.5,devicePixelRatio))
  view.width=Math.round(box.width*density); view.height=Math.round(box.height*density)
  paint()
}
function paint() {
  if(!image) return
  const round=modern && state.example && state.mode==='design' && zoom===1 && fitsHoop
  if(modern) $('mount').classList.toggle('round',!!round)
  const cw=view.width,ch=view.height
  scale=Math.min(cw/w,ch/h)*zoom
  const offset=(len,size,at)=>size*scale<len?(len-size*scale)/2:clamp(len/2-at*scale,len-size*scale,0)
  ox=offset(cw,w,focus.x); oy=offset(ch,h,focus.y)
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,cw,ch)
  ctx.setTransform(scale,0,0,scale,ox,oy)
  if(round) {
    ctx.save()
    ctx.scale(1,-1)
    ctx.drawImage(viewLayer,0,0)
    // Follow the diagonal of the fabric seam as it leaves the photo.
    ctx.transform(1,0,.77,1,.77*h,0)
    ctx.drawImage(viewLayer,0,-2*h)
    ctx.restore()
  }
  ctx.drawImage(viewLayer,0,0)
  if (state.mode==='design' && !before) {
    if(patch) {
      ctx.save()
      ctx.beginPath()
      for(const [x,y] of patch.corners) ctx.lineTo(x,y)
      ctx.closePath()
      ctx.fillStyle='#fffce57a'
      ctx.fill()
      ctx.setLineDash([9/scale,5/scale])
      ctx.strokeStyle='#462d18'
      ctx.lineWidth=2/scale
      ctx.stroke()
      ctx.restore()
    }
    ctx.save()
    ctx.shadowColor='#38223080';ctx.shadowOffsetX=scale*1.5;ctx.shadowOffsetY=scale*3;ctx.shadowBlur=scale*5
    ctx.drawImage(stitched,0,0)
    ctx.restore()
  }
  if (state.mode==='stain') ctx.drawImage(marked,0,0)
  const ring=(x,y,a,b,angle)=>{
    ctx.beginPath()
    ctx.ellipse(x,y,a,b,angle,0,Math.PI*2)
    ctx.lineWidth=6/scale; ctx.strokeStyle='#331f1e'; ctx.stroke()
    ctx.lineWidth=3/scale; ctx.strokeStyle='#fff'; ctx.stroke()
  }
  if (state.mode==='coin' && state.coin) {
    const {x,y,rx,ry,angle}=state.coin
    ring(x,y,rx,ry,angle)
  }
  if((document.activeElement===view && view.matches(':focus-visible')) || (drag && state.mode==='stain' && tool!=='select')) {
    ring(cursor.x,cursor.y,toolRadius(),toolRadius(),0)
    ctx.fillStyle='white';ctx.fillRect(cursor.x-2/scale,cursor.y-2/scale,4/scale,4/scale)
  }
  $('in').disabled=zoom>=8
  $('out').disabled=$('fit').disabled=zoom===1
}
function toolRadius() {
  return state.mode==='stain' && tool!=='select'?Math.min(w,h)*Number($('brush').value)/250:14/scale
}
function zoomBy(factor) {
  zoom=clamp(zoom*factor,1,8)
  focus=zoom===1?{x:w/2,y:h/2}:cursor
  paint()
}
$('in').onclick=()=>zoomBy(2)
$('out').onclick=()=>zoomBy(.5)
$('fit').onclick=()=>zoomBy(0)
$('compare').onclick=()=>{before=!before;update()}
$('how').onclick=()=>$('guide').showModal()
$('privacy').onclick=()=>$('policy').showModal()
$('goCoin').onclick=()=>mode('coin')
$('goStain').onclick=$('next').onclick=()=>mode('stain')
$('goDesign').onclick=$('make').onclick=()=>mode('design')
$('diameter').oninput=()=>{state.diameter=diameterValue($('diameter').value); warn(); save()}
$('width').oninput=()=>{
  const c=state.coin, k=+$('width').value/(2*c.rx)
  c.rx*=k; c.ry*=k; c.manual=true
  paint(); save()
}
function saveUndo() {
  history.push(state.mask.slice())
  if(history.length>8) history.shift()
}
$('undo').onclick=()=>{
  state.mask=history.pop()
  syncMask(); update(); save(); warn()
}
$('clear').onclick=()=>{
  saveUndo()
  state.mask.fill(0)
  syncMask(); update(); save(); warn()
}
for (const id of ['select','add','erase']) $(id).onclick=()=>{tool=id;warn(); update()}
$('brush').oninput=paint
function brush(from,to) {
  const r=toolRadius()
  const n=Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/Math.max(r*.4,.5))||1
  const layer=marked.getContext('2d')
  let left=w,right=0,top=h,bottom=0
  for(let i=1;i<=n;i++) {
    const u=from.x+(to.x-from.x)*i/n, v=from.y+(to.y-from.y)*i/n
    const x0=Math.max(0,Math.floor(u-r)),y0=Math.max(0,Math.floor(v-r))
    const x1=Math.min(w,Math.ceil(u+r)),y1=Math.min(h,Math.ceil(v+r))
    left=Math.min(left,x0); right=Math.max(right,x1)
    top=Math.min(top,y0); bottom=Math.max(bottom,y1)
    for (let y=y0;y<y1;y++) for (let x=x0;x<x1;x++) if((x+.5-u)**2+(y+.5-v)**2<=r*r) {
      state.mask[y*w+x]=+(tool==='add')
      markLayer.data[(y*w+x)*4+3]=tool==='add'?161:0
    }
  }
  layer.putImageData(markLayer,0,0,left,top,right-left,bottom-top)
  paint()
}
function act(p) {
  warn()
  const {x,y}=p
  if (state.mode==='coin') {
    const fitted=findCoin(image,x,y)
    const r=state.coin?.rx || Math.min(w,h)*.125
    state.coin=fitted||{x,y,rx:r,ry:r,angle:0,manual:true}
    $('coinHint').textContent=fitted?tips.found:tips.manual
  } else if (state.mode==='stain') {
    if(tool==='select') {
      const list=select(image,x,y)
      if (!list) {warn(tips.diffuse);tool='add'}
      else {
        saveUndo()
        for(const i of list) state.mask[i]=1
        syncMask()
      }
    } else {
      saveUndo()
      brush(p,p)
    }
  }
  update()
}
function point(e) {
  const b=view.getBoundingClientRect()
  const x=((e.clientX-b.left)*view.width/b.width-ox)/scale
  const y=((e.clientY-b.top)*view.height/b.height-oy)/scale
  return {x:clamp(x,0,w-.01),y:clamp(y,0,h-.01),inside:x>=0&&x<w&&y>=0&&y<h}
}
view.onpointerdown=e=>{
  if(drag||e.button!==0) return
  const p=point(e)
  if(!p.inside) return
  view.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,focus,id:e.pointerId}
  cursor=p
  act(p)
}
view.onpointermove=e=>{
  if(drag?.id!==e.pointerId) return
  const p=point(e)
  if(state.mode==='design') {
    const ratio=view.width/view.clientWidth/scale
    focus={x:clamp(drag.focus.x+(drag.x-e.clientX)*ratio,0,w),y:clamp(drag.focus.y+(drag.y-e.clientY)*ratio,0,h)}
    paint()
  } else if(state.mode==='stain' && tool!=='select') brush(cursor,p)
  cursor=p
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=()=>{
  if(!drag) return
  drag=null
  update(); save()
}
view.onfocus=paint
view.onblur=()=>{painting=false;paint()}
view.onkeydown=e=>{
  if(e.key===' ' || e.key==='Enter') {
    e.preventDefault()
    if(!e.repeat) {act(cursor);painting=true;save()}
  }
  if (!e.key.startsWith('Arrow')) return
  e.preventDefault()
  const d=e.shiftKey?Math.max(w,h)/20:1
  const x=cursor.x+d*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))
  const y=cursor.y+d*((e.key==='ArrowDown')-(e.key==='ArrowUp'))
  const previous=cursor
  cursor={x:clamp(x,0,w-.01),y:clamp(y,0,h-.01)}
  if(zoom>1) focus=cursor
  if(painting && tool!=='select' && state.mode==='stain') {brush(previous,cursor);save()}
  paint()
}
view.onkeyup=e=>{if(e.key===' '||e.key==='Enter') painting=false}

function change(patch) {
  Object.assign(state,patch)
  warn()
  redraw('seed' in patch)
  save();update()
}
Array.from($('styles').children).forEach((el,style)=>el.onclick=()=>change({style}))
Array.from($('palettes').children).forEach((el,i)=>el.onclick=()=>change({colours:palettes[i].slice(1)}))
Array.from($('inks').children).forEach((el,i)=>el.oninput=()=>{
  const colours=state.colours.slice()
  colours[i]=el.value
  change({colours})
})
$('shuffle').onclick=()=>{
  change({seed:state.seed+1})
  $('status').textContent=t('seed',{number:state.seed})
}
$('paper').onchange=()=>{state.paper=$('paper').value;save()}
$('hole').onchange=()=>change({hole:$('hole').checked})
$('mirror').onchange=()=>{state.mirror=$('mirror').checked;save()}
function download(blob,name) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
$('download').onclick=()=>{
  if(!validCoin()) return mode('coin')
  try {
    const labels=[...pdfLabels,state.mirror?tips.mirror:tips.plain,patch?patchLabel():'']
    const body=pdf(paths,state.coin,+state.diameter,state.paper,state.colours,labels,{mirror:state.mirror,patch,shopping,sheet})
    download(new Blob([body],{type:'application/pdf'}),t('pdfName',{paper:state.paper}))
  } catch {warn(tips.large)}
}
function demo() {
  opening++
  // A second Clear must not replace the only undo record with the example.
  if(!freshExample) {
    const {image,coin,mask}=example()
    setPicture(image,{mode:'design',example:true,mask,coin,diameter:'24',seed:4,style:0,colours:palettes[0].slice(1),paper:'A4'})
  } else warn()
  save()
  freshExample=true
}
function accept(photo) {
  setPicture(photo)
  save()
}
$('reset').onclick=demo
$('restore').onclick=()=>{
  if(!previousWork) return
  opening++
  const old=previousWork
  setPicture(old.image,old.state)
  history=old.history
  previousWork=null
  $('restore').hidden=true
  update()
  save()
}
$('open').onclick=()=>$('file').click()
$('exportWork').onclick=()=>download(pack(image,state),t('projectName'))
$('importWork').onclick=()=>$('project').click()
$('project').onchange=async()=>{
  const file=$('project').files?.[0]
  if(!file) return
  $('project').value=''
  const seq=++opening
  try {
    const project=await unpack(file)
    if(seq!==opening) return
    // Keep the existing project on screen until the replacement transaction
    // commits. If storage fails, open in memory with the save warning visible.
    $('app').inert=true
    try {
      await lastWrite
      await saveDraft(project.state,project.image)
      setPicture(project.image,project.state)
    } finally {
      $('app').inert=false
    }
    view.focus()
  } catch {if(seq===opening) warn(tips.work)}
}
$('file').onchange=async()=>{
  const file=$('file').files?.[0]
  if(!file) return
  const seq=++opening
  $('file').value=''
  warn(tips.working)
  try {
    const photo=await loadFile(file)
    if(seq===opening) accept(photo)
  } catch(e) {
    if(seq===opening) warn(tips[e.message]||tips.failed)
  }
}
const video=document.querySelector('video')
const stopCamera=stream=>stream?.getTracks().forEach(t=>t.stop())
let request=0
$('camera').onclick=async()=>{
  const current=++request
  warn()
  $('capture').showModal()
  $('wait').hidden=false
  $('snap').disabled=true
  try {
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920}},audio:false})
    if(current!==request || document.hidden || !$('capture').open) {stopCamera(stream);return}
    video.srcObject=stream
    await video.play()
    $('wait').hidden=true
    $('snap').disabled=false
  } catch {
    if($('capture').open && request===current) {$('capture').close();warn(tips.camera)}
  }
}
function endCamera() {
  request++
  stopCamera(video.srcObject)
  video.srcObject=null
}
$('capture').onclose=()=>{if(!$('capture').open) endCamera()}
function suspend() {
  if(!$('capture').open) return
  endCamera()
  $('capture').close()
  warn(tips.resume)
}
window.addEventListener('pagehide',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden) suspend()})
$('snap').onclick=()=>{
  try {opening++;accept(resize(video))}
  catch {warn(tips.camera)}
  $('capture').close()
}
const stored=await draft().catch(()=>({}))
guard={revision:stored.revision,photo:stored.image}
if(stored.image && stored.record) setPicture(stored.image,stored.record)
else demo()
$('preview').remove()
$('app').inert=false
new ResizeObserver(fitCanvas).observe(view)
fitCanvas()
mountFrame(tips,{pending:()=>unsaved||pending>0})
const language=document.querySelector('[data-language]')
language.onchange=async()=>{
  const choice=language.value
  const previous={...tips}
  const success=await chooseLanguage(choice)
  if(language.value!==choice) return
  if(!success) {
    language.value=locale
    warn(tips.offline)
    return
  }
  for(const id of ['error','saveError','coinHint']) {
    const key=Object.keys(previous).find(k=>previous[k]===$(id).textContent)
    if(key) $(id).textContent=tips[key]
  }
  for(const [i,name] of styleNames.entries()) $('styles').children[i].lastChild.textContent=name
  for(const [id,names] of [['palettes',palettes.map(p=>p[0])],['inks',inks]]) {
    names.forEach((name,i)=>{
      const el=$(id).children[i]
      el.title=name
      el.setAttribute('aria-label',name)
    })
  }
  language.title=tips.language
  document.querySelector('[data-switch]').title=modern?tips.classicDesign:tips.newDesign
  if(modern) {
    const theme=document.querySelector('[data-theme-toggle]')
    theme.ariaLabel=theme.title=document.documentElement.dataset.theme==='dark'?tips.dayMode:tips.nightMode
  }
  $('kind').textContent=state.example?tips.example:tips.yours
  if($('status').textContent) $('status').textContent=t('seed',{number:state.seed})
  if(state.mode==='design') designLabels()
  update()
  navigator.serviceWorker?.controller?.postMessage({type:'page',look:modern?'new':'classic',lang:locale})
}
document.querySelector('[data-switch]').addEventListener('click',async e=>{
  if(!pending || unsaved || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  const href=e.currentTarget.href
  await lastWrite
  if(!unsaved) location.assign(href)
})
