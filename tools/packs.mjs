import {english as English} from '../src/en.js';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
export {English};
export const languages='en fr ar tr es de it pt nl pl ru uk hi bn id vi ja ko zh ur'.split(' ');
const slots=t=>(t.match(/\{\w+\}/g) || []).sort();
function compare(source,result,path){
 if(typeof source==='string'){
  assert.equal(typeof result,'string',path);
  assert(result.length||!source.length,path);
  assert(!/[⟦⟧\uFFFD]/.test(result),path);
  assert.deepEqual(slots(source),slots(result),path);
  assert.equal(source.split('\n').length,result.split('\n').length,path);
  return;
 }
 assert.equal(Array.isArray(result),Array.isArray(source),path);
 assert.deepEqual(Object.keys(source).sort(),Object.keys(result).sort(),path);
 for(const key of Object.keys(source))compare(source[key],result[key],path+'.'+key);
}
export async function loadPack(lang){
 assert(languages.includes(lang));
 if(lang==='en')return {lang,words:English,forms:{}};
 const pack=JSON.parse(await readFile(new URL('../locales/'+lang+'.json',import.meta.url)));
 assert.equal(pack.lang,lang);
 compare(English,pack.words,lang);
 for(const [key,variants] of Object.entries(pack.forms)){
  assert.equal(key,'sheet_other');
  for(const [form,v] of Object.entries(variants)){
   assert(new Intl.PluralRules(lang).resolvedOptions().pluralCategories.includes(form));
   compare(English[key],v,lang+'.'+key+'.'+form);
  }
 }
 if(['pl','ru','uk'].includes(lang))assert(pack.forms.sheet_other.few);
 // Product names, formats, units and genuine same-spelling words.
 const shared=new Set('name missingTitle paperA4 paperLetter projectName pdfName github loadout english'.split(' '));
 const cognates={de:['ink2'],fr:['motif'],id:['motif'],it:['privacy'],nl:['ink1','ink2','privacy'],tr:['motif']};
 for(const [key,value] of Object.entries(pack.words)){
  if(shared.has(key) || ['dimensions','metres'].includes(key) || cognates[lang]?.includes(key))continue;
  assert.notEqual(value,English[key],lang+'.'+key);
 }
 return pack;
}
