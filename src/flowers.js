export function random(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const tau=Math.PI*2
export function place(mask,w,seed) {
  const dice=random(seed*18409+918)
  let cells=[], sx=0,sy=0, x0=w,x1=0,y0=mask.length/w,y1=0
  for (let i=0;i<mask.length;i++) if (mask[i]) {
    const x=i%w+.5, y=(i/w|0)+.5
    cells.push([x,y])
    sx+=x; sy+=y
    x0=Math.min(x0,x); x1=Math.max(x1,x)
    y0=Math.min(y0,y); y1=Math.max(y1,y)
  }
  if (!cells.length) return []
  const centre=[sx/cells.length,sy/cells.length]
  const span=Math.max(x1-x0,y1-y0)
  const main=Math.max(12,span*.15, Math.sqrt(cells.length/Math.PI)*(1.42+dice()*.17))
  const flowers=[]
  // Place the principal bloom near the centroid, then smaller blooms on the
  // remaining islands. Each guaranteed core includes whole pixels at the rim.
  while (cells.length) {
    let best=-Infinity, at
    const size=flowers.length
    const target=size ? flowers[0] : {x:centre[0]+(dice()-.5)*main*.43,y:centre[1]+(dice()-.5)*main*.43}
    for (const p of cells) {
      const d=(target.x-p[0])**2+(target.y-p[1])**2
      if ((size ? d : -d)>best) { best=size ? d : -d; at=p }
    }
    let r=main
    let [x,y]=at
    if (size) {
      r=Math.max(7,main*(.29+.15*dice()),Math.min(main*.81,Math.sqrt(cells.length)*.84))
      // Pull the flower in so that remnants near a rim make a coherent group.
      let n=0, tx=0, ty=0
      for (const [a,b] of cells) if ((x-a)**2+(y-b)**2 < r*r) {tx+=a;ty+=b;n++}
      const dx=tx/n-x, dy=ty/n-y
      const ratio=Math.min(.94,r*.32/(Math.hypot(dx,dy)||1))
      x+=dx*ratio; y+=dy*ratio
      // Tuck an overlapping flower under its neighbour but keep its centre
      // visible when possible. Never let the anchor fall outside the core.
      for (const parent of flowers.slice(0,3)) {
        const u=x-parent.x,v=y-parent.y,d=Math.hypot(u,v)||1
        const push=Math.min(.12*r,Math.max(0,parent.r*.98+r*.25-d))
        x+=u*push/d; y+=v*push/d
      }
      const reach=(r*.30)/(Math.hypot(x-at[0],y-at[1])||1)
      if(reach<1) {x=at[0]+reach*(x-at[0]);y=at[1]+reach*(y-at[1])}
    }
    flowers.push({x,y,r,angle:dice()*tau})
    cells=cells.filter(([a,b])=>(x-a)**2+(y-b)**2 > (.69*r-1.65)**2)
  }
  return flowers
}

// All shapes are paths in photo pixels. Both preview and PDF consume these.
// 0 and 1 are petal colours, 2 the centre, 3 and 4 foliage.
export function design(flowers, style=0) {
  const paths=[]
  function shape(kind,colour,ox,oy,a,r,commands) {
    const c=r*Math.cos(a), s=r*Math.sin(a)
    const path=commands.map(([op,...p])=>{
      const points=[op]
      for(let i=0;i<p.length;i+=2) points.push(ox+c*p[i]-s*p[i+1],oy+s*p[i]+c*p[i+1])
      return points
    })
    paths.push({kind,colour,path,r})
  }
  const leaf=[['M',0,0],['C',.24,-.39,.69,-.26,1,-.09],['C',.68,.13,.42,.35,0,0]]
  // Arched stems under the flowers. Side leaves grow along the bend,
  // with a few small buds on the thinner ends.
  const [main]=flowers
  const sprig=(x,y,a,r,turn,k)=>{
    const c=Math.cos(a), s=Math.sin(a)
    shape('stem',4,x,y,a,r,[['M',0,0],['C',.55,turn, .72,0,1,-turn*.4],['C',.72,.026,.55,turn+.022,0,.024]])
    const px=(t,b)=>[x+(c*t-s*b)*r, y+(s*t+c*b)*r]
    for(const [t,b,rot,size] of [[.39,turn*.43,-1,.42],[.53,turn*.36,.71,.34],[.7,turn*.14,-.98,.28]]) {
      shape('leaf',rot<0?3:4,...px(t,b),a+rot,r*size,leaf)
    }
    shape('leaf',3,...px(.76,turn*.02),a+.22-turn,r*.39,leaf)
    if(k) {
      for(const [t,b,rad] of [[1,-turn*.4,.065],[.91,-turn*.4-.076,.045],[.96,-turn*.4+.079,.037]]) {
        disk('bud',k,...px(t,b),r*rad)
      }
    }
  }
  if(main) {
    const {x,y,r,angle}=main
    const t=-.8+.41*Math.sin(angle)
    sprig(x,y,t,r*2.05,.34,2)
    sprig(x,y,t+Math.PI,r*1.93,-.2,1)
    sprig(x,y,t+1.68,r*1.48,.27,0)
    sprig(x,y,t-1.66,r*1.86,-.23,2)
  }
  for (const [i,{x,y,r,angle}] of flowers.entries()) {
    if(i) {
      const dx=x-main.x,dy=y-main.y
      shape('stem',3,main.x,main.y,Math.atan2(dy,dx),Math.hypot(dx,dy),
        [['M',0,0],['C',.36,.16,.72,-.14,1,0],['C',.72,-.12,.36,.18,0,.025]])
    }
    const a = i ? Math.atan2(y-flowers[0].y,x-flowers[0].x) : angle
    for(const turn of [-.69,.28]) {
      const t=a+turn+.26*Math.cos(angle)
      shape('leaf',turn<0?3:4,x+.52*r*Math.cos(t),y+.52*r*Math.sin(t),t,r*(turn<0?1.26:1.08),leaf)
    }
  }
  function disk(kind,k,x,y,r) {
    const circle=[['M',1,0]]
    for (let j=0;j<4;j++) {
      const c=Math.cos(j*tau/4), s=Math.sin(j*tau/4)
      circle.push(['C',c-.5523*s,s+.5523*c,.5523*c-s,.5523*s+c,-s,c])
    }
    shape(kind,k,x,y,0,r,circle)
  }
  for (let i=flowers.length-1;i>=0;i--) {
    const {x,y,r,angle}=flowers[i]
    const colour=i%3===0?0:1, count=[7,13,5][style]
    disk('base',colour,x,y,.71*r)
    const b=[5.1,3.9,5.4][style]/count
    for(let j=0;j<count;j++) {
      const petal=[['M',.09,0],['C',.39,-b*.49,1.02,-b,1,0],['C',1.01,b*.93,.39,b*.54,.09,0]]
      if(style===2) {petal[1][3]=1.23;petal[1][5]=.92;petal[2][1]=1.26}
      shape('petal',colour,x,y,angle+j*tau/count,r*(1+.075*Math.sin(j*3.1+angle)),petal)
    }
    disk('heart',2,x,y,r*[.235,.32,.18][style])
  }
  return paths
}
export function fill(ctx, shape, colour) {
  ctx.beginPath()
  for (const [op,...v] of shape.path) {
    if (op==='M') ctx.moveTo(...v)
    else ctx.bezierCurveTo(...v)
  }
  ctx.closePath()
  ctx.fillStyle=colour
  ctx.fill()
}
