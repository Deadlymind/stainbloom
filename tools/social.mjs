// Run in a browser with a local preview image. Preview packers can supply
// the language and its complete heading without changing the composition.
export async function social(name,description,language='en') {
  const image=new Image()
  image.src='/preview.webp'
  await image.decode()
  const c=document.createElement('canvas')
  c.width=1200;c.height=630
  const p=c.getContext('2d')
  p.fillStyle='#fbf9f3'
  p.fillRect(0,0,1200,630)
  p.drawImage(image,image.width*.07,0,image.width*.85,image.height,510,0,690,630)
  const flower=new Image()
  flower.src='/icon.svg'
  await flower.decode()
  p.drawImage(flower,43,127,83,83)
  p.fillStyle='#242821'
  p.font='bold 76px Georgia,serif'
  p.fillText(name,45,290,425)
  p.strokeStyle='#bc3624'
  p.lineWidth=3
  p.setLineDash([11,8])
  p.beginPath();p.moveTo(48,332);p.lineTo(457,332);p.stroke()
  const rtl=['ar','ur'].includes(language)
  p.direction=rtl?'rtl':'ltr'
  p.textAlign=rtl?'right':'left'
  p.fillStyle='#413b35'
  const font=({hi:'Nirmala UI',bn:'Nirmala UI',ar:'Tahoma',ur:'Tahoma',ja:'Meiryo',zh:'Microsoft YaHei',ko:'Malgun Gothic'})[language]||'Segoe UI'
  const words=[...new Intl.Segmenter(language,{granularity:'word'}).segment(description)]
  let lines,size
  for(size=38;size>=27;size--){
    p.font=size+'px "'+font+'",system-ui,sans-serif'
    lines=['']
    for(const {segment} of words) {
      if(p.measureText(lines.at(-1)+segment).width>414 && !/^[.。،,?!।]+$/.test(segment)) lines.push(segment.trimStart())
      else lines[lines.length-1]+=segment
    }
    if(lines.length<=3 && lines.every(s=>p.measureText(s.trim()).width<=420))break
  }
  if(size<27) throw Error('Caption does not fit')
  lines.forEach((line,i)=>p.fillText(line.trim(),rtl?461:46,402+size*1.43*i,420))
  return c.toDataURL('image/jpeg',.94)
}
