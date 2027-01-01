// Pages made of what the team writes in the content editor: one page per
// event (/event/<name>) and the offers. Also the page for a wrong address.
import {ico as I} from './icons.js';
import {href,titleOf,navKeys} from './routes.js';
import {gallery,pins} from './content.js';
import {content} from './live.js';
import {running,archived} from './cms.js';
import {sofiaNow} from './dates.js';
import {L,t,each,escape,dateText} from './i18n.js';
import {site} from './config.js';

const callUs='Обади се|Call us|Sună-ne',ask='Запитване|Enquire|Cerere',album='Разгледай снимките|View photos|Vezi fotografiile';
const phone=(cls='rgInk')=>`<a class="${cls}" href="tel:${site.phone}">${I('call',17)}${L(callUs)}</a>`;
// The editor's server cuts its pictures to any width we ask for.
const sized=(image,w)=>image.url+'?w='+Math.min(w,image.w||w)+'&q=72&auto=format';
function photo(image,alt,sizes,opening=false){
 const widths=[640,1100,1800].filter((w,i,all)=>!i||!image.w||image.w>all[i-1]);
 return `<img draggable="false" src="${escape(sized(image,1100))}" srcset="${widths.map(w=>escape(sized(image,w))+' '+Math.min(w,image.w||w)+'w').join(', ')}" sizes="${sizes}" ${image.w&&image.h?`width="${image.w}" height="${image.h}"`:''} alt="${escape(t(alt))}" data-alt="${escape(alt)}" ${opening?'fetchpriority="high" class="chosen"':'loading="lazy"'} decoding="async">`
}
// Line breaks made in the editor stay line breaks on the page.
const paragraphs=text=>text?`<p class="asWritten">${L(text)}</p>`:'';
const documentLine=({url,name})=>`<a target="_blank" rel="noopener noreferrer" href="${escape(url)}" class="documentLine">${I('document',19)}${L(name||'Виж офертата|See the offer|Vezi oferta')} <small>PDF</small></a>`;

export function eventPage(event,{label,pic},{kicker}){
 const shots=event.photos.flatMap(p=>p.images.map(image=>({full:sized(image,1800),title:p.title||event.title})));
 const n=gallery.length;gallery.push(shots);pins.push(event.title);
 let shot=0;
 const buttons=`<button type="button" class="satin" data-inquire="2">${L(ask)}</button>${phone('satin')}`;
 return `<section class="cover edition eventCover" id="cover">
   <div class="coverImages">${event.image?photo(event.image,event.title,'100vw',true):pic('N46',event.title,'chosen')}</div>
   <div class="filigree" aria-hidden="true"></div>
   <div class="coverText">${kicker(event.eyebrow||titleOf('events'))}<h1>${L(event.title)}</h1>${event.lead?`<p class="coverLead">${L(event.lead)}</p>`:''}<div class="coverLinks">${buttons}</div></div>
  </section>
  <section class="editorial eventFacts"><div>${event.price?`<h2>${L(event.price)}</h2>`:`<h2>${L('Програмата|The programme|Programul')}</h2>`}${paragraphs(event.text)}
   <div class="rgChoices eventActions"><button type="button" class="rgPrimary" data-inquire="2">${L(ask)}</button>${phone()}<a class="rgInk" href="${href('book')}">${L('Резервирай стая|Book a room|Rezervă o cameră')}</a></div>
   ${event.files.map(documentLine).join('')}</div>
   <div class="ruleRows">${event.points.map(p=>`<div>${L(p)}</div>`).join('')}</div></section>
  ${event.photos.length?`<section class="folio eventPhotos">${event.photos.map(p=>{
    const at=shot;shot+=p.images.length;
    return `<article class="reveal"><button type="button" data-gallery="${n}" data-slide-to="${at}" ${label(album)}>${photo(p.images[0],p.title||event.title,'(max-width: 760px) 92vw, 46vw')}${p.images.length>1?`<b>${I('photo',19)}${p.images.length}</b>`:''}</button>${p.title?`<h3>${L(p.title)}</h3>`:''}${p.text?`<p>${L(p.text)}</p>`:''}</article>`}).join('')}</section>`:''}`
}

// ── offers ──
const until=day=>{const dates=dateText(day).split('|');return each((pick,i)=>pick('Валидна до|Valid until|Valabilă până la')+' '+dates[i])};
const inside=link=>link.startsWith(site.origin)?link.slice(site.origin.length)||'/':link;
function offerCard(o){
 const link=inside(o.link);
 const action=link?`<a class="rgInk" href="${escape(link)}" ${/^https/.test(link)?'target="_blank" rel="noopener noreferrer"':''}>${L('Виж офертата|See the offer|Vezi oferta')}</a>`:`<a class="rgInk" href="${href('contact','#message')}">${L(ask)}</a>`;
 return `<article class="offerCard">${o.image?photo(o.image,o.title,'(max-width: 760px) 92vw, 40vw'):''}<div>${o.tag?`<p class="kicker">${L(o.tag)}</p>`:''}<h2>${L(o.title)}</h2>${paragraphs(o.text)}${o.to?`<small>${L(until(o.to))}</small>`:''}<div class="rgChoices">${action}${phone()}</div></div></article>`
}
const eventCard=e=>`<article class="offerCard">${e.image?photo(e.image,e.title,'(max-width: 760px) 92vw, 40vw'):''}<div>${e.eyebrow?`<p class="kicker">${L(e.eyebrow)}</p>`:''}<h2>${L(e.title)}</h2>${e.lead?`<p>${L(e.lead)}</p>`:''}<div class="rgChoices"><a class="rgInk" href="${href('event')}/${escape(e.slug)}">${L('Виж програмата|See the programme|Vezi programul')}</a></div></div></article>`;
export function currentOffers(){
 const today=sofiaNow().date;
 return content.events.filter(e=>!archived(e.slug)).map(eventCard).join('')+content.offers.filter(o=>running(o,today)).map(offerCard).join('')
}
export function offersPage({pic},{packet,link}){
 const d=site.direct;
 const direct=[
  'Закуската, паркингът и туристическата такса са включени.|Breakfast, parking and tourist tax are included.|Micul dejun, parcarea și taxa turistică sunt incluse.',
  ...(d.prepaidDiscount?[each((x,i)=>'−'+d.prepaidDiscount+'% '+x('при плащане предварително|when you pay in advance|la plata în avans')+(sofiaNow().date<d.prepaidFrom?x(', за престой от|, for stays from|, pentru sejururi de la')+' '+dateText(d.prepaidFrom).split('|')[i].replace(/\.$/,''):'')+'.')]:[]),
  ...(d.freeCancelDays?[each(x=>x('Безплатна отмяна до|Free cancellation up to|Anulare gratuită cu până la')+' '+d.freeCancelDays+' '+x('дни преди настаняването.|days before check-in.|zile înainte de sosire.'))]:[])
 ];
 return `<section class="rgOffers" id="packages">
   <div>${pic('N46',titleOf('offers'),'chosen')}</div><div><p class="kicker">RAYA Garden</p><h1>${L(titleOf('offers'))}</h1>
   ${packet('weddings','Сватбена оферта|Wedding package|Oferta de nuntă')}${packet('corporate','Фирмена оферта 2027|Corporate package 2027|Oferta pentru firme 2027')}
   <div class="directOffer"><h2>${L('Когато резервирате директно при нас|When you book with us directly|Când rezervați direct la noi')}</h2><ul>${direct.map(x=>`<li>${L(x)}</li>`).join('')}</ul>${link('book','Виж свободните стаи|See available rooms|Vezi camerele libere','rgPrimary')}</div>
   ${link('events','Планирай събитие|Plan an event|Planifică un eveniment','rgInk')}</div></section>
  <section class="folio offerList" id="current" data-offers>${currentOffers()}</section>`
}
/** Keeps the list of offers in step with the editor while the page is open. */
export function watchOffers({localLinks}){
 const list=document.querySelector('[data-offers]');
 addEventListener('raya:content',()=>{list.innerHTML=currentOffers();localLinks(list)})
}

// ── an address that does not exist ──
export const missingPage=({pic})=>`<section class="rgOffers plainPage"><div>${pic('N25',titleOf('park'),'chosen')}</div><div><p class="kicker">404</p>
  <h1>${L('Няма такава страница|Nothing here|Nimic aici')}</h1><p>${L('Може да сме я преместили или адресът да е сгрешен. Оттук ще намерите всичко.|We may have moved it, or the address has a typo. You can find everything from here.|Poate am mutat-o sau adresa este greșită. De aici găsiți totul.')}</p>
  <div class="plainLinks">${['home',...navKeys,'menu','offers'].map(k=>`<a class="rgInk" href="${href(k)}">${k==='home'?L('Начало|Home|Acasă'):L(titleOf(k))}</a>`).join('')}</div>${phone('rgPrimary')}</div></section>`;
