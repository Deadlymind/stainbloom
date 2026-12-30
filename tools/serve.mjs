import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',webp:'image/webp',png:'image/png',webmanifest:'application/manifest+json',jpg:'image/jpeg'}
const root=new URL('../',import.meta.url)
const server=createServer(async(req,res)=>{
  const name=req.url.split('?')[0].slice(1)||'index.html'
  const type=types[name.split('.').at(-1)]
  try {
    if (!type || !/^(?:(src|test)\/)?[\w-]+\.\w+$/.test(name)) throw Error()
    const body=await readFile(new URL(name,root))
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache'})
    res.end(body)
  } catch {
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'})
    res.end(await readFile(new URL('404.html',root)).catch(()=>undefined))
  }
})
server.listen(4407,'127.0.0.1',()=>console.log('StainBloom  http://127.0.0.1:4407'))
