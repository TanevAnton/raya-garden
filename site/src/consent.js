// Statistics and advertising start only after the guest agrees, as our cookie
// policy says. The choice is kept in this browser and can be changed from the
// foot of every page.
import {LIVE,DEMO,PRERENDER} from './env.js';
import {site} from './config.js';
import {L,inLanguage} from './i18n.js';
import {href} from './routes.js';
import {countDeed} from './count.js';
const name='raya.consent',days=86400000;
function read(){
 try{
  const kept=JSON.parse(localStorage.getItem(name));
  // Ask again after a year, or after half a year when the answer was no.
  return kept&&typeof kept.yes==='boolean'&&Date.now()-kept.at<(kept.yes?365:182)*days?kept.yes:null
 }catch{return null}
}
let answer=read();
const waiting=[];
export const agreed=()=>site.trackers.needConsent?answer===true:true;
/** What the guest has answered: true, false, or null for not yet. */
export const answered=()=>answer;
/** Runs f now if the guest has agreed, or as soon as they do. */
export const whenAgreed=f=>{agreed()?f():waiting.push(f)};
// Our own cookies of the services we load; their own sites keep theirs.
function forget(){
 for(const pair of document.cookie.split(';')){
  const key=pair.split('=')[0].trim();
  if(!/^(_ga|_gid|_gat|_gcl|_fbp|_fbc|__obref)/.test(key))continue;
  for(const domain of ['','; domain='+location.hostname,'; domain=.'+location.hostname.split('.').slice(-2).join('.')])document.cookie=key+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+domain
 }
 try{
  for(const k of ['lastExternalReferrer','lastExternalReferrerTime','multiFbc'])localStorage.removeItem(k);
  for(const k of Object.keys(sessionStorage))if(/^(oaiq_|raya\.(phoneClick|eventEnquiry|enquirySubmitted|clock\.(checkout|purchased)))/.test(k))sessionStorage.removeItem(k)
 }catch{}
}
function decide(yes){
 const before=answer;answer=yes;countDeed(yes?'yes':'no');
 try{localStorage.setItem(name,JSON.stringify({yes,at:Date.now()}))}catch{}
 document.querySelector('.consentBar')?.remove();
 if(yes)waiting.splice(0).forEach(f=>f());
 else{forget();if(before)location.reload()}
}
export function askConsent(again=false){
 if(PRERENDER||!site.trackers.needConsent||(!LIVE&&!DEMO&&!again))return;
 if(answer!==null&&!again||document.querySelector('.consentBar'))return;
 const bar=document.createElement('section');
 bar.className='consentBar';bar.setAttribute('aria-labelledby','consentTitle');
 bar.innerHTML=`<div><h2 id="consentTitle">${L('Бисквитки за статистика и реклама|Cookies for statistics and ads|Cookie-uri pentru statistici și reclame')}</h2>
  <p>${L('Ако се съгласите, ще знаем коя реклама ви е довела при нас, а картата от Google ще се показва направо. Сайтът работи и без това.|If you agree, we will know which ad brought you to us, and the Google map will show straight away. The site works without it.|Dacă sunteți de acord, vom ști ce reclamă v-a adus la noi, iar harta Google se va afișa direct. Site-ul funcționează și fără acestea.')} <a href="${inLanguage(href('cookies'))}">${L('Подробности|Details|Detalii')}</a></p></div>
  <div class="consentAnswers"><button type="button" data-consent="no">${L('Отказвам|Decline|Refuz')}</button><button type="button" data-consent="yes">${L('Приемам|Accept|Accept')}</button></div>`;
 document.body.append(bar);
 bar.addEventListener('click',e=>{const b=e.target.closest('[data-consent]');if(b)decide(b.dataset.consent==='yes')});
 if(again)bar.querySelector('button').focus({preventScroll:true})
}
