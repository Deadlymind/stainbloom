// Against the packed site and the same Caddy routes as production.
import {chromium} from 'playwright'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {languages,loadPack} from '../tools/packs.mjs'
const origin='https://stainbloom.deadlymind.com/'
const browser=await chromium.launch({args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']})
const records=[]
const layoutFailures=[]

async function layout() {
  await document.fonts.ready
  const root=document.documentElement,problems=[]
  const label=el=>el.id||el.getAttribute('aria-label')||el.className||el.localName
  const selector='button,a,input,select,h1,h2,h3,p,li,summary,.option,dialog[open],.print,nav'
  const nodes=[...document.querySelectorAll(selector)].filter(el=>el.offsetWidth)
  const words=new Intl.Segmenter(root.lang,{granularity:'word'})
  for(const el of nodes) {
    if(el.clientWidth && el.scrollWidth>el.clientWidth+3)problems.push([label(el),'overflow',el.scrollWidth,el.clientWidth])
    if(!el.matches('button,a,summary,h1,h2')||['zh','ko','ja'].includes(root.lang))continue
    const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
    for(let node=walk.nextNode();node;node=walk.nextNode()) {
      for(const {isWordLike,segment,index} of words.segment(node.textContent)){
        if(!isWordLike || segment.length<3) continue
        const range=document.createRange()
        range.setStart(node,index)
        range.setEnd(node,index+segment.length)
        const rects=Array.from(range.getClientRects())
        if(rects.some(r=>Math.abs(r.top-rects[0].top)>5))
          problems.push([label(el),'split',segment,el.offsetWidth,el.offsetHeight])
      }
    }
  }
  for(const row of document.querySelectorAll('nav,.imports,.choices,.files,.actions,.print,.seg,#styles,#palettes,.frame')) {
    const areas=[...row.children].filter(el=>el.offsetWidth && (row.className!=='frame'||el.matches('button,.zoom,#kind')))
    for(let i=0;i<areas.length;i++)for(let j=0;j<i;j++){
      const a=areas[i].getBoundingClientRect(),b=areas[j].getBoundingClientRect()
      if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+2&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+2)
        problems.push([label(row),'overlap',label(areas[i]),label(areas[j])])
    }
  }
  const heading=getComputedStyle(document.getElementById('heading')),body=getComputedStyle(document.body)
  return {lang:root.lang,dir:root.dir,width:innerWidth,height:innerHeight,content:root.scrollWidth,
    body:[body.fontFamily,body.fontSize,body.fontWeight],heading:[heading.fontFamily,heading.fontSize,heading.fontWeight],
    controls:nodes.length,canvas:getComputedStyle(document.querySelector('#view')).direction,problems}
}

async function verifyFile(page,paper,words,folder,lang) {
  await page.selectOption('#paper',paper)
  await page.evaluate(()=>{
    const fill=CanvasRenderingContext2D.prototype.fillText
    window.captions=[]
    CanvasRenderingContext2D.prototype.fillText=function(text,...rest){
      window.captions.push(text)
      fill.call(this,text,...rest)
    }
    window.restoreText=()=>{CanvasRenderingContext2D.prototype.fillText=fill}
  })
  const [save]=await Promise.all([page.waitForEvent('download'),page.click('#download')])
  const data=await readFile(await save.path(),'ascii')
  await writeFile(folder+'/'+lang+'-'+paper+'.pdf',data,'ascii')
  assert.equal(save.suggestedFilename(),words.pdfName.replace('{paper}',paper))
  const captions=await page.evaluate(()=>{window.restoreText();return window.captions})
  for(const text of [words.mirror,...Array.from({length:7},(_,i)=>words['stitch'+(i+1)])])assert(captions.includes(text),text)
  assert(data.startsWith('%PDF-1.4') && data.includes('-1 0 0 1 ') && data.includes('[4 2] 0 d'))
  assert(data.includes(paper==='Letter'?'/MediaBox [0 0 612 792]':'/MediaBox [0 0 595.275591 841.889764]'))
  const lines=[...data.matchAll(/0 J 0\.7 w 0 G\n([\d.]+) ([\d.]+) m ([\d.]+) ([\d.]+) l S/g)]
  assert.equal(lines.length,+data.match(/\/Count (\d+)/)[1])
  for(const [,x,y,u,v] of lines)assert(Math.abs(Math.hypot(u-x,v-y)*25.4/72-50)<1e-6)
  const images=[...data.matchAll(/\/Subtype \/Image \/Width (\d+) \/Height (\d+) [^\n]+\nstream\n([0-9a-f]+)>\nendstream/g)]
  assert(images.length>=10)
  const sampled=await page.evaluate(async files=>{
    const result=[]
    for(const file of files) {
      const image=new Image()
      image.src='data:image/jpeg;base64,'+file
      await image.decode()
      const c=document.createElement('canvas')
      c.width=image.width;c.height=image.height
      const p=c.getContext('2d')
      p.drawImage(image,0,0)
      const pixels=p.getImageData(0,0,c.width,c.height).data
      result.push([image.width,image.height,pixels.some(v=>v<140)])
    }
    return result
  },images.map(match=>Buffer.from(match[3],'hex').toString('base64')))
  for(const [i,match] of images.entries()){
    const [,width,height]=match
    assert.deepEqual(sampled[i],[+width,+height,true])
    const [,drawW,drawH]=data.match(new RegExp('q ([0-9.]+) 0 0 ([0-9.]+) [^\\n]+ cm /L'+i+' Do'))
    assert(Math.abs(width/drawW*72-300)<.001 && Math.abs(height/drawH*72-300)<.001)
  }
}

async function journey(p,ctx,words,lang,change,folder){
  const picture=await p.evaluate(()=>{
    const c=document.createElement('canvas')
    c.width=800;c.height=600
    const g=c.getContext('2d')
    g.fillStyle='#c9dcdd';g.fillRect(0,0,800,600)
    for(const [x,r,colour] of [[200,72,'#594828'],[200,68,'#ede9ab'],[450,60,'#914122']]){
      g.fillStyle=colour;g.beginPath();g.arc(x,300,r,0,Math.PI*2);g.fill()
    }
    return c.toDataURL().split(',')[1]
  })
  await p.setInputFiles('#file',{name:'repair.png',mimeType:'image/png',buffer:Buffer.from(picture,'base64')})
  await p.waitForSelector('#coinPanel')
  const mark=async x=>{
    await p.locator('#view').scrollIntoViewIfNeeded()
    const b=await p.locator('#view').boundingBox()
    const fittedWidth=Math.min(b.width,b.height*800/600)
    await p.mouse.click(b.x+b.width/2+fittedWidth*(x-.5),b.y+b.height/2)
  }
  await mark(.25)
  assert(Math.abs(+await p.inputValue('#width')-144)<3)
  await p.fill('#diameter','24')
  await p.click('#next')
  await mark(.5625)
  await p.click('#add')
  await p.click('#clear')
  await p.click('#how')
  await p.evaluate(async()=>{
    const menu=document.querySelector('[data-language]')
    menu.value='en'
    await menu.onchange()
  })
  assert.equal(await p.getAttribute('html','lang'),'en')
  assert(await p.isVisible('#guide'))
  assert.equal(await p.textContent('#guideTitle'),(await loadPack('en')).words.guide)
  await p.keyboard.press('Escape')
  assert.equal(await p.getAttribute('#add','aria-pressed'),'true')
  assert(await p.isEnabled('#undo'))
  await p.click('#undo')
  await p.click('#make')
  await p.click('#styles button:nth-child(5)')
  await p.check('#mirror')
  await p.check('#hole')
  await ctx.setOffline(true)
  try{
    await change(lang)
    assert.equal(await p.innerText('#kind'),words.yours)
    assert(await p.isChecked('#hole'))
    assert.equal(await p.getAttribute('#styles button:nth-child(5)','aria-pressed'),'true')
    for(const sheet of ['Letter','A4'])await verifyFile(p,sheet,words,folder,lang)
    const [project]=await Promise.all([p.waitForEvent('download'),p.click('#exportWork')])
    assert.equal(project.suggestedFilename(),words.projectName)
    const bytes=await readFile(await project.path())
    assert.equal(JSON.parse(bytes.subarray(0,bytes.indexOf(10)).toString()).settings.style,4)
    await p.click('#reset')
    await p.setInputFiles('#project',{name:words.projectName,mimeType:'application/octet-stream',buffer:bytes})
    await p.waitForFunction(()=>document.getElementById('hole').checked)
    await p.evaluate(async()=>{await (await import('/src/draft.js')).draft()})
    await p.reload()
    await p.waitForFunction(lang=>document.querySelector('[data-language]')?.value===lang,lang)
    assert.equal(await p.innerText('#kind'),words.yours)
    assert(await p.isChecked('#mirror'))
    await p.click('#reset')
    await p.evaluate(async()=>{await (await import('/src/draft.js')).draft()})
  }finally{await ctx.setOffline(false)}
}

async function inspect(modern) {
  const design=modern?'new':'classic',folder='checks/'+design
  await mkdir(folder,{recursive:true})
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,reducedMotion:'reduce',colorScheme:'light',locale:'en-US'})
  const p=await ctx.newPage()
  p.setDefaultTimeout(18000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))errors.push(r.url())})
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:()=>new Promise(()=>{})}})
  })
  const wait=lang=>p.waitForFunction(s=>document.documentElement.lang===s &&
    document.querySelector('[data-language]')?.value===s && !document.documentElement.hasAttribute('data-arriving') &&
    document.querySelector('#view')?.dataset.mode && !!navigator.serviceWorker.controller,lang)
  const change=async lang=>{
    await p.selectOption('[data-language]',lang)
    await wait(lang)
    assert.equal(new URL(p.url()).searchParams.get('lang'),lang)
    assert.equal(await p.evaluate(()=>localStorage.getItem('loadout.language')),lang)
  }
  let stage
  try{
    for(const lang of languages) {
      const query='?look='+(modern?'new-kept':'classic')+'&lang='+lang
      const {words}=await loadPack(lang)
      stage=design+' '+lang+' startup'
      const response=await p.goto(origin+query)
      await wait(lang)
      const source=await response.text()
      assert(source.includes('lang="'+lang+'"'))
      assert.equal((source.match(/hreflang=/g)||[]).length,21)
      assert(source.includes(lang==='en'?'/share.jpg':'/social/'+lang+'.jpg'))
      assert(source.includes(words.diameterHint))
      assert.equal(await p.title(),lang==='en'?words.name:words.name+' · '+words.tagline)
      assert.equal(await p.locator('[data-language] option').count(),20)
      assert.equal(await p.getAttribute('html','data-look')==='new',modern)
      assert.equal(await p.locator('#styles button').nth(4).textContent(),words.motif4)
      const canonical=new URL(origin)
      if(modern)canonical.searchParams.set('look','new')
      if(lang!=='en')canonical.searchParams.set('lang',lang)
      assert.equal(await p.getAttribute('link[rel="canonical"]','href'),canonical.href)
      assert.equal(await p.getAttribute('meta[property="og:url"]','content'),canonical.href)
      assert.equal(await p.getAttribute('meta[name="description"]','content'),words.tagline)
      assert.equal(await p.getAttribute('meta[name="twitter:image:alt"]','content'),words.sampleAlt)
      const card=await p.evaluate(async()=>{
        const image=new Image()
        image.src=document.querySelector('meta[property="og:image"]').content
        await image.decode()
        return [image.width,image.height]
      })
      assert.deepEqual(card,[1200,630])
      for(const [width,height] of [[320,568],[390,844],[1440,900]]) {
        await p.setViewportSize({width,height})
        const capture=async name=>{
          stage=[design,lang,width,name].join(' ')
          const stats=await p.evaluate(layout)
          records.push({design,name,...stats})
          await p.screenshot({path:folder+'/'+lang+'-'+width+'-'+name+'.png',fullPage:!await p.locator('dialog[open]').count()})
          if(stats.canvas!=='ltr')stats.problems.push(['canvas','direction',stats.canvas])
          if(stats.dir!==(['ar','ur'].includes(lang)?'rtl':'ltr'))stats.problems.push(['page','direction',stats.dir])
          if(stats.content>width)stats.problems.push(['page','overflow',stats.content,width])
          if(stats.problems.length) {
            console.error(stage,JSON.stringify(stats))
            layoutFailures.push(stage)
          }
        }
        await p.evaluate(()=>{scrollTo(0,0);document.querySelector('#shopping').open=!!document.documentElement.dataset.look})
        await capture('start')
        for(const [button,id] of [['how','guide'],['privacy','policy'],['camera','capture']]){
          await p.click('#'+button)
          assert(await p.isVisible('#'+id))
          await capture(id)
          await p.keyboard.press('Escape')
          await p.waitForSelector('#'+id,{state:'hidden'})
          assert.equal(await p.evaluate(()=>document.activeElement.id),button)
        }
        await p.click('#goCoin')
        await capture('coin')
        await p.click('#next')
        await p.click('#add')
        await capture('mark')
        await p.click('#make')
        await p.evaluate(()=>{document.getElementById('shopping').open=true;document.querySelector('#inks').parentElement.open=true})
        await p.check('#hole')
        await capture('result')
        await p.uncheck('#hole')
        await p.evaluate(()=>{document.querySelector('#inks').parentElement.open=false})
      }
      if(['ar','ja','de','hi','ru'].includes(lang)){
        stage=design+' '+lang+' files'
        await journey(p,ctx,words,lang,change,folder)
      }
      stage=design+' '+lang+' 404'
      await p.evaluate(async()=>{await (await import('/src/draft.js')).draft()})
      const missing=await p.goto(origin+'missing'+query)
      assert.equal(missing.status(),404)
      await p.waitForFunction(s=>document.querySelector('h1').textContent===s,words.missing)
      assert.equal(await p.innerText('.missing a'),words.home)
      assert.deepEqual(errors,[])
      console.log(design,lang,'three widths, guide, privacy, camera, coin, mark, result, 404',records.at(-1).body)
    }
  } catch(error) {
    console.error({stage,errors,record:records.at(-1),url:p.url()})
    throw error
  } finally {await ctx.close()}
}
try{
 for(const modern of [false,true])await inspect(modern)
 assert.equal(records.length,2*languages.length*3*7,'Missing screenshots')
 assert.equal(layoutFailures.length,0,'Layout failures in '+layoutFailures.join(', '))
} finally {
 await browser.close()
 await writeFile('checks/languages.json',JSON.stringify(records,null,2))
}
