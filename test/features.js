import {design,place,fill} from '../src/flowers.js'
import {pdf} from '../src/pdf.js'
const palette=['#281e64','#546543','#fab612','#904252','#042158']
const coin={x:156,y:80,rx:25,ry:25,angle:0}
const marks=new Uint8Array(240*200)
for(let j=80;j<120;j++) marks.fill(1,240*j+90,240*j+150)
const motifs=place(marks,240,3)
export async function features(){
  const checks={}
  const paths=design(motifs,0)
  const mirror=pdf(paths,coin,25,'Letter',palette,[],{mirror:true})
  checks.mirror=/\n-1 0 0 1 [^\n]+ cm\n/.test(mirror)
  const all=new Set()
  const c=document.createElement('canvas')
  c.width=240;c.height=200
  const p=c.getContext('2d',{willReadFrequently:true})
  for(let i=0;i<7;i++) {
    const shapes=design(motifs,i)
    p.clearRect(0,0,240,200)
    for(const shape of shapes) fill(p,shape,palette[shape.colour])
    const pixels=p.getImageData(0,0,240,200).data
    checks['style'+i]=marks.every((v,j)=>!v||pixels[j*4+3]===255) && shapes.every(s=>Number.isFinite(s.r))
    all.add(c.toDataURL())
  }
  checks.different=all.size===7
  checks.list=false;checks.patch=false;checks.file=false
  if(!document.querySelector('#shop')) return checks
  const {patchFor,lengths}=await import('../src/supplies.js')
  const {pack,unpack}=await import('../src/work.js')
  const patch=patchFor(marks,240,coin,25)
  const file=pdf(paths,coin,25,'A4',palette,[],{patch})
  checks.patch=patch.w===40 && patch.h===30 && file.includes('[4 2] 0 d') &&
    file.includes('113.385827 85.03937 re S')
  const square={path:[['M',0,0],['C',0,0,0,200,0,200],['C',0,200,200,200,200,200],
    ['C',200,200,200,0,200,0],['C',200,0,0,0,0,0]]}
  const amounts=lengths([{...square,colour:0},{...square,colour:1}],coin,25)
  checks.list=amounts[0]===0 && Math.abs(amounts[1]-21)<.2
  const state={mask:marks,coin,mode:'design',paper:'Letter',diameter:'25',seed:7,colours:palette,style:5,mirror:true,hole:true}
  const photo=p.getImageData(0,0,240,200)
  const data=pack(photo,state)
  const read=await unpack(data)
  const padded='24.'+'0'.repeat(40)
  const legacy=new Blob([JSON.stringify({v:1,w:240,h:200,settings:{...state,mask:undefined,diameter:padded}})+'\n',photo.data,marks])
  checks.diameter=(await unpack(legacy)).state.diameter==='24' &&
    (await unpack(pack(photo,{...state,diameter:padded}))).state.diameter==='24'
  let bad=0
  for(const broken of [data.slice(0,-2),new Blob(['hello']),pack(photo,{...state,style:8}),pack(photo,{...state,coin:{...coin,rx:0}})]){
    try {await unpack(broken)} catch {bad++}
  }
  checks.file=bad===4 && read.state.hole && read.state.mirror && read.state.style===5 && read.state.seed===7 &&
    read.state.mask.every((v,i)=>v===marks[i]) && read.image.data.every((v,i)=>v===photo.data[i])
  return checks
}
