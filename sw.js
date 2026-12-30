const cache='stainbloom-v2'
const files=['./','./index.html','./404.html','./icon.svg','./style.css','./preview.webp',
  ...['art','coin','draft','en','flowers','main','pdf','photo'].map(name=>'./src/'+name+'.js')]
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys()) if(name.startsWith('stainbloom-') && name!==cache) await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET' || new URL(e.request.url).origin!==self.location.origin) return
  e.respondWith((async()=>{
    const store=await caches.open(cache)
    const local=await store.match(e.request,{ignoreSearch:true})
    if(local) return local
    try {return await fetch(e.request)}
    catch {return (await store.match('./404.html'))||Response.error()}
  })())
})
