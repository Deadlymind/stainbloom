import {fill,random} from './flowers.js'

const tau=2*Math.PI
const icons={
  help:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM9 9A3 3 0 1 1 13 12Q12 12.5 12 14M12 17H12.1',
  globe:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM3 12H21M12 3Q3 12 12 21Q21 12 12 3Z',
  design:'M4 3H10V18A3 3 0 1 1 4 18ZM10 10L16 4L20 8L8 20M14 14H21V21H7M7 17V18',
  moon:'M20 15A9 9 0 1 1 9 3A8 8 0 0 0 20 15Z',
  sun:'M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12ZM12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M19 5L18 6M5 19L6 18',
  camera:'M8 6 10 3H14L16 6H20Q22 6 22 8V18Q22 20 20 20H4Q2 20 2 18V8Q2 6 4 6ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13Z',
  photo:'M4 3H20Q21 3 21 4V20Q21 21 20 21H4Q3 21 3 20V4Q3 3 4 3ZM3 17 9 11 13 15 16 12 21 17M16 7V9M15 8H17',
  coin:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM17.5 12A5.5 5.5 0 1 1 6.5 12A5.5 5.5 0 1 1 17.5 12Z',
  edit:'M4 15 16 3Q17 2 18 3L21 6Q22 7 21 8L9 20 3 21ZM14 5 19 10M4 15 9 20',
  flower:'M12 6C15-1 23 5 18 10 26 11 22 20 16 17 18 24 6 24 8 17 2 20-2 11 6 10 1 5 9-1 12 6ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  arrow:'M3 12H20M14 6 20 12 14 18',
  compare:'M12 2V22M8 5H3V19H8M16 5H21V19H16',
  fit:'M9 4H4V9M15 4H20V9M4 15V20H9M15 20H20V15',
  shuffle:'M3 6H6C12 6 12 18 18 18H21M18 15 21 18 18 21M3 18H6Q9 18 10.5 15M14 9Q15 6 18 6H21M18 3 21 6 18 9',
  download:'M12 3V15M7 10 12 15 17 10M4 15V20H20V15',
  undo:'M9 4 3 10 9 16M3 10H14Q21 10 21 17V20'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'
export function flowerIcon(i) {
  if(i>2) {
    const drawing=[
      '<path d="M-14 15 Q-16 -6 14 -15Q15 15 -14 15 M-14 15L8 -8M-6 6V-3M0 1H9"/>',
      '<path d="M0 1C-19 -26 -21 -4 -10 1C-21 16 -1 18 0 4C4 22 19 12 10 1C22 -8 15 -25 0 1M0 9V-5L-5 -12M0 -5L5 -12"/><circle cx="-10" cy="-6" r="3"/><circle cx="10" cy="-6" r="3"/>',
      '<path d="M0 2C-17 -27 -27 -2 0 2C22 -26 21 1 0 2"/><circle cy="4" r="10"/><path d="M-10 2H10M-9 8H9M-3 -4L-7 -15M3 -4L7 -15"/>',
      '<path d="M0 -17L5 -5L17 -5L8 3L10 15L0 9L-10 15L-8 3L-17 -5L-5 -5Z"/><circle r="3"/>'
    ]
    return '<svg aria-hidden="true" viewBox="-19 -19 38 38">'+drawing[i-3]+'</svg>'
  }
  const n=[7,13,5][i], b=[8,4,12][i]
  const petals=Array.from({length:n},(_,k)=>
    '<path d="M0 1 Q-'+b+' -16 0 -16 Q'+b+' -16 0 1" transform="rotate('+360*k/n+')"/>').join('')
  return '<svg aria-hidden="true" viewBox="-19 -19 38 38">'+petals+'<circle r="'+[4,6,4][i]+'"/></svg>'
}

function disc(c,x,y,r,colour) {
  c.fillStyle=colour
  c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function metal(c,x,y,r) {
  c.save();c.translate(x,y);c.rotate(-.27)
  c.shadowColor='#332618aa';c.shadowOffsetX=3;c.shadowOffsetY=7;c.shadowBlur=11
  disc(c,0,3,r,'#60401d')
  c.shadowColor='transparent'
  const gold=(k,swatches)=>{
    const g=c.createLinearGradient(-r*.44,-r*.84,r*.44,r*.84)
    swatches.forEach((v,i)=>g.addColorStop(i/(swatches.length-1),v))
    disc(c,0,0,k*r,g)
  }
  const light=['#fdf0b9','#c8984b','#f8e1a0','#9e6d36','#eacd90']
  const dark=['#996d39','#fff1ae','#c19241','#825121','#f6dc96']
  gold(1,light); gold(.96,dark);gold(.912,light);gold(.858,dark)
  gold(.814,['#a6987f','#f9f3dd','#cdc0a4','#9e9081','#e8dabe'])
  for(let j=0;j<78;j++) {
    c.rotate(tau/78)
    disc(c,0,-r*.938,1.38,'#734916b2')
    disc(c,0,-r*.95,1.12,'#ffefa7')
  }
  const branch=new Path2D('M0 49 Q8 29 0-34 M0-34Q-9-47 0-59Q9-47 0-34')
  for(let i=0;i<5;i++) {
    const y=33-i*14
    for(const s of [-1,1]) {
      branch.moveTo(3,y)
      branch.quadraticCurveTo(13*s,y-20,(36-i*3)*s,y-24)
      branch.quadraticCurveTo(21*s,y-4,3,y)
    }
  }
  for(const [n,col] of [[2,'#665444'],[-1,'#fffde9'],[0,'#b9ae9b']]) {
    c.save();c.translate(n,n);c.strokeStyle=c.fillStyle=col;c.lineWidth=2.2;c.fill(branch);c.stroke(branch);c.restore()
  }
  c.restore()
}

// A procedurally woven swatch, a folded seam and a fictitious measuring token.
export function example() {
  const rnd=random(737)
  const w=1160,h=900
  const el=document.createElement('canvas');el.width=w;el.height=h
  const c=el.getContext('2d',{willReadFrequently:true})
  const cloth=c.createImageData(w,h), mask=new Uint8Array(w*h)
  const areas=[[577,434,99,92],[756,321,37,49],[382,524,43,35],[724,477,19,18]]
  const fold=t=>Math.exp(-t*t)
  const rows=Array.from({length:h},()=>rnd()*10-5)
  const cols=Array.from({length:w},()=>rnd()*10-5)
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const k=x+y*w,u=x+.224*y,v=y-.224*x
    const a=3.5*Math.sin(u*1.72), b=4.4*Math.sin(v*1.87)
    const weave=a+b+.68*a*b+(rnd()-.5)*19+rows[Math.floor(v+h)%h]+cols[Math.floor(u)%w]
    const z=x-.34*y, p=y+.43*x
    const shade=24*fold((z-70)/70)-32*fold((z+3)/71)+13*fold((z-880)/120)
      -27*fold((p-1260)/50)+19*fold((p-1190)/56)-25*fold((z-1070)/68)
      +7*Math.sin(x*.009+y*.004)+11*Math.cos(v*.005)-14*(y/h-.5)
    const base=weave+shade
    let stain=0
    for(const [cx,cy,rx,ry] of areas) {
      const dx=(x-cx)/rx,dy=(y-cy)/ry
      if (Math.abs(dx)>1.5||Math.abs(dy)>1.5) continue
      const rad=Math.sqrt(dx*dx+dy*dy)+.068*Math.sin(x*.103+y*.036)+.092*Math.cos(y*.06+x*.031)+.08*rnd()
      if(rad<1.06) {
        mask[k]=1
        stain=Math.max(stain,Math.min(1,(1.06-rad)*6)*(.6+.17*rad+.06*Math.sin(x*.19+y*.04)))
      }
    }
    const d=cloth.data
    d[4*k]=158+base-29*stain
    d[4*k+1]=186+base-124*stain
    d[4*k+2]=202+base-157*stain
    d[4*k+3]=255
  }
  c.putImageData(cloth,0,0)
  c.save()
  c.translate(910,900); c.rotate(.365)
  for(const [u,colour,thick] of [[12,'#27384c47',11],[8,'#1f2b4166',5],[5,'#effdff97',5],[-14,'#ddeaf05f',34],[-32,'#677d8c8c',4]]) {
    c.fillStyle=colour; c.fillRect(u-thick/2,-1200,thick,1200)
  }
  for(const u of [-3,-24]) for(let j=-1190;j<0;j+=17) {
    const v=u+rnd()
    c.fillStyle='#3146578c';c.fillRect(v,j,3,14)
    c.fillStyle='#e9eeeecc';c.fillRect(v-1,j,2.8,12)
  }
  c.restore()
  const coin={x:148,y:403,rx:92,ry:92,angle:0}
  metal(c,coin.x,coin.y,coin.rx)
  return {image:c.getImageData(0,0,w,h),mask,coin}
}

function curve([x,y],coords,t) {
  const z=1-t
  return [x,y].map((v,k)=>z*z*z*v+3*z*z*t*coords[k]+3*z*t*t*coords[k+2]+t*t*t*coords[k+4])
}
function mix(a,b,k) {
  return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
}
function rgb(hex) {
  return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
}
function tint(col,t) {
  return 'rgb('+col.map(v=>Math.round(t>0?v+(255-v)*t:v*(1+t))).join(',')+')'
}

export function embroider(canvas,paths,colours) {
  const c=canvas.getContext('2d'), rnd=random(7788)
  c.clearRect(0,0,canvas.width,canvas.height)
  c.lineCap=c.lineJoin='round'
  for(const piece of paths) {
    const {path,r,colour,kind}=piece, col=rgb(colours[colour])
    const base=path[0].slice(1)
    c.save()
    fill(c,piece,colours[colour])
    if(kind==='base') {c.restore();continue}
    c.strokeStyle=tint(col,-.37);c.lineWidth=Math.max(1,r*.018);c.stroke()
    c.clip()
    if(kind==='bud'||kind==='heart') {
      const centre=mix(base,path[2].slice(-2),.5)
      const n=kind==='bud'?7:Math.min(88,Math.max(11,r*r*.045))
      const size=1.26*r/Math.sqrt(n)
      disc(c,...centre,r,tint(col,-.37))
      for(let j=n;j>=0;j--) {
        const a=j*2.399, d=Math.sqrt(j/n)*r, x=centre[0]+Math.cos(a)*d, y=centre[1]+Math.sin(a)*d
        disc(c,x,y,size*.83,tint(col,-.49))
        disc(c,x-.4,y-.65,size*.71,tint(col,rnd()*.17))
        disc(c,x-size*.28,y-size*.39,size*.36,tint(col,.54))
        disc(c,x+.45,y+.28,size*.26,tint(col,-.4))
      }
    } else {
      const left=path[1].slice(1), right=path[2].slice(1), tip=left.slice(4)
      const point=(s,t)=>s?curve(base,left,t):curve(tip,right,1-t)
      const strand=(a,b,weight,t)=>{
        c.lineWidth=weight
        c.strokeStyle=tint(col,t)
        c.beginPath();c.moveTo(...a); c.lineTo(...b); c.stroke()
      }
      const grad=c.createLinearGradient(...base,...tip)
      if(kind==='facet') {
        const corner=right.slice(-2)
        for(let j=0;j<=r;j++){
          const u=j/r
          strand(mix(base,corner,u),mix(tip,corner,u),1.5,rnd()*.41-.24)
        }
        grad.addColorStop(0,'#2406226a');grad.addColorStop(1,'#fff8d82b')
      } else if (kind==='petal') {
        const count=Math.max(16,Math.round(r*.91))
        for(let j=0;j<=count;j++) {
          const side=j<count/2, u=Math.abs(2*j/count-1)
          const outer=point(side,1-u*.83)
          const root=mix(base,outer,rnd()*.16)
          const inner=mix(root,outer,.27+rnd()*.26)
          strand(root,outer,2+r*.007,rnd()*.48-.33)
          strand(inner,outer,.72+rnd(),rnd()*.42-.07)
          strand(root,inner,1.1,rnd()*.29-.41)
          strand(mix(inner,outer,.4),outer,.57,rnd()*.47)
        }
        grad.addColorStop(0,'#240622ad');grad.addColorStop(.55,'#45061310')
        grad.addColorStop(.79,'#fff0c83a');grad.addColorStop(1,'#30021147')
      } else {
        const n=Math.max(12,r*.46)
        const middle=t=>mix(point(1,t),point(0,t),.5)
        for(let j=0;j<n;j++) for(const s of [0,1]) {
          const t=j/n, b=point(s,t)
          strand(middle(Math.max(t-.25,.01)),b,2.45,rnd()*.28-.26+.13*s)
          strand(middle(Math.max(t-.17,.01)),b,.88,rnd()*.28+.09*s)
        }
        for(let j=0;j<n;j++) strand(middle(j/n),middle((j+1)/n),1.75,.32)
        grad.addColorStop(0,'#0919177f');grad.addColorStop(1,'#e5ffb615')
      }
      fill(c,piece,grad)
    }
    c.restore()
  }
}
