// Room booking: Clock's own window over our page, with the dates the guest
// chose, and the report of what happened in it.
//
// The reporting half is the script that stood in the head of the current site,
// rule for rule (README-tracking.md explains why each step is there). Clock
// calls clockPmsWbePageViewCallback on every step, and only if it exists before
// Clock's own script runs, so it is set here, first, and the script after it.
import {LIVE,DEMO} from './env.js';
import {site} from './config.js';
import {langs,language} from './i18n.js';
import {agreed} from './consent.js';
import {checkoutStarted} from './track.js';
import {countDeed} from './count.js';
const w=window,{base,assets}=site.clock;
const has=name=>typeof w[name]==='function';

// ── the booking window ──
// Clock has no Romanian: Romanian guests get the English one.
const clockLanguage=()=>langs[language()]==='bg'?'bg':'en';
let loading=false,ready=false;
export function loadClock(){
 if(loading||!LIVE)return;loading=true;
 for(const name of ['clock-pms-wbe-integration.css','clock-pms-wbe-reminder.css']){
  const link=document.createElement('link');link.rel='stylesheet';link.href=assets+name;document.head.append(link)
 }
 const script=document.createElement('script');script.async=true;script.src=assets+'clock-pms-wbe-integration.js';
 document.head.append(script);
 let tries=0;
 (function wait(){
  if(has('clockPmsWbeInit')){
   w.clockPmsWbeInit({wbeBaseUrl:base,entrypoint:'rooms',defaultMode:'standard',roundedCorners:true,language:clockLanguage()});ready=true
  }else if(tries++<50)setTimeout(wait,200)
 })()
}
export const clockSpeaks=()=>{if(has('clockPmsWbeChangeLanguage'))w.clockPmsWbeChangeLanguage(clockLanguage())};
/** window  Clock opened over the page with the dates
 *  tab     its own page opened beside ours (the window was not ready)
 *  blocked the browser refused the new tab: show a link
 *  demo    nothing was opened */
export function findRooms({arrival,departure,adults,bonusCode}){
 if(DEMO)return 'demo';
 countDeed('search');
 if(ready&&has('clockPmsWbeShow')){
  w.clockPmsWbeShow({submit:true,arrival,departure,adults,bonusCode:bonusCode||null});checkoutStarted();return 'window'
 }
 checkoutStarted();
 // "noopener" makes the answer null even when the tab opened, so cut the tie after.
 const tab=w.open(base,'_blank');
 if(!tab)return 'blocked';
 tab.opener=null;return 'tab'
}
export const bookingPage=base;

// ── what happened in it ──
const ORIGIN=/^https:\/\/[a-z0-9-]+\.clock-software\.com$/,PURCHASED='raya.clock.purchased',CHECKOUT='raya.clock.checkout';
function store(key,value){
 try{
  if(value===undefined){const raw=sessionStorage.getItem(key);return raw?JSON.parse(raw):null}
  sessionStorage.setItem(key,JSON.stringify(value))
 }catch{}
 return null
}
const flag=(key)=>{try{return sessionStorage.getItem(key)}catch{return null}};
// ?debugclock=1 shows every message from Clock in the console for this visit;
// ?meta_test=TEST12345 sends the server copy to Events Manager > Test events.
function switches(){
 try{
  const q=new URLSearchParams(location.search),test=q.get('meta_test');
  if(q.get('debugclock')==='1')sessionStorage.setItem('raya.clock.debug','1');
  if(q.get('debugclock')==='0')sessionStorage.removeItem('raya.clock.debug');
  if(test&&/^TEST[A-Za-z0-9]{1,20}$/.test(test))sessionStorage.setItem('raya.meta.testCode',test)
 }catch{}
}
const log=(...a)=>{if(flag('raya.clock.debug')==='1')console.log('%c[clock]','color:#b8860b;font-weight:bold',...a)};
const fbq=(...a)=>{if(agreed()&&has('fbq'))w.fbq(...a)},measured=()=>agreed()&&has('fbq');
const filled=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null&&v!==''));
const amount=p=>typeof p.totalPriceCents==='number'?p.totalPriceCents/100:null;

function toGoogle(p){
 if(!agreed()||!has('gtag'))return;
 checkoutStarted();
 const page_title=['BookDirect',p.hotelName,p.pageName].join(' / ');
 w.gtag('event','page_view',{page_title});
 if(p.pageName==='completed')w.gtag('event','purchase',{page_title,currency:p.totalPriceCurrency,transaction_id:(p.bookingNumbers||[]).join('-'),value:(p.totalPriceCents/100).toString(),
  items:[{item_name:'Accommodation',item_category:p.stay,item_category2:p.arrival,item_category3:p.departure}]})
}
function toMeta(p){
 if(!measured())return;
 const value=amount(p),currency=p.totalPriceCurrency||'EUR',ids=(p.bookingNumbers||[]).map(String);
 const send=(event,extra={},id)=>{
  const payload={content_type:'hotel_room',...filled({checkin_date:p.arrival,checkout_date:p.departure,...extra})};
  id?fbq('track',event,payload,{eventID:id}):fbq('track',event,payload)
 };
 const room={content_name:p.roomTypeName,content_ids:p.roomTypeName?[p.roomTypeName]:null};
 switch(p.pageName){
  case 'rooms':send('Search');break;
  case 'rates':send('ViewContent',room);break;
  case 'extras':send('AddToCart',room);break;
  case 'checkout':send('InitiateCheckout',{value,currency,num_items:p.roomCount});remember(p);break;
  case 'completed':purchaseOnce(ids,id=>send('Purchase',{value,currency,content_ids:ids.length?ids:null,num_items:p.roomCount},id),{value,currency,num_items:p.roomCount,checkin_date:p.arrival,checkout_date:p.departure,fromCallback:true});break;
  case 'offer':send('Lead',{content_name:'Clock offer',content_category:'hotel',content_ids:p.offerNumber?[String(p.offerNumber)]:null})
 }
}
// The checkout in progress: gives a price to a confirmation that arrives
// without one, and tells an abandoned checkout when the window closes.
function remember(p){
 let c=store(CHECKOUT);
 if(!c||c.done)c={token:Date.now().toString(36)+Math.random().toString(36).slice(2,8)};
 Object.assign(c,filled({value:amount(p),currency:p.totalPriceCurrency,num_items:p.roomCount,checkin_date:p.arrival,checkout_date:p.departure}));
 store(CHECKOUT,c)
}
// A booking can be seen three ways: the callback, a message from Clock's frame
// and a confirmation address. Whichever is first reports it, the rest do not.
function purchaseOnce(ids,send,data){
 const checkout=store(CHECKOUT),key=ids.length?'clock-'+ids.join('-'):checkout&&!checkout.done?'clock-checkout-'+checkout.token:null;
 if(!key){
  if(data.fromCallback){send(null);return}
  log('confirmation without a booking number or a checkout, no Purchase');return
 }
 const sent=store(PURCHASED)||[];
 if(sent.includes(key)){log('Purchase already sent for',key);return}
 store(PURCHASED,[...sent,key].slice(-20));
 if(checkout)store(CHECKOUT,{...checkout,done:'purchase'});
 send(ids.length?key:null);log('Purchase sent',key,data);
 // Without a stable number the two copies could not be matched.
 if(ids.length)toServer(key,ids,data)
}
function toServer(id,ids,data){
 if(!(data.value>0))return;
 const body=filled({event_name:'Purchase',event_id:id,content_ids:ids,value:data.value,currency:data.currency||'EUR',event_source_url:location.href.split('#')[0],num_items:data.num_items,checkin_date:data.checkin_date,checkout_date:data.checkout_date,test_event_code:flag('raya.meta.testCode')});
 fetch('/api/meta-capi.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true,credentials:'same-origin'}).then(r=>r.json()).then(j=>log('Conversions API',j)).catch(e=>log('Conversions API failed',e))
}
const ID_KEY=/^(booking|reservation|confirmation|order)_?(numbers?|ids?|refs?|references?|codes?)$|^bookingNumbers$/i,ID=/^[A-Za-z0-9_.-]{1,40}$/;
function findBooking(data){
 const found={ids:[],status:null,amount:null,currency:null,pageName:null};let seen=0;
 (function walk(v,depth){
  if(!v||typeof v!=='object'||depth>5||seen++>500)return;
  for(const [k,x] of Object.entries(v)){
   if(ID_KEY.test(k)){for(const one of Array.isArray(x)?x:[x])if(['string','number'].includes(typeof one)&&ID.test(String(one))&&!found.ids.includes(String(one)))found.ids.push(String(one))}
   else if(/^(status|state|bookingStatus|reservationStatus)$/i.test(k)&&typeof x==='string')found.status??=x;
   else if(k==='pageName'&&typeof x==='string')found.pageName??=x;
   else if(/cents$/i.test(k)&&/total|price|amount/i.test(k)&&typeof x==='number')found.amount??=x/100;
   else if(/^(total|totalPrice|totalAmount|amount|grandTotal)$/i.test(k)&&typeof x==='number')found.amount??=x;
   else if(/currency$/i.test(k)&&typeof x==='string'&&/^[A-Z]{3}$/.test(x))found.currency??=x;
   else if(typeof x==='object')walk(x,depth+1)
  }
 })(data,0);
 found.confirmed=found.pageName==='completed'||/^(confirmed|success|succeeded|successful|completed|booked|paid)$/i.test(found.status||'');
 return found
}
const CONFIRM_URL=/(booking-?)?(completed|confirmation|confirmed|success|thank-?you|thanks)(\/|$|\?|#|&)/i;
function checkUrl(href,how){
 let url;try{url=new URL(href,location.href)}catch{return}
 const hit=[url.searchParams.get('clock-pms-wbe')||'',url.pathname,url.hash.slice(1)].find(p=>p&&CONFIRM_URL.test(p));
 if(!hit)return;
 const ids=[],sets=[url.searchParams];
 if(hit.includes('?'))sets.push(new URLSearchParams(hit.slice(hit.indexOf('?')+1)));
 for(const set of sets)set.forEach((v,k)=>{
  if(ID_KEY.test(k.replace(/[-\[\]]/g,'_').replace(/_+$/,'')))for(const id of String(v).split(/[,\s]+/))if(ID.test(id)&&!ids.includes(id))ids.push(id)
 });
 const m=/(completed|confirmation|confirmed|success)\/([A-Za-z0-9_.-]{3,40})/i.exec(hit);
 if(!ids.length&&m)ids.push(m[2]);
 log('confirmation URL ('+how+')',href,ids);purchaseFrom({ids},'url')
}
/** For our own count, which takes each booking number once. */
function booked(ids,value,currency){
 const number=ids.map(String).sort().join('-');
 countDeed('booking',{number,value:(currency||'EUR')==='EUR'?value||0:0})
}
const ours=p=>{if(p.pageName==='completed')booked(p.bookingNumbers||[],amount(p),p.totalPriceCurrency)};
function purchaseFrom(found,how){
 if(found.ids.length)booked(found.ids,found.amount,found.currency);
 if(!measured())return;
 const c=store(CHECKOUT)||{},data={value:found.amount??c.value,currency:found.currency||c.currency||'EUR',num_items:c.num_items,checkin_date:c.checkin_date,checkout_date:c.checkout_date};
 purchaseOnce(found.ids,id=>{
  const payload={content_type:'hotel_room',...filled({...data,content_ids:found.ids.length?found.ids:null,order_id:found.ids.join('-')})};
  id?fbq('track','Purchase',payload,{eventID:id}):fbq('track','Purchase',payload);log('Purchase from '+how,payload)
 },data)
}
function closed(){
 const c=store(CHECKOUT);
 if(!c||c.done)return;
 store(CHECKOUT,{...c,done:'abandon'});
 if(!measured())return;
 const {token,done,...rest}=c,payload={content_type:'hotel_room',currency:'EUR',...rest};
 fbq('trackCustom','BookingCheckoutAbandon',payload,{eventID:'clock-abandon-'+token});log('BookingCheckoutAbandon',payload)
}
/** Before Clock's script is added. */
export function listenToClock(){
 if(!LIVE)return;
 switches();
 w.clockPmsWbePageViewCallback=params=>{
  const p=params||{};log('callback',p);
  // Apart, so that a fault in one report does not stop the other.
  for(const [name,f] of [['ours',ours],['google',toGoogle],['meta',toMeta]])try{f(p)}catch(e){console.error('[clock->'+name+']',e)}
 };
 addEventListener('message',event=>{
  try{
   if(!ORIGIN.test(event.origin||''))return;
   const d=event.data;
   if(!d||typeof d!=='object')return;
   log(d.type||'(reply #'+d.id+')',d);
   if(d.type==='integrationClose'){closed();return}
   if(d.type==='windowLocationReplace'&&typeof d.payload==='string'){checkUrl(d.payload,'iframe');return}
   if(!d.type)return;
   const found=findBooking(d.payload);
   if(agreed()&&d.type==='track'&&d.payload?.pageName==='checkout'){const c=store(CHECKOUT);if(!c||c.done)remember(d.payload)}
   // After Clock's own listener, so that its callback goes first when both run.
   if(found.confirmed&&(found.ids.length||found.pageName==='completed'))setTimeout(()=>purchaseFrom(found,'message'),0)
  }catch(e){console.error('[clock->message]',e)}
 });
 try{checkUrl(location.href,'page')}catch{}
}
export const returningToBooking=()=>/[?&]clock-pms-wbe/.test(location.search);
