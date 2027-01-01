// The ordering at the table (rayagarden.bg/menu): what ran out tonight, and
// whether guests can order from their phone right now. The team marks both on
// the staff screen (/admin), once for the table and for the website. Without an
// answer nothing is shown here.
import {LIVE,DEMO,PRERENDER} from './env.js';
// The clickable copy has a page to try it on (site/demo/ordering.js).
export const atTable={open:DEMO,out:[]};
export const orderPage=DEMO?'./ordering.html':'/menu|/menu?lang=en|/menu?lang=en';
let asked=-Infinity;
async function ask(){
 if(!LIVE||PRERENDER||document.hidden||performance.now()-asked<60000)return;
 asked=performance.now();
 try{
  const r=await fetch('/api/qr/state.php',{signal:AbortSignal.timeout?.(8000)}),s=r.ok?await r.json():{};
  if(!s.ok||!Array.isArray(s.soldOut))return;
  const now={open:!!s.open,out:s.soldOut};
  if(JSON.stringify(now)===JSON.stringify(atTable))return;
  Object.assign(atTable,now);
  dispatchEvent(new Event('raya:table'))
 }catch{}
}
/** On opening the menu, and again when the guest comes back to it. */
export function watchTable(){ask();document.addEventListener('visibilitychange',ask)}
