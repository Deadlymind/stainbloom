import {toMillimetres} from './coin.js'
import {fill} from './flowers.js'

// Plain rectangular backing on the reverse of the cloth. Include the entire
// marked pixels after removing foreshortening, then a 5 mm border for basting.
export function patchFor(mask,width,coin,diameter) {
  const map=toMillimetres(coin,diameter)
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(let i=0;i<mask.length;i++) if(mask[i]) {
    const [x,y]=map(i%width,Math.floor(i/width))
    l=Math.min(l,x); r=Math.max(r,x)
    t=Math.min(t,y); b=Math.max(b,y)
  }
  let x0=0,y0=0,x1=0,y1=0
  for(const [x,y] of [map(1,1),map(1,0),map(0,1)]) {
    x0=Math.min(x0,x); x1=Math.max(x1,x)
    y0=Math.min(y0,y); y1=Math.max(y1,y)
  }
  const w=Math.ceil(r+x1-l-x0+10), h=Math.ceil(b+y1-t-y0+10)
  const left=(l+x0+r+x1-w)/2, top=(t+y0+b+y1-h)/2
  const [a,c]=map(1,0),[d,e]=map(0,1),det=a*e-c*d
  const corners=[[left,top],[left+w,top],[left+w,top+h],[left,top+h]].map(([x,y])=>[(x*e-y*d)/det,(y*a-x*c)/det])
  return {left,top,w,h,corners}
}

// Rasterise the final silhouettes with distinct flat IDs. Counting the top
// layer avoids charging twice for overlapping petals or their hidden cores.
export function lengths(paths,coin,diameter) {
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(const {path} of paths) for(const [, ...v] of path) for(let j=0;j<v.length;j+=2) {
    x0=Math.min(x0,v[j]);x1=Math.max(x1,v[j])
    y0=Math.min(y0,v[j+1]);y1=Math.max(y1,v[j+1])
  }
  const k=960/Math.max(x1-x0,y1-y0)
  const c=document.createElement('canvas')
  c.width=Math.ceil((x1-x0)*k)
  c.height=Math.ceil((y1-y0)*k)
  const p=c.getContext('2d',{willReadFrequently:true})
  p.setTransform(k,0,0,k,-x0*k,-y0*k)
  for(const shape of paths) fill(p,shape,'rgb('+shape.colour*60+',0,0)')
  const count=[0,0,0,0,0]
  const pixels=p.getImageData(0,0,c.width,c.height).data
  for(let i=0;i<pixels.length;i+=4) if(pixels[i+3]>127) count[Math.round(pixels[i]/60)]++
  const mm2=diameter**2/(4*coin.rx*coin.ry*k*k)
  // Two strands out of six, 0.4 mm spacing, a return on the back, 25%
  // allowance and 15 cm for starting and ending each colour.
  return count.map(n=>n?Math.ceil(10*(n*mm2/.4*2*1.25/3/1000+.15))/10:0)
}
