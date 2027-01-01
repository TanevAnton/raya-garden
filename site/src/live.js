// Prices, files, offers and events as the team last saved them.
// __CONTENT__ is what the editor answered when the site was built; refresh()
// asks again once the page is up, so an edit shows at once.
import {shape,contentUrl} from './cms.js';
import {DEMO} from './env.js';
export const content=__CONTENT__;
let asked;
export const refresh=()=>asked??=(async()=>{
 if(DEMO)return false;
 try{
  const r=await fetch(contentUrl,{signal:AbortSignal.timeout?.(8000)});
  if(!r.ok)return false;
  const fresh=shape((await r.json()).result||{},content);
  if(JSON.stringify(fresh)===JSON.stringify(content))return false;
  Object.assign(content,fresh);
  // rooms in content.js read their price from here
  dispatchEvent(new Event('raya:content'));
  return true
 }catch{return false}
})();
export const priceOf=i=>content.rooms[i].price;
/** Puts new prices and files into what is already drawn. */
export function keepFresh(){
 addEventListener('raya:content',()=>{
  document.querySelectorAll('[data-rate]').forEach(el=>{el.textContent=priceOf(+el.dataset.rate)});
  document.querySelectorAll('[data-file]').forEach(el=>{el.href=content.files[el.dataset.file]})
 });
 const ask=()=>window.requestIdleCallback?requestIdleCallback(refresh,{timeout:4000}):setTimeout(refresh,1200);
 document.readyState==='complete'?ask():addEventListener('load',ask,{once:true})
}
