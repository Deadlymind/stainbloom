export async function audit() {
  const $=id=>document.getElementById(id)
  const errors=[]
  const marked=v=>v.startsWith('⟦')&&v.endsWith('⟧')
  const check=(v,key)=>{if(v && /\p{Letter}/u.test(v) && !marked(v))errors.push(key+' '+v)}
  function inspect(){
    for(const el of document.querySelectorAll('body *,head [data-content],title')) {
      if(el.matches('script,style,svg,svg *,[data-language] option')) continue
      for(const node of el.childNodes) if(node.nodeType===3) check(node.textContent.trim(),el.id||el.tagName)
      for(const attr of ['title','aria-label','alt','placeholder',...(el.hasAttribute('data-content')?['content']:[])]) check(el.getAttribute(attr),attr)
    }
  }
  inspect()
  if(!$('view')) return errors
  for(const id of ['how','privacy','compare','compare','shuffle','goCoin','goStain','clear','make','undo','make','hole','mirror']) {
    $(id).click()
    inspect()
    document.querySelector('dialog[open]')?.close()
  }
  for(const button of [...$('styles').children,...$('palettes').children]) {button.click();inspect()}
  const written=[]
  const print=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(text,...args){written.push(text);print.call(this,text,...args)}
  const anchor=HTMLAnchorElement.prototype.click
  let file
  HTMLAnchorElement.prototype.click=function(){file=fetch(this.href).then(r=>r.text())}
  $('download').click()
  const body=await file
  HTMLAnchorElement.prototype.click=anchor
  CanvasRenderingContext2D.prototype.fillText=print
  for(const v of written) check(v,'print')
  if(!body?.includes('/Subtype /Image') || written.length<12) errors.push('Missing print captions')
  window.testPDF=body
  return [...new Set(errors)]
}
