// Observe the next save without delaying it. A project should become editable
// only after IndexedDB finishes the write or the app reports a storage error.
export function watchImport() {
  const transact=IDBDatabase.prototype.transaction
  IDBDatabase.prototype.transaction=function(...args){
    const tx=transact.apply(this,args)
    if(this.name==='stainbloom' && tx.mode==='readwrite'){
      IDBDatabase.prototype.transaction=transact
      tx.addEventListener('complete',()=>{
        window.atCommit={
          paper:document.getElementById('paper').value,
          mirror:document.getElementById('mirror').checked
        }
      })
    }
    return tx
  }
}

export async function storedProject(){
  const {record,image,revision}=await (await import(location.origin+'/src/draft.js')).draft()
  return {revision,paper:record.paper,style:record.style,mirror:record.mirror,hole:record.hole,
    pixels:image.width*image.height,mask:record.mask.length}
}
