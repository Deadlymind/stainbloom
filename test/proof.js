import {findCoin} from '../src/coin.js'
import {place,design,fill,random} from '../src/flowers.js'
import {pdf} from '../src/pdf.js'

const palette=['#bb301c','#fe92ac','#c59430','#234325','#53883f']
function check(ok,detail) { if (!ok) throw Error(detail) }
function canvas(w,h) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d',{willReadFrequently:true})
}

// Independent image formation, no rim coordinates passed to the estimator.
// Pixel samples include cloth, relief, a bimetal rim, a cast shadow, sensor
// noise, optical blur and two dye marks 24 mm apart in the cloth plane.
function photo(i,distanceMM=0) {
  const rnd=random(8931+i*36211), tilt=(i%21)*Math.PI/180, angle=rnd()*Math.PI
  const scale=5+rnd()*2.5, diameter=19+rnd()*7
  const c=canvas(500,360), f=Math.cos(tilt), dir=rnd()*Math.PI*2
  const x=125+rnd()*16, y=177+rnd()*10
  const bright=i%2===0
  c.fillStyle=bright?'#eee1cf':'#263554'
  c.fillRect(0,0,500,360)
  for(let j=1;j<860;j+=3) {
    c.fillStyle='#99896733'
    c.fillRect(j,0,1,360)
    c.fillRect(0,j,500,1)
  }
  c.translate(x,y)
  c.rotate(angle); c.scale(1,f); c.rotate(-angle)
  function dot(u,v,r,colour) {
    c.fillStyle=colour
    c.beginPath(); c.arc(u,v,r,0,Math.PI*2); c.fill()
  }
  const radius=diameter*scale/2
  dot(2,3,radius,'#241b191f')
  dot(0,0,radius,bright?'#595241':'#ded2ab')
  dot(0,0,radius*.85,bright?'#8d895f':'#ba9882')
  for(let j=0;j<32;j++) dot((rnd()-.5)*radius,(rnd()-.5)*radius,1+rnd()*4,'#69694533')
  const dx=12*Math.cos(dir)*scale, dy=12*Math.sin(dir)*scale
  dot(230+dx,dy,7,'#ff0000')
  dot(230-dx,-dy,7,'#0000ff')
  const b=canvas(500,360)
  b.filter='blur(0.82px)'
  b.drawImage(c.canvas,0,0)
  let image=b.getImageData(0,0,500,360)
  if (distanceMM) {
    // Pinhole projection. Around the principal point (250,180), depth is
    // D + (v cos(angle) - u sin(angle)) tan(tilt) / pixelsPerMM.
    const reprojection=b.createImageData(500,360)
    for (let j=0;j<360;j++) for(let k=0;k<500;k++) {
      const u=k-249.5, v=j-179.5
      const ratio=1/(1-(v*Math.cos(angle)-u*Math.sin(angle))*Math.tan(tilt)/(scale*distanceMM))
      const xx=Math.max(0,Math.min(498.999,u*ratio+249.5)), yy=Math.max(0,Math.min(358.999,v*ratio+179.5))
      const a=xx%1, b=yy%1, p=4*((xx|0)+(yy|0)*500), d=image.data
      for (let q=0;q<4;q++) {
        const m=p+q
        reprojection.data[(j*500+k)*4+q]=(1-a)*((1-b)*d[m]+b*d[m+2000])+a*((1-b)*d[m+4]+b*d[m+2004])
      }
    }
    image=reprojection
  }
  const sums=[[0,0,0],[0,0,0]]
  for(let j=0;j<image.data.length;j+=4) {
    const d=image.data, noise=(rnd()-.5)*16
    d[j]+=noise; d[j+1]+=noise; d[j+2]+=noise
    const mass=Math.max(0,Math.abs(d[j]-d[j+2])-90)
    if(mass) {
      const p=sums[+(d[j]<d[j+2])]
      p[0]+=(j/4%500+.5)*mass; p[1]+=((j/2000|0)+.5)*mass; p[2]+=mass
    }
  }
  const coin=findCoin(image,x+(rnd()-.5)*radius*.23,y+(rnd()-.5)*radius*.23)
  check(coin,'Missed coin in image '+i)
  // Export an actual path joining the measured centres. Read back the emitted
  // PDF points, accounting for the PDF standard 72 points per inch.
  const [a,bp]=sums.map(([u,v,m])=>[u/m,v/m])
  const probe={colour:0,path:[['M',...a],['C',...a,...bp,...bp]]}
  const paper=i%2?'A4':'Letter'
  const out=pdf([probe],coin,diameter,paper,palette)
  return readPDF(out,paper)
}

function readPDF(out,paper) {
  const lines=out.split('\n')
  const body=lines.slice(lines.indexOf('stream')+1,lines.indexOf('endstream'))
  const box=out.match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map(n=>n*25.4/72)
  const dims=paper==='A4'?[210,297]:[215.9,279.4]
  check(box.every((n,i)=>Math.abs(n-dims[i])<1e-5),'Page dimensions')
  check(!out.includes('UserUnit') && body[0].startsWith('0 J'),'Standard units and flat cap')
  const [x,y,,u,v]=body[1].split(' ').map(Number)
  const line=Math.hypot(u-x,v-y)*25.4/72
  check(body[1].endsWith(' l S') && Math.abs(line-50)<1e-6,'Reference length '+line)
  check(body.filter(row=>row.endsWith(' cm')).length===1 && body.find(row=>row.endsWith(' cm')).startsWith('1 0 0 1 '),'Unexpected scaling')
  const [x0,y0]=body.find(row=>row.endsWith(' m')).split(' ').map(Number)
  const [x1,y1]=body.find(row=>row.endsWith(' c')).split(' ').slice(4).map(Number)
  return {line, error:Math.abs(Math.hypot(x1-x0,y1-y0)*25.4/72/24-1)}
}

export function stain(i) {
  const rnd=random(8727+i*51001), w=256, h=224
  const c=canvas(w,h)
  c.translate(w/2,h/2)
  c.rotate((rnd()-.5)*2)
  c.scale(1,.15+rnd()*.85)
  c.beginPath()
  for(let j=0;j<90;j++) {
    const t=j*Math.PI/45, r=35+Math.sin(t*3+i)*9+Math.sin(7*t)*6+25*rnd()
    c.lineTo(r*Math.cos(t),r*Math.sin(t))
  }
  c.fill()
  c.resetTransform()
  for(let j=0;j<i%12;j++) {
    c.beginPath()
    c.arc(rnd()*w,rnd()*h,.6+rnd()*11,0,Math.PI*2)
    c.fill()
  }
  if(i%6===0) c.fillRect(0,20+i%100,255,1)
  if(i%9===0) c.fillRect(255,223,1,1)
  const mask=c.getImageData(0,0,w,h).data.filter((_,j)=>j%4===3)
  c.clearRect(0,0,w,h)
  const shapes=design(place(mask,w,i),i%3)
  for(const shape of shapes) fill(c,shape,palette[shape.colour])
  const pixels=c.getImageData(0,0,w,h).data
  let n=0,missed=0
  for(let k=0;k<mask.length;k++) if(mask[k]) {
    n++
    if(pixels[k*4+3]!==255) missed++
  }
  check(!missed && n,'Shape '+i+' missed '+missed+' of '+n)
  return n
}

export function proof() {
  let pixels=0, maxError=0, line
  for(let i=0;i<200;i++) {
    pixels+=stain(i)
    const result=photo(i)
    maxError=Math.max(maxError,result.error)
    line=result.line
    check(result.error<=.02,'Image '+i+' error '+result.error)
  }
  let perspective=0
  for(let i=0;i<200;i++) {
    const {error}=photo(i,1600)
    check(error<=.02,'Perspective image '+i+' error '+error)
    perspective=Math.max(perspective,error)
  }
  return {stains:200, pixels, misses:0, images:200, maxErrorPercent:maxError*100, referenceMM:line,
    perspectiveImages:200,distanceMM:1600,perspectiveErrorPercent:perspective*100}
}
