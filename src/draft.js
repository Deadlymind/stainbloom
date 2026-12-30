let connection
function access() {
  if (!connection) connection=new Promise((resolve,reject)=>{
    const open=indexedDB.open('stainbloom',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('draft')
    open.onsuccess=()=>resolve(open.result)
    open.onerror=reject
    open.onblocked=reject
  })
  return connection
}
export async function draft(state,photo,guard) {
  const db=await access()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('draft',state?'readwrite':'readonly')
    const store=tx.objectStore('draft')
    let record,image,revision,conflict=false
    if (state) {
      const write=()=>{
        // The pixels never change in place. Compare inside the transaction,
        // after any earlier replacement has committed or aborted.
        if (photo && photo!==guard?.photo) store.put(photo,'photo')
        store.put(state,'state')
      }
      if(guard) {
        // A second tab must never attach its mask to a newer photo.
        const snapshot=structuredClone(state)
        const current=store.get('revision')
        current.onsuccess=()=>{
          if(guard.revision!==current.result) {conflict=true;tx.abort();return}
          state=snapshot
          write()
          revision=(current.result??0)+1
          store.put(revision,'revision')
        }
      } else write()
    } else {
      record=store.get('state')
      image=store.get('photo')
      revision=store.get('revision')
    }
    tx.oncomplete=()=>{
      if(guard) {
        guard.revision=revision
        guard.photo=photo
      }
      resolve({record:record?.result,image:image?.result,revision:revision?.result})
    }
    tx.onabort=()=>reject(Error(conflict?'conflict':'storage'))
  })
}
