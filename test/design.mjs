import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
import {watchImport,storedProject} from './import.mjs';

const home='https://stainbloom.deadlymind.com/';
const other='https://another-app.deadlymind.com/';
for(const engine of [chromium,firefox,webkit]){
  // The short-lived Caddy container issues a local certificate on the runner.
  const browser=await engine.launch(engine===chromium?{args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']}:{});
  try {
    for(const [width,height] of [[390,844],[1440,900]]) {
      const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},hasTouch:width===390});
      try {
        const page=await ctx.newPage();
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('requestfailed',r=>console.log(engine.name(),r.url(),r.failure()?.errorText));
        page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250));});
        await page.addInitScript(()=>{
          const original=navigator.serviceWorker.register.bind(navigator.serviceWorker);
          navigator.serviceWorker.register=(...args)=>original(...args).catch(error=>{console.error(String(error));throw error;});
        });
        page.on('request',r=>{if(r.url().startsWith('https:')&&![home,other].some(s=>r.url().startsWith(s)))errors.push(r.url());});
        await page.clock.setFixedTime(new Date('2026-12-29T22:12:14Z'));
        page.setDefaultTimeout(18000);
        async function ready(mode){
          await page.waitForFunction(mode=>(document.documentElement.dataset.look||'classic')===mode && !!document.querySelector('#dimensions')?.textContent && !!navigator.serviceWorker.controller,mode);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        }
        await page.goto(home)
        await ready('classic')
        await page.locator('#styles button').nth(4).click()
        await page.locator('#mirror').check()
        await page.locator('#hole').check()
        await page.selectOption('#paper','Letter')
        const check=async()=>{
          assert(await page.isHidden('#saveError'))
          assert.equal(await page.inputValue('#paper'),'Letter')
          assert(await page.isChecked('#mirror'))
          assert(await page.isChecked('#hole'))
          assert.equal(await page.locator('#styles button').nth(4).getAttribute('aria-pressed'),'true')
        }
        const switchTo=async mode=>{
          await page.locator('[data-switch]').click()
          await ready(mode)
          await check()
        }
        await switchTo('new');
        const chosen=(await ctx.cookies(other)).find(c=>c.name==='loadout-look');
        assert.equal(chosen.value,'new');
        assert(chosen.expires>Date.now()/1000+360*86400);
        assert.equal((await page.request.get(other)).status(),200);
        assert.match(await (await page.request.get(other)).text(),/data-look="new"/);
        const theme=()=>page.locator('html').getAttribute('data-theme');
        const before=await theme();
        await page.locator('[data-theme-toggle]').click();
        assert.notEqual(await theme(),before);
        const download=page.waitForEvent('download')
        await page.click('#download')
        const pdf=readFileSync(await (await download).path(),'ascii')
        assert(pdf.includes('Mirrored for iron-on transfer'))
        assert(pdf.includes('-1 0 0 1 '))
        assert(pdf.includes('612 792'))
        assert(pdf.includes('Cut a '))
        const backup=page.waitForEvent('download')
        await page.click('#exportWork')
        const project=readFileSync(await (await backup).path())
        await page.click('#reset')
        await page.evaluate(watchImport)
        await page.setInputFiles('#project',{name:'repair.stainbloom',mimeType:'application/octet-stream',buffer:project})
        await page.waitForFunction(()=>document.getElementById('mirror').checked)
        assert.deepEqual(await page.evaluate(()=>window.atCommit),{paper:'A4',mirror:false},'Import shown before save completed')
        await check()
        const saved=await page.evaluate(storedProject)
        const {revision,...settings}=saved
        assert(Number.isInteger(revision) && revision>=2)
        assert.deepEqual(settings,{paper:'Letter',style:4,mirror:true,hole:true,
          pixels:1160*900,mask:1160*900})
        await page.setInputFiles('#project',{name:'truncated.stainbloom',mimeType:'application/octet-stream',buffer:project.subarray(0,120)})
        await page.waitForSelector('#error')
        await page.waitForFunction(()=>{
          const warning=document.getElementById('error').getBoundingClientRect()
          return warning.top>=0 && warning.bottom<=innerHeight
        })
        await check()
        assert.deepEqual(await page.evaluate(storedProject),saved,'Damaged file modified the saved draft')
        const caches=await page.evaluate(async()=>{
          const pages=await Promise.all(['/','/?look=new'].map(async path=>(await window.caches.match(path)).text()));
          return pages.map(page=>page.includes('data-look="new"'));
        });
        assert.deepEqual(caches,[false,true]);
        await ctx.setOffline(true);
        await page.reload();await ready('new');await check();
        assert.deepEqual(await page.evaluate(storedProject),saved,'Offline reload changed the saved draft')
        await switchTo('classic');await switchTo('new');
        await ctx.setOffline(false);
        await switchTo('classic');
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        await page.goto(home+'?look=new');await ready('new');await check();
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        const missing=await page.goto(home+'missing?look=new');
        assert.equal(missing.status(),404);
        assert.equal(await page.locator('html').getAttribute('data-look'),'new');
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'classic, motif, theme, PDF, work file, cookie, offline, switch, 404 passed');
      } catch (error) {
        console.log(engine.name(),width,await ctx.pages()[0]?.evaluate(async()=>({
          url:location.href,body:document.body.innerText.slice(0,260),cookie:document.cookie,
          paper:document.querySelector('#paper')?.value,mirror:document.querySelector('#mirror')?.checked,
          problem:document.querySelector('#saveError')?.innerText,beforeImport:window.atCommit,
          sw:(await navigator.serviceWorker.getRegistrations()).map(r=>r.active?.state||r.installing?.state),keys:await caches.keys()
        })).catch(()=>null));
        throw error;
      } finally {await ctx.close();}
    }
  } finally {await browser.close();}
}
