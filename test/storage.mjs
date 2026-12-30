// Run in the app with Japanese selected at phone width. Use a marked project
// whose dimensions and pixels differ from those of the built-in example.
export async function storageChecks(){
  const {draft}=await import(location.origin+'/src/draft.js')
  const {pack}=await import(location.origin+'/src/work.js')
  const $=id=>document.getElementById(id)
  const checks={}
  await document.fonts.ready
  const help=$('how').getBoundingClientRect()
  checks.help=document.documentElement.lang==='ja' && help.width>=44 && help.height>=44

  const image=new ImageData(600,400)
  image.data.fill(213)
  const mask=new Uint8Array(600*400)
  for(let y=190;y<220;y++)mask.fill(1,y*600+290,y*600+330)
  const state={mask,mode:'design',style:4,mirror:true,hole:true,paper:'Letter',seed:7,
    colours:['#3c5742','#2c3544','#c55029','#4e504e','#c63b90'],diameter:'20',
    coin:{x:130,y:184,rx:65,ry:61,angle:.25}}
  const file=new File([pack(image,state)],'shirt.stainbloom')
  const shirt=async()=>{
    const data=new DataTransfer()
    data.items.add(file)
    $('project').files=data.files
    await $('project').onchange()
    return draft()
  }
  const matchesShirt=({record,image:stored})=>!record.example && record.style===4 &&
    record.mirror && record.hole && record.paper==='Letter' &&
    stored.width===600 && stored.height===400 && stored.data.every((v,i)=>v===image.data[i]) &&
    record.mask.length===mask.length && record.mask.every((v,i)=>v===mask[i])
  const matchesExample=({record,image})=>record.example && record.mirror &&
    image.width===1160 && image.height===900 && record.mask.length===image.width*image.height &&
    record.mask.some(Boolean) && $('saveError').hidden
  checks.loaded=matchesShirt(await shirt())
  $('reset').click()
  $('reset').click()
  $('restore').click()
  checks.doubleClear=matchesShirt(await draft())

  for(const immediate of [false,true]){
    const before=await shirt()
    const original=IDBObjectStore.prototype.put
    let aborted=false
    try {
      IDBObjectStore.prototype.put=function(value,key){
        const request=original.call(this,value,key)
        if(key==='photo' && this.name==='draft'){
          IDBObjectStore.prototype.put=original
          request.onsuccess=()=>{aborted=true;this.transaction.abort()}
        }
        return request
      }
      $('reset').click()
      if(!immediate){
        const failed=await draft()
        checks.abort=aborted && !$('saveError').hidden && failed.revision===before.revision && matchesShirt(failed)
      }
      $('mirror').click()
      const saved=await draft()
      checks[immediate?'queuedRetry':'retry']=aborted && saved.revision===before.revision+1 && matchesExample(saved)
    } finally {IDBObjectStore.prototype.put=original}
  }
  return checks
}
