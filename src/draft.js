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
export async function draft(state,photo) {
  const db=await access()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('draft',state?'readwrite':'readonly')
    const store=tx.objectStore('draft')
    let record,image
    if (state) {
      if (photo) store.put(photo,'photo')
      store.put(state,'state')
    } else {
      record=store.get('state')
      image=store.get('photo')
    }
    tx.oncomplete=()=>resolve({record:record?.result,image:image?.result})
    tx.onabort=reject
  })
}
