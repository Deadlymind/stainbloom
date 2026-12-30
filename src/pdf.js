import {toMillimetres} from './coin.js'
const unit=72/25.4
const pt=n=>+(unit*n).toFixed(6)
const rgb=(hex,fade=0)=>[1,3,5].map(i=>(fade+(1-fade)*parseInt(hex.slice(i,i+2),16)/255).toFixed(4)).join(' ')
const escape=t=>t.replace(/[\\()]/g,'\\$&')

// Let the browser shape joined and non-Latin glyphs together. Only the
// captions are raster images. All paths and the scale stay in PDF points.
function captionImage(caption,size,limit) {
  const ratio=300/72
  const canvas=document.createElement('canvas')
  const p=canvas.getContext('2d')
  const rtl=document.dir==='rtl'
  const font=size*ratio+'px '+getComputedStyle(document.body).fontFamily
  canvas.lang=document.documentElement.lang
  p.font=font
  canvas.width=Math.ceil(Math.min(limit*ratio,p.measureText(caption).width+10))
  canvas.height=Math.ceil(size*ratio*1.65)
  p.fillStyle='white'
  p.fillRect(0,0,canvas.width,canvas.height)
  p.font=font
  p.fillStyle='#111411'
  p.direction=rtl?'rtl':'ltr'
  p.textAlign='start'
  const height=p.measureText(caption)
  const baseline=(canvas.height+height.actualBoundingBoxAscent-height.actualBoundingBoxDescent)/2
  p.fillText(caption,rtl?canvas.width-5:5,baseline,canvas.width-10)
  const data=atob(canvas.toDataURL('image/jpeg',.98).split(',')[1])
  const hex=Array.from(data,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')+'>'
  const object='<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+
    ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length '+hex.length+' >>\nstream\n'+hex+'\nendstream'
  return {object,w:canvas.width/ratio,h:canvas.height/ratio}
}

// A compact ASCII PDF with uncompressed vector paths. All dimensions outside
// the serializer use millimetres. The calibration stroke has flat end caps.
export function pdf(paths,coin,diameter,paper,colours,labels=[],{mirror=false,patch,shopping=[],sheet}={}) {
  const [w,h]=paper==='A4'?[210,297]:[215.9,279.4]
  const map=toMillimetres(coin,diameter)
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  const shapes=paths.map(({path,colour})=>{
    const outline=path.map(([op,...v])=>{
      const line=[]
      for(let i=0;i<v.length;i+=2) {
        const [x,y]=map(v[i],v[i+1])
        left=Math.min(left,x); right=Math.max(right,x)
        top=Math.min(top,y); bottom=Math.max(bottom,y)
        line.push(pt(x),pt(-y))
      }
      return line.join(' ')+(op==='M'?' m':' c')
    })
    return rgb(colours[colour],.65)+' rg\n'+outline.join('\n')+'\nh B'
  }).join('\n')
  if(patch) {
    left=Math.min(left,patch.left); right=Math.max(right,patch.left+patch.w)
    top=Math.min(top,patch.top); bottom=Math.max(bottom,patch.top+patch.h)
  }
  const aw=w-30, ah=h-96
  const cols=Math.max(1,Math.ceil((right-left)/aw)), rows=Math.max(1,Math.ceil((bottom-top)/ah))
  if (!Number.isFinite(rows*cols) || rows*cols>16 || !shapes) throw new RangeError('size')
  const pages=[], images=new Map()
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const dx=w/2+(mirror?1:-1)*(left+right)/2+aw*((cols-1)/2-i)
    const dy=h-23-ah/2+(top+bottom)/2+ah*(j-(rows-1)/2)
    let commands='0 J 0.7 w 0 G\n'+pt(15)+' '+pt(15)+' m '+pt(65)+' '+pt(15)+' l S\n'
    commands+='q '+[15,73,aw,ah].map(pt).join(' ')+' re W n\n'
    commands+=(mirror?'-1':'1')+' 0 0 1 '+pt(dx)+' '+pt(dy)+' cm\n0.19 0.15 0.16 RG 0.46 w 1 j\n'+shapes+'\n'
    if(patch) commands+='0.8 w [4 2] 0 d '+[patch.left,-patch.top-patch.h,patch.w,patch.h].map(pt).join(' ')+' re S\n'
    commands+='Q\n'
    if (cols*rows>1) commands+='0.25 w [2 3] 0 d '+[15,73,aw,ah].map(pt).join(' ')+' re S\n'
    function text(x,y,size,caption,width=w-x-15) {
      if(/[^\x20-\x7e]/.test(caption) || (typeof document!=='undefined' && document.documentElement.lang!=='en' &&
         !/^#[0-9A-F]{6}$/.test(caption) && caption!==labels[0])) {
        const key=[size,width,caption].join('|')
        if(!images.has(key)) images.set(key,{name:'L'+images.size,...captionImage(caption,size,pt(width))})
        const image=images.get(key)
        const start=document.dir==='rtl'?pt(x+width)-image.w:pt(x)
        commands+='q '+image.w+' 0 0 '+image.h+' '+start+' '+(pt(y)-size*.53)+' cm /'+image.name+' Do Q\n'
        return
      }
      commands+='0 g BT /F '+size+' Tf '+pt(x)+' '+pt(y)+' Td ('+escape(caption)+') Tj ET\n'
    }
    if(labels.length) {
      text(15,h-16,18,labels[0],75)
      text(96,h-16,10,sheet?sheet(paper,rows*cols,i+1,j+1):paper)
      for(let k=0;k<5;k++) {
        commands+=rgb(colours[k])+' rg '+[15,62-7*k,7,4].map(pt).join(' ')+' re f\n'
        text(26,62-7*k,10,colours[k].toUpperCase())
        if(shopping[k]) text(47,62-7*k,10,shopping[k],19)
        text(67,62-7*k,9,labels[k+1])
      }
      text(15,22.5,9,labels[6])
      text(70,14,10,labels[7])
      if(labels[8]) text(15,69,9,labels[8])
      if(labels[9]) text(15,28.25,9,labels[9])
    }
    pages.push(commands)
  }
  const objects=['<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(4+2*i)+' 0 R').join(' ')+'] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
  const resources=Array.from(images.values(),(image,i)=>'/'+image.name+' '+(4+2*pages.length+i)+' 0 R').join(' ')
  for (const stream of pages) {
    objects.push('<< /Type /Page /MediaBox [0 0 '+pt(w)+' '+pt(h)+'] /Parent 2 0 R /Resources << /Font << /F 3 0 R >> /XObject << '+resources+' >> >> /Contents '+(objects.length+2)+' 0 R >>')
    objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream')
  }
  for(const image of images.values()) objects.push(image.object)
  let file='%PDF-1.4\n', refs='0000000000 65535 f \n'
  objects.forEach((obj,i)=>{
    refs+=String(file.length).padStart(10,'0')+' 00000 n \n'
    file+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'
  })
  const n=objects.length+1
  return file+'xref\n0 '+n+'\n'+refs+'trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+file.length+'\n%%EOF\n'
}
