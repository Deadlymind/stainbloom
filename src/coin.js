// Leave the field untouched while typing. Calculations, drafts and project
// files share a short decimal string in millimetres with a dot separator.
const localDigits='٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹०१२३४५६७८९০১২৩৪৫৬৭৮৯０１２３４５６７８９'
export function diameterValue(raw) {
  const text=String(raw).trim().replace(/[٠-٩۰-۹०-९০-৯０-９]/g,d=>localDigits.indexOf(d)%10)
    .replace(/[,٫，．]/,'.')
  if(!/^\d+(?:\.\d{1,2}0*)?$/.test(text)) return ''
  const mm=Number(text)
  return mm>=5 && mm<=60 ? String(mm) : ''
}

// Fit ax² + 2bxy + cy² + dx + ey = 1 about a point inside the rim.
function ellipse(points) {
  const m = Array.from({length: 5}, () => new Float64Array(6))
  for (const [x,y] of points) {
    const v = [x*x, 2*x*y, y*y, x, y, 1]
    for (let i=0; i<5; i++) for (let j=0; j<6; j++) m[i][j] += v[i]*v[j]
  }
  for (let i=0; i<5; i++) {
    for (let k=i+1; k<5; k++) if (Math.abs(m[k][i]) > Math.abs(m[i][i])) [m[i],m[k]]=[m[k],m[i]]
    if (Math.abs(m[i][i]) < 1e-9) return
    for (let j=5; j>=i; j--) m[i][j] /= m[i][i]
    for (let k=0; k<5; k++) if (k!==i) {
      const f = m[k][i]
      for (let j=i; j<6; j++) m[k][j] -= f*m[i][j]
    }
  }
  const [a,b,c,d,e] = m.map(row=>row[5])
  const det = a*c-b*b
  if (det<=0 || a<=0) return
  const x=(b*e-c*d)/(2*det), y=(b*d-a*e)/(2*det)
  const z=2-d*x-e*y, delta=Math.hypot(a-c,2*b)
  return {x,y,rx:Math.sqrt(z/(a+c-delta)),ry:Math.sqrt(z/(a+c+delta)), angle:0.5*Math.atan2(-2*b,c-a)}
}

function residual({x,y,rx,ry,angle}, [u,v]) {
  const c=Math.cos(angle), s=Math.sin(angle)
  return Math.abs(Math.hypot(((u-x)*c+(v-y)*s)/rx,((v-y)*c-(u-x)*s)/ry)-1)*rx
}

// Coordinates use canvas units: the first sample centre lies at (0.5, 0.5).
export function findCoin({width:w,height:h,data}, x, y) {
  function sample(u,v,k) {
    const i=Math.floor(u), j=Math.floor(v), a=u-i, b=v-j, p=(i+j*w)*4+k
    return (1-b)*((1-a)*data[p]+a*data[p+4]) + b*((1-a)*data[p+4*w]+a*data[p+4*w+4])
  }
  const peaks=[], outer=[]
  for (let i=0; i<144; i++) {
    const t=i*Math.PI/72, c=Math.cos(t), s=Math.sin(t)
    const g=[]
    for (let r=7; r<=Math.min(w,h)*.46; r++) {
      const u=x-.5+r*c, v=y-.5+r*s
      if (u<2 || v<2 || u>w-4 || v>h-4) break
      let value=0
      for (let k=0; k<3; k++) {
        value += (sample(u+1.5*c,v+1.5*s,k)-sample(u-1.5*c,v-1.5*s,k))**2
      }
      g[r]=Math.sqrt(value)
    }
    let best=0, at=0
    for (let j=8; j<g.length-1; j++) {
      if (g[j]>best && g[j]>=g[j-1] && g[j]>=g[j+1]) {best=g[j]; at=j}
    }
    if (best<35) continue
    const r=at+.5*(g[at+1]-g[at-1])/(best*2-g[at-1]-g[at+1] || 1)
    peaks.push([r*c,r*s,r])
    // On two-tone coins the strongest change may be inside the border.
    // Accept a second, weaker rim only with support all around the coin.
    let edge=0
    for(let j=at+3;j<Math.min(at+Math.max(7,.18*r),g.length-1);j++){
      if(g[j]>Math.max(50,.46*best,edge?g[edge]:0) && g[j]>=g[j-1] && g[j]>=g[j+1]) edge=j
    }
    if(edge) {
      const p=edge+.5*(g[edge+1]-g[edge-1])/(2*g[edge]-g[edge-1]-g[edge+1]||1)
      outer.push([p*c,p*s,p])
    }
  }
  if (peaks.length<86) return
  if(outer.length>=90) {
    const ring=fit(outer,x,y)
    if(ring) return ring
  }
  return fit(peaks,x,y)
}

function fit(peaks,x,y) {
  const mid=peaks.map(p=>p[2]).sort((a,b)=>a-b)[peaks.length>>1]
  let good=peaks.filter(p=>Math.abs(p[2]-mid)<.31*mid)
  for (const factor of [.12,.045,.018,0]) {
    if (good.length<78) return
    const e=ellipse(good)
    if (!e || e.rx<10 || e.ry/e.rx<.78 || e.rx>mid*1.4) return
    if (!factor) return {...e,x:x+e.x,y:y+e.y}
    good=peaks.filter(p=>residual(e,p)<Math.max(.96,mid*factor))
  }
}

// Inverse of the local projection of a circle onto a tilted sensor plane.
// Preserve the photograph's orientation and undo compression along the minor axis.
export function toMillimetres(coin, diameter) {
  const c=Math.cos(coin.angle), s=Math.sin(coin.angle)
  const a=diameter/(2*coin.rx), b=diameter/(2*coin.ry)
  return (x,y)=>[x*(a*c*c+b*s*s)+y*(a-b)*s*c, y*(a*s*s+b*c*c)+x*(a-b)*s*c]
}
