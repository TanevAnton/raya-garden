// Our own count of visits, for every guest: how many came, what brought them and
// whether they called, wrote or booked (public/api/_lib/visits.php). Nothing is
// kept in the browser and nobody else is told. A browser that asks sites not to
// follow its owner is left out.
import {DEMO,PRERENDER} from './env.js';
import {langs,language} from './i18n.js';
const off=()=>DEMO||PRERENDER||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
const path=()=>location.pathname.replace(/\/+$/,'')||'/';
function tell(body){
 if(off())return;
 try{
  const where='/api/count.php',data=new Blob([JSON.stringify(body)],{type:'application/json'});
  if(!navigator.sendBeacon?.(where,data))fetch(where,{method:'POST',body:data,keepalive:true,credentials:'same-origin'}).catch(()=>{})
 }catch{}
}
/** call, viber, mail, search (the room engine opened), booking, yes, no */
export const countDeed=(what,more={})=>tell({what,path:path(),...more});
/** known: false on the page that says there is no such page. cookies: what the
 *  guest has answered about them, or null. */
export function countPage(known,cookies){
 const q=new URLSearchParams(location.search),word=name=>(q.get('utm_'+name)||'').slice(0,80);
 let from='';
 // Only the name of the site that held the link, and never our own or a page
 // the guest went through to book or pay.
 try{const {host}=new URL(document.referrer);if(host!==location.host&&!/(^|\.)(clock-software|stripe)\.com$/.test(host))from=host}catch{}
 const send=()=>tell({what:'page',path:known?path():'/404',lang:langs[language()],from,
  tags:{source:word('source'),medium:word('medium'),campaign:word('campaign')},
  ad:['gclid','gbraid','wbraid'].some(k=>q.has(k))?'google':q.has('fbclid')?'facebook':'',agreed:cookies});
 // A page the browser only prepares has not been seen by anyone yet.
 document.prerendering?document.addEventListener('prerenderingchange',send,{once:true}):send();
 // Capture phase, so a tap counts even if something stops it on the way up.
 document.addEventListener('click',e=>{
  const to=e.target.closest?.('a[href]')?.getAttribute('href')||'',what={tel:'call',viber:'viber',mailto:'mail'}[to.split(':')[0].toLowerCase()];
  if(what)countDeed(what)
 },true)
}
