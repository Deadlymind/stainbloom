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
  p.direction=['ar','ur'].includes(language)?'rtl':'ltr'
  p.fillStyle='#413b35'
  p.font='38px system-ui'
  const words=new Intl.Segmenter(language,{granularity:'word'}).segment(description)
  let line='', y=402
  const lineOut=()=>{p.fillText(line,p.direction==='rtl'?461:46,y,420);y+=52}
  for(const {segment} of words) {
    if(p.measureText(line+segment).width>414 && line) {lineOut();line=''}
    line+=segment
  }
  if(line) lineOut()
  return c.toDataURL('image/jpeg',.94)
}
