import {diameterValue} from './coin.js'

// One bounded UTF-8 header followed by the exact resized RGBA image and
// one mask byte per pixel. No decoding of embedded URLs or arbitrary markup.
export function pack(image,state) {
  const {mask,...settings}=state
  settings.diameter=diameterValue(settings.diameter)
  const header={v:1,w:image.width,h:image.height,settings}
  return new Blob([JSON.stringify(header)+'\n',image.data,mask],{type:'application/octet-stream'})
}
export async function unpack(file) {
  if(!file.size || file.size>1280*1280*5+2048) throw Error('work')
  const bytes=new Uint8Array(await file.arrayBuffer()), cut=bytes.indexOf(10)
  if(cut<0 || cut>2047) throw Error('work')
  const {v,w,h,settings}=JSON.parse(new TextDecoder().decode(bytes.subarray(0,cut)))
  if(v!==1 || ![w,h].every(n=>Number.isInteger(n)&&n>=96&&n<=1280) || cut+1+w*h*5!==bytes.length) throw Error('work')
  const {mode,seed,style,colours,paper,example,hole,mirror,diameter,coin}=settings
  if(!['coin','stain','design'].includes(mode) || !Number.isInteger(seed) || seed<1 || seed>1e9 ||
    !Number.isInteger(style) || style<0 || style>6 || !['Letter','A4'].includes(paper) ||
    !Array.isArray(colours) || colours.length!==5 || colours.some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c)) ||
    typeof diameter!=='string' || diameter && !Number.isFinite(Number(diameter))) throw Error('work')
  const mask=bytes.slice(cut+1+4*w*h)
  if(mask.some(v=>v>1) || (mode==='design' && !mask.some(Boolean))) throw Error('work')
  // Older number fields could export trailing zeroes or an exponent.
  const mm=diameterValue(/^\d+(?:\.\d+)?e[+-]?\d+$/i.test(diameter)?Number(diameter):diameter)
  const state={mask,mode,seed,style,paper,colours,diameter:mm,example:!!example,mirror:!!mirror,hole:!!hole}
  if(coin) {
    const {x,y,rx,ry,angle,manual}=coin
    if(![x,y,rx,ry,angle].every(Number.isFinite) || x<0 || y<0 || x>=w || y>=h ||
      rx<8 || rx>Math.min(w,h) || ry<5 || ry>rx*1.001 || Math.abs(angle)>Math.PI) throw Error('work')
    state.coin={x,y,rx,ry,angle,manual:!!manual}
  }
  if(mode!=='coin' && (!coin || !mm)) throw Error('work')
  return {image:new ImageData(new Uint8ClampedArray(bytes.buffer,cut+1,w*h*4),w,h),state}
}
