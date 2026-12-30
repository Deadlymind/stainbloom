import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium,firefox,webkit} from 'playwright'
import {audit} from './pseudo.js'
import {storageChecks} from './storage.mjs'

const base='http://127.0.0.1:4407/'
// The public static server deliberately excludes tests from its routes.
const modules={}
for(const test of ['proof','features','regress']){
  const source=(await readFile(new URL(test+'.js',import.meta.url),'utf8')).replaceAll('../src/',base+'src/')
  modules[test]='data:text/javascript;base64,'+Buffer.from(source).toString('base64')
}
const child=spawn(process.execPath,['tools/serve.mjs'],{stdio:'inherit'})
try {
  for (let i=0;i<70;i++) {
    if (await fetch(base).then(response=>response.ok).catch(()=>false)) break
    await delay(100)
  }
  for (const engine of [chromium,firefox,webkit]) {
    const browser=await engine.launch()
    try {
      if(engine===chromium) {
        const tab=await browser.newPage()
        const errors=[]
        tab.on('pageerror',e=>errors.push(String(e)))
        const invoke=(test,fn)=>tab.evaluate(async ([src,name])=>(await import(src))[name](),[modules[test],fn])
        await tab.goto(base)
        console.log('Proof',await invoke('proof','proof'))
        const flags=await invoke('features','features')
        console.log('New features',flags)
        assert.ok(Object.values(flags).every(Boolean))
        const run=fn=>invoke('regress',fn)
        for(const width of [390,320]) {
          await tab.setViewportSize({width,height:660})
          const ready=async()=>{
            await tab.reload()
            await tab.waitForFunction(()=>document.querySelector('#view')?.dataset.mode)
          }
          await ready()
          assert.ok(await run('firstPaint'))
          const checks=await run('controls')
          console.log('Review',width,checks)
          assert.deepEqual(checks.small,[])
          assert.ok(checks.large && checks.undo && checks.camera)
          await ready()
          assert.ok(await run('clipped'))
          await ready()
          assert.ok(await run('recovered'))
          await tab.click('#reset')
          await tab.waitForFunction(()=>document.querySelector('#view').dataset.mode==='design')
          await tab.evaluate(async()=>{await (await import('/src/draft.js')).draft()})
        }
        for(const look of ['classic','new']) {
          await tab.goto(base+'?pseudo=1&look='+look)
          await tab.waitForFunction(()=>document.querySelector('#view')?.dataset.mode==='design')
          assert.deepEqual(await tab.evaluate(audit),[])
          await tab.goto(base+'404.html?pseudo=1&look='+look)
          await tab.waitForFunction(()=>document.title.startsWith('⟦'))
          assert.deepEqual(await tab.evaluate(audit),[])
        }
        for(const [look,width,height] of [['classic',390,844],['new',360,740]]){
          await tab.setViewportSize({width,height})
          await tab.goto(base+'?lang=ja&look='+look)
          await tab.waitForFunction(()=>document.querySelector('#view')?.dataset.mode)
          const checks=await tab.evaluate(storageChecks)
          console.log('Draft retry, undo and Japanese help target',look,width,checks)
          assert(Object.values(checks).every(Boolean))
          await tab.reload()
          await tab.waitForFunction(()=>document.querySelector('#view')?.dataset.mode)
          assert.equal(await tab.getAttribute('#view','data-mode'),'design')
          assert(await tab.isChecked('#mirror'))
          assert(await tab.isHidden('#error'))
        }
        await tab.setViewportSize({width:320,height:568})
        await tab.goto(base+'?lang=en&look=new')
        await tab.waitForFunction(()=>document.querySelector('#view')?.dataset.mode)
        assert(await run('enlargedTitle'))
        assert.deepEqual(errors,[])
        await tab.close()
        const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
        for(const look of ['classic','new']){
          await plain.goto(base+'?look='+look)
          assert(await plain.isVisible('#preview'))
          assert(await plain.isVisible('noscript'))
          assert(await plain.isVisible('[data-switch] span'))
          assert.equal(await plain.locator('button:visible,select:visible').count(),0)
        }
        await plain.close()
      }
      const screens=[[390,844],[360,740],[1440,900],[1024,768],[390,660],[320,568],[844,390]]
      for(const [width,height] of screens) for(const look of ['classic','new']) {
        console.log(engine.name(),width,height,look)
        const mobile=width<=390 || height===390
        const page=await browser.newPage({viewport:{width,height},hasTouch:mobile})
        const failures=[]
        page.on('pageerror',e=>failures.push(String(e)))
        page.on('console',message=>{if(message.type()==='error') failures.push(message.text())})
        page.setDefaultTimeout(12000)
        await page.goto(base+'?look='+look)
        await page.waitForFunction(()=>document.querySelector('#dimensions')?.textContent)
        assert.equal(await page.evaluate(()=>document.documentElement.dataset.look||'classic'),look)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        const activate=async selector=>mobile?page.tap(selector):page.click(selector)
        await activate('#compare')
        assert.match(await page.innerText('#compare'),/Show embroidery/)
        await activate('#compare')
        await activate('#shuffle')
        await page.setInputFiles('#file',{name:'wrong.jpg',mimeType:'image/jpeg',buffer:Buffer.from('hello')})
        await page.waitForSelector('#error')
        assert.match(await page.innerText('#error'),/JPEG/)
        const photo=await page.evaluate(()=>{
          const c=document.createElement('canvas')
          c.width=800; c.height=600
          const p=c.getContext('2d')
          p.fillStyle='#c9dcdd';p.fillRect(0,0,800,600)
          p.fillStyle='#413421';p.beginPath();p.arc(200,300,72,0,Math.PI*2);p.fill()
          p.fillStyle='#913329';p.beginPath();p.ellipse(450,300,62,45,.4,0,Math.PI*2);p.fill()
          return c.toDataURL().split(',')[1]
        })
        await page.setInputFiles('#file',{name:'cloth.png',mimeType:'image/png',buffer:Buffer.from(photo,'base64')})
        await page.waitForSelector('#coinPanel')
        await activate('#next')
        await page.waitForSelector('#error')
        await page.waitForFunction(()=>{
          const warning=document.getElementById('error').getBoundingClientRect()
          return warning.top>=0 && warning.bottom<=innerHeight
        })
        const mark=async x=>{
          await page.locator('#view').scrollIntoViewIfNeeded()
          const b=await page.locator('#view').boundingBox()
          const px=b.x+b.width*x, py=b.y+b.height*.5
          if(mobile) await page.touchscreen.tap(px,py)
          else await page.mouse.click(px,py)
        }
        await mark(.25)
        assert.ok(Math.abs(Number(await page.inputValue('#width'))-144)<4)
        if(engine===chromium && width===390 && height===844){
          for(const [raw,expected] of [['5,5','5.5'],['26,5','26.5'],['24.'+'0'.repeat(40),'24'],['٢٥٫٢٥','25.25']]){
            await page.fill('#diameter','')
            await page.focus('#diameter')
            await page.keyboard.insertText(raw)
            await activate('#next')
            const record=await page.evaluate(async()=>{
              const {record:{diameter,mode}}=await (await import('/src/draft.js')).draft()
              return {diameter,mode}
            })
            assert.equal(record.diameter,expected)
            assert.equal(record.mode,'stain')
            await activate('#goCoin')
          }
        }
        await page.fill('#diameter','24')
        await activate('#next')
        assert(await page.evaluate(()=>{
          const photo=document.querySelector('#view').getBoundingClientRect()
          return [...document.querySelectorAll('#kind,.zoom')].every(el=>{
            const b=el.getBoundingClientRect()
            return b.top>=photo.bottom || b.bottom<=photo.top
          })
        }),'All edges of the uploaded photo must be reachable')
        await activate('#make')
        await page.waitForSelector('#error')
        await mark(.5625)
        await activate('#add')
        await page.focus('#view')
        await page.keyboard.press('Shift+ArrowRight')
        await page.keyboard.press('Space')
        await activate('#undo')
        await activate('#make')
        await page.waitForSelector('#designPanel')
        await activate('#styles button:nth-child(2)')
        await activate('#palettes button:nth-child(2)')
        await page.selectOption('#paper','Letter')
        const download=page.waitForEvent('download')
        await activate('#download')
        const file=await download
        assert.equal(file.suggestedFilename(),'StainBloom-Letter.pdf')
        const data=await readFile(await file.path(),'ascii')
        assert.match(data,/^%PDF-1.4/)
        assert.match(data,/\/MediaBox \[0 0 612 792\]/)
        assert.match(data,/French knots/)
        assert.match(data,/#42498B/)
        assert.ok(data.length>1000)
        await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
        await page.reload()
        await page.waitForFunction(()=>document.querySelector('#dimensions')?.textContent)
        assert.equal(await page.inputValue('#paper'),'Letter')
        assert.equal(await page.innerText('#kind'),'Your photo')
        if(engine===chromium) {
          await page.context().setOffline(true)
          await page.reload()
          await page.waitForFunction(()=>document.querySelector('#dimensions')?.textContent)
          assert.equal(await page.evaluate(()=>document.documentElement.dataset.look||'classic'),look)
          await activate('#shuffle')
        }
        assert.deepEqual(failures,[])
        await page.close()
      }
    } finally {await browser.close()}
  }
} finally {child.kill()}
