// Limit decode size before handing untrusted image bytes to a decoder.
function dimensions(bytes) {
  const be=(i,n=2)=>n===4?bytes.getUint32(i):bytes.getUint16(i)
  const le=(i,n=2)=>n===4?bytes.getUint32(i,true):bytes.getUint16(i,true)
  if (be(0,4)===0x89504e47 && be(4,4)===0x0d0a1a0a && be(12,4)===0x49484452) return [be(16,4),be(20,4)]
  if (be(0,4)===0x52494646 && be(8,4)===0x57454250) {
    if (be(12,4)===0x56503858) return [1+(le(24,4)&0xffffff),1+(le(27,4)&0xffffff)]
    if (be(12,4)===0x5650384c) return [1+(le(21)&0x3fff),1+((le(21,4)>>>14)&0x3fff)]
    if (be(12,4)===0x56503820) return [le(26)&0x3fff,le(28)&0x3fff]
  }
  if (be(0)===0xffd8) {
    let j=2
    while (j+9<bytes.byteLength && bytes.getUint8(j)===255) {
      const k=bytes.getUint8(j+1)
      if (k===255) {j++; continue}
      if (k>=192 && k<=195) return [be(j+7),be(j+5)]
      j+=2+be(j+2)
    }
  }
  throw Error('invalid')
}

export function resize(source) {
  const w=source.videoWidth||source.naturalWidth, h=source.videoHeight||source.naturalHeight
  if (!w || !h || Math.max(w,h)>16000 || w*h>40e6) throw Error('huge')
  const k=Math.min(1280/Math.max(w,h),1)
  const c=document.createElement('canvas')
  c.width=Math.round(w*k);c.height=Math.round(h*k)
  if(Math.min(c.width,c.height)<96) throw Error('invalid')
  const ctx=c.getContext('2d')
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,c.width,c.height)
  ctx.drawImage(source,0,0,c.width,c.height)
  return ctx.getImageData(0,0,c.width,c.height)
}

export async function loadFile(file) {
  if (file.size>20e6) throw Error('huge')
  let w,h
  try { [w,h]=dimensions(new DataView(await file.slice(0,1024*1024).arrayBuffer())) }
  catch {throw Error('invalid')}
  if (!w || !h || Math.max(w,h)>16000 || w*h>40e6) throw Error('huge')
  const url=URL.createObjectURL(file)
  try {
    const photo=new Image()
    photo.src=url
    await photo.decode()
    return resize(photo)
  } finally {URL.revokeObjectURL(url)}
}

// Flood from the seed through nearby colours. A box average reduces cloth noise.
export function select(image,u,v) {
  const {data,width:w,height:h}=image
  const n=w*h, smooth=new Uint8Array(n*3)
  const r=Math.max(1,Math.round(Math.min(w,h)/280))
  const stride=w+1, integral=new Uint32Array((h+1)*stride)
  for(let channel=0;channel<3;channel++) {
    for(let y=0;y<h;y++) {
      let sum=0
      for(let x=0;x<w;x++) {
        sum+=data[4*(y*w+x)+channel]
        integral[(y+1)*stride+x+1]=sum+integral[y*stride+x+1]
      }
    }
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const l=Math.max(x-r,0), t=Math.max(y-r,0), b=Math.min(y+r+1,h), a=Math.min(x+r+1,w)
      const sum=integral[b*stride+a]-integral[t*stride+a]-integral[b*stride+l]+integral[t*stride+l]
      smooth[(y*w+x)*3+channel]=sum/((a-l)*(b-t))
    }
  }
  const first=(v|0)*w+(u|0)
  const queue=new Int32Array(n), seen=new Uint8Array(n)
  queue[0]=first; seen[first]=1
  let used=1
  function append(i) {
    if (seen[i]) return
    seen[i]=1
    let d=0
    for(let k=0;k<3;k++) d+=(smooth[i*3+k]-smooth[first*3+k])**2
    if(d<55*55) queue[used++]=i
  }
  for(let i=0;i<used;i++) {
    if (used>n*.3) return
    const k=queue[i]
    if(k>=w) append(k-w)
    if(k<n-w) append(k+w)
    if(k%w) append(k-1)
    if(k%w!==w-1) append(k+1)
  }
  return queue.subarray(0,used)
}
