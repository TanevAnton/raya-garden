// The map on the contact page. Google's map may use cookies, so it comes when
// the guest asks for it, or by itself for one who has accepted cookies.
import {DEMO} from './env.js';
import {L,t,escape,langs,language} from './i18n.js';
import {ico as I} from './icons.js';
import {whenAgreed} from './consent.js';
import {saving} from './photos.js';
const title='Карта: Park Hotel RAYA Garden, Велико Търново|Map: Park Hotel RAYA Garden, Veliko Tarnovo|Hartă: Park Hotel RAYA Garden, Veliko Târnovo';
const address=()=>{const lang=langs[language()];return 'https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d11658.312606735759!2d25.6492636!3d43.0713391!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x1649e2843fc5da9!2sPark%20Hotel%20RAYA%20Garden!5e0!3m2!1s'+lang+'!2sbg!4v1641642430587!5m2!1s'+lang+'!2sbg'};
export const mapPart=({pic},where)=>`<section class="rgMap" id="map" aria-labelledby="mapTitle"><div class="rgMapFrame">${pic('P34')}
  <div class="rgMapAsk">${I('pin',30)}<h2 id="mapTitle">${L('Къде сме|Where to find us|Unde ne găsiți')}</h2><p>${L(where)}</p>
   <button type="button" class="solid" data-show-map>${L('Покажи картата|Show the map|Arată harta')}</button>
   <small>${L('Картата е на Google и може да използва бисквитки.|The map comes from Google and may use cookies.|Harta este de la Google și poate folosi cookie-uri.')}</small></div></div></section>`;
export function startMap(){
 const part=document.querySelector('#map');if(!part)return;
 const place=part.querySelector('.rgMapFrame');let frame=null;
 const show=asked=>{
  if(frame)return;
  // The preview for review is not allowed to open other sites inside itself.
  if(DEMO){if(asked)place.querySelector('small').innerHTML=L('Тук, в прегледа, картата не може да се отвори. На сайта се показва на това място.|The map cannot open here in the preview. On the website it shows in this place.|Harta nu se poate deschide aici, în previzualizare. Pe site apare în acest loc.');return}
  frame=document.createElement('iframe');
  frame.title=t(title);frame.src=address();frame.allowFullscreen=true;frame.referrerPolicy='no-referrer-when-downgrade';
  place.append(frame);place.querySelector('.rgMapAsk').hidden=true;part.classList.add('shown');
  if(asked)frame.focus({preventScroll:true})
 };
 part.querySelector('[data-show-map]').addEventListener('click',()=>show(true));
 whenAgreed(()=>{
  if(saving())return;
  new IntersectionObserver((seen,watch)=>{if(seen.some(x=>x.isIntersecting)){watch.disconnect();show(false)}},{rootMargin:'300px'}).observe(part)
 });
 addEventListener('raya:language',()=>{if(frame){frame.title=t(title);frame.src=address()}})
}
