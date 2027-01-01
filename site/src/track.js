// What we tell Google Analytics, Meta and OpenAI Ads, and when. The names and
// parameters are the ones the campaigns already use (README-tracking.md), so
// reports and ad sets carry on without a change.
//
// Two rules: nothing throws, because an ad blocker must never break a page;
// and no name, phone, e-mail or typed text is ever sent, only which form or
// button it was.
import {LIVE} from './env.js';
import {site} from './config.js';
import {whenAgreed,agreed} from './consent.js';
import {langs,language} from './i18n.js';
const w=window,{gtm,ga4,pixel,openai}=site.trackers;
let started=false;
const insert=src=>{const s=document.createElement('script');s.async=true;s.src=src;document.head.append(s)};
// Google and OpenAI can wait until the page is up; whatever happens before
// stays in their queues. Meta cannot: its PageView is the "landing page view"
// the ads are measured by.
function later(f){
 let done=false;const run=()=>{if(!done){done=true;f()}};
 for(const type of ['pointerdown','keydown','touchstart','scroll','wheel'])addEventListener(type,run,{capture:true,passive:true,once:true});
 document.readyState==='complete'?setTimeout(run,0):addEventListener('load',run,{once:true});
 setTimeout(run,3500)
}
function start(){
 if(started||!LIVE)return;started=true;
 w.dataLayer=w.dataLayer||[];w.gtag=w.gtag||function(){w.dataLayer.push(arguments)};
 // Google wants to hear the guest's yes in so many words, on every page and
 // before its own scripts: without it, ads in the EU are measured only in part.
 const all=say=>Object.fromEntries(['ad_storage','ad_user_data','ad_personalization','analytics_storage'].map(k=>[k,say]));
 w.gtag('consent','default',all('denied'));w.gtag('consent','update',all('granted'));
 w.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
 if(!w.oaiq){const q=function(){q.q.push(arguments)};q.q=[];w.oaiq=q}
 w.oaiq('init',{pixelId:openai,debug:false});
 w.gtag('js',new Date());w.gtag('config',ga4,{send_page_view:false});
 if(!w.fbq){
  const n=w.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  w._fbq=w._fbq||n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[]
 }
 w.fbq('init',pixel);
 insert('https://connect.facebook.net/en_US/fbevents.js');
 later(()=>{
  insert('https://www.googletagmanager.com/gtm.js?id='+gtm);
  insert('https://bzrcdn.openai.com/sdk/oaiq.min.js');
  insert('https://www.googletagmanager.com/gtag/js?id='+ga4)
 })
}
export const newEventId=()=>{try{return crypto.randomUUID()}catch{return 'raya-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}};
// Empty values are left out: Meta shows null and "" as real ones.
const clean=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v!=null&&v!==''&&!(Array.isArray(v)&&!v.length)));
function meta(kind,event,params,id=newEventId()){
 try{if(!started||!agreed()||typeof w.fbq!=='function')return null;w.fbq(kind,event,clean(params),{eventID:id});return id}
 catch(e){console.error('[meta]',e);return null}
}
const standard=(event,params)=>meta('track',event,params),custom=(event,params)=>meta('trackCustom',event,params);
// One person tapping the number three times is one enquiry.
function first(flag){
 try{if(sessionStorage.getItem(flag)==='1')return false;sessionStorage.setItem(flag,'1')}catch{}
 return true
}
const path=()=>location.pathname.replace(/\/+$/,'')||'/',lang=()=>langs[language()];
// The four kinds our campaigns are split by. Pages about the whole place, such
// as the home page, belong to none of them.
export function category(p=path()){
 if(/^\/event\/nova-godina/.test(p))return 'nye';
 if(p==='/svatben-konfigurator'||/^\/events?(\/|$)/.test(p))return 'events';
 if(p==='/book'||/^\/hotel(\/|$)/.test(p))return 'hotel';
 if(/^\/restaurant(\/|$)/.test(p))return 'restaurant'
}
const aboutEvents=()=>category()==='events';
const eventType=()=>path()==='/svatben-konfigurator'?'wedding':path()==='/events/firmena-vecherya'||new URLSearchParams(location.search).get('for')==='corporate'?'corporate':undefined;
const eventEnquiry=params=>{if(started&&agreed()&&first('raya.eventEnquiry.tracked'))custom('EventEnquiry',params)};
const submitted=(source,event_type)=>{if(started&&agreed()&&first('raya.enquirySubmitted.'+source))custom('EnquirySubmitted',{source,event_type})};

const viewed={hotel:['hotel_room','hotel'],standard:['hotel_room','standard'],balcony:['hotel_room','standard-city'],suite:['hotel_room','deluxe'],restaurant:['restaurant','restaurant'],corporate:['event','firmena-vecherya'],seasonal:['event','nova-godina-2027']};
function page(key,slug){
 const p=path(),title=document.title;
 w.gtag('event','page_view',{page_path:p,page_location:location.href.split('#')[0],page_title:title});
 standard('PageView');
 w.oaiq('measure','page_viewed',{type:'contents',contents:[{id:p,name:title,content_type:'product'}]});
 const [content_type,id]=viewed[key]||(slug?['event',slug]:[]);
 if(id)standard('ViewContent',{content_name:key==='corporate'?'Фирмена вечеря':document.querySelector('h1')?.textContent.trim(),content_type,content_ids:[id],lang:lang()})
}
const method=h=>/^tel:/i.test(h)?'phone':/^mailto:/i.test(h)?'email':/^viber:/i.test(h)?'viber':/^(whatsapp:|https?:\/\/(www\.)?(wa\.me|api\.whatsapp\.com)\/)/i.test(h)?'whatsapp':null;
export const bookingIntent=source=>custom('BookingIntent',{page:path(),source});
function watch(){
 // Capture phase, so a tap counts even if something stops it on the way up.
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href],[data-reserve]');
  if(!link)return;
  const to=link.getAttribute('href')||'';
  if('reserve'in link.dataset||/^\/book(\?|#|$)/.test(to)||/^https:\/\/[a-z0-9-]+\.clock-software\.com\//i.test(to)){bookingIntent('button');return}
  const how=method(to);
  if(!how)return;
  standard('Contact',{content_category:category(),method:how,lang:lang()});
  if(how==='phone'&&started&&first('raya.phoneClick.tracked'))custom('PhoneClick',{page:path()});
  if(aboutEvents())eventEnquiry({method:how,event_type:eventType()})
 },true)
}
const kinds={wedding:'wedding',corporate:'corporate',birthday:'private'};
const topicCategory={hotel:'hotel',events:'events',restaurant:'restaurant'};
/** After the server has confirmed a form, and only then. A robot that filled in
 *  the hidden field is answered like anyone else, but it is not an enquiry. */
export function reportSent(sent){
 const {type,details={}}=sent;
 if(sent.website)return;
 if(type==='event'){
  standard('Lead',{content_name:'Events enquiry form',content_category:'events',event_type:details.kind,lang:lang()});
  eventEnquiry({method:'form',event_type:details.kind});submitted('events_form',kinds[details.kind])
 }else if(type==='wedding'){
  standard('Lead',{content_name:'Wedding configurator',content_category:'events',lang:lang()});
  eventEnquiry({method:'form',event_type:'wedding'});submitted('configurator_form','wedding')
 }else if(type==='callback'){
  eventEnquiry({source:'configurator_callback'});submitted('configurator_callback','wedding')
 }else if(type==='contact'){
  standard('Lead',{content_name:'Contact form',content_category:topicCategory[details.topic],lang:lang()});submitted('contact_form')
 }else if(type==='table'){
  standard('Lead',{content_name:'Table request',content_category:'restaurant',lang:lang()});submitted('table_form')
 }else if(type==='stay'){
  standard('Lead',{content_name:'Group stay request',content_category:'hotel',lang:lang()});submitted('group_form')
 }else if(type==='tasting'){
  standard('Lead',{content_name:'Wine tasting request',lang:lang()});submitted('tasting_form')
 }
 try{if(started&&agreed())w.gtag('event','generate_lead',{form:type})}catch{}
}
// ChatGPT Ads: the guest has entered the booking engine. The full set of
// fields matters: a shorter one is accepted and then silently dropped.
let checkout=false;
export function checkoutStarted(){
 if(checkout||!started||!agreed()||typeof w.oaiq!=='function')return;
 checkout=true;
 w.oaiq('measure','checkout_started',{type:'contents',amount:0,currency:'EUR',contents:[{id:'accommodation',name:'Accommodation',content_type:'product'}]})
}
export function startTracking(key,slug){
 if(!LIVE)return;
 watch();
 whenAgreed(()=>{start();page(key,slug)})
}
