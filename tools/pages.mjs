import { English, loadPack, languages } from './packs.mjs';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Run this on the runner after the shared site files have been copied into site/.
export function localPage({html,lang,words,languages,modern,missing,origin}) {
  const doc=new DOMParser().parseFromString(html,'text/html');
  const h=doc.documentElement;
  h.lang=lang;
  h.dir=['ar','ur'].includes(lang)?'rtl':'ltr';
  for (const [attribute,prop] of [['text','textContent'],['label','aria-label'],['alt','alt'],['title','title'],['content','content'],['placeholder','placeholder']]) {
    for (const el of doc.querySelectorAll('[data-'+attribute+']')) {
      const key=el.getAttribute('data-'+attribute);
      const value=words[key];
      if (typeof value!=='string')throw Error('Untranslated '+key);
      if (prop==='textContent')el.textContent=value;
      else el.setAttribute(prop,value);
    }
  }
  const urlFor=code=>{
    const url=new URL(origin);
    if(modern)url.searchParams.set('look','new');
    if(code!=='en')url.searchParams.set('lang',code);
    return url.href;
  };
  const url=urlFor(lang);
  if(missing){
    doc.querySelector('a')?.setAttribute('href','/'+new URL(url).search);
    return '<!doctype html>\n'+h.outerHTML+'\n';
  }
  for(const el of doc.head.querySelectorAll('link[rel="canonical"], link[hreflang]'))el.remove();
  const link=(rel,href,hreflang)=>{
    const el=doc.createElement('link');
    el.rel=rel;el.href=href;
    if(hreflang)el.hreflang=hreflang;
    doc.head.append(el);
  };
  link('canonical',url);
  for(const code of languages)link('alternate',urlFor(code),code);
  link('alternate',urlFor('en'),'x-default');
  doc.querySelector('meta[property="og:url"]').content=url;
  const image=origin+(lang==='en'?'share.jpg':'social/'+lang+'.jpg');
  for(const el of doc.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]'))el.content=image;
  if(lang!=='en'){
    doc.title=words.name+' · '+words.tagline;
    for(const meta of doc.querySelectorAll('meta[data-content="name"]'))meta.content=doc.title;
  }
  return '<!doctype html>\n'+h.outerHTML+'\n';
}

export async function pack(site='site') {
  const {chromium}=await import('playwright');
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    await page.route('**/*', r=>r.abort());
    for (const modern of [false,true])for(const missing of [false,true]){
      const base=modern?'_new':'';
      const name=missing?'404.html':'index.html';
      const html=await readFile(join(base,name),'utf8');
      for (const lang of languages) {
        const words=lang==='en'?English:(await loadPack(lang)).words;
        const translated=await page.evaluate(localPage,{html,lang,words,languages,modern,missing,origin:'https://stainbloom.deadlymind.com/'});
        const folder=join(site,base,lang==='en'?'':'_localized/'+lang);
        await mkdir(folder,{recursive:true});
        await writeFile(join(folder,name),translated);
      }
    }
  } finally { await browser.close(); }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)await pack();
