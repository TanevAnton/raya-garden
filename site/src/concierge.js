import {ico as I} from './icons.js';
import {rooms,roomNames,park,city} from './content.js';
import {priceOf} from './live.js';
import {file} from './env.js';
import {site} from './config.js';
import {suiteKeys,titleOf,href} from './routes.js';
const details='Удобства|Amenities|Facilități';
const questions=[
  ['В колко часа е настаняването?|When can I check in?|La ce oră se face check-inul?',
   'Настаняването е след 14:00, а напускането е до 12:00. Рецепцията работи денонощно.|Check in from 14:00 and check out by 12:00. Reception is open around the clock.|Sosirea se face de la 14:00, iar plecarea până la 12:00. Recepția este deschisă non-stop.','book'],
  ['Къде да паркирам?|Where can I park?|Unde pot parca?',
   'Паркингът за гостите на хотела е безплатен. За достъп до зарядната станция се свържете с рецепцията.|Parking is free for hotel guests. For access to the EV charging station, please contact reception.|Parcarea este gratuită pentru oaspeții hotelului. Pentru acces la stația de încărcare, contactați recepția.','contact'],
  ['Коя стая е с изглед към града?|Which rooms face the city?|Ce camere au vedere spre oraș?',
   'Изберете двойна стая с балкон или апартамент с балкон. За гледка към парка изберете стандартна двойна стая.|Choose a double room or a suite with a balcony for a city view. Standard double rooms face the park.|Alegeți o cameră dublă sau un apartament cu balcon pentru vedere spre oraș. Camerele duble standard au vedere spre parc.','hotel'],
  ['Включена ли е закуската?|Is breakfast included?|Este inclus micul dejun?',
   'Закуската е включена в цената на стаята и се сервира в панорамния ресторант.|Breakfast is included in the room rate and served in the panoramic restaurant.|Micul dejun este inclus în tariful camerei și este servit în restaurantul panoramic.','restaurant'],
  ['Как да запазя маса в градината?|How do I book a garden table?|Cum rezerv o masă în grădină?',
   'Запазете я от страницата на ресторанта, като за място изберете лятната градина. Отворена е през топлите месеци. Ще ви се обадим, за да потвърдим.|Book it on the restaurant page and choose the summer garden as your venue. It is open in the warm months and we will call you to confirm.|Rezervați-o pe pagina restaurantului și alegeți grădina de vară. Este deschisă în lunile calde și vă sunăm pentru a confirma.','garden'],
  ['Как да организирам дегустация?|Can I visit the winery?|Cum pot vizita crama?',
   'Винарна Ялово е на 15 км от хотела. Дегустациите са с предварителна заявка: изпратете я от страницата на винарната или ни се обадете.|Yalovo Winery is 15 km from the hotel. Tastings are by request: send yours from the winery page or call us.|Crama Yalovo se află la 15 km de hotel. Degustările se fac cu programare: trimiteți cererea de pe pagina cramei sau sunați-ne.','winery']
];
export function guide(h){
 const {L}=h;
 return `<section class="arrival"><div class="arrivalCard"><div><p class="kicker">RAYA Garden &nbsp; / &nbsp; ${L(city)}</p><h1>${L('Преди да|Before you|Înainte de')} <i>${L('пристигнете|arrive|sosire')}</i></h1>
   <address>${L(park)}, 5000 ${L(city)}</address>
   <div class="linksRow"><a class="solid" target="_blank" rel="noopener noreferrer" href="https://g.page/Park-Hotel-RAYA-Garden?share">${I('pin',18)}${L('Упътване|Directions|Indicații')}</a>
   <a class="callUs" href="tel:${site.phone}">${I('call',18)} ${site.phoneWorld}</a></div>
   </div><a class="engraving" href="${href('home','#logo')}"><img alt="RAYA Garden" width="920" height="394" src="${file('entrance-ink.svg')}"><span>${I('cube',18)}${L('Входът в 3D|Entrance in 3D|Intrarea în 3D')}</span></a></div>
   <div class="arrivalFacts">${[['key','Настаняване|Check-in|Sosire','14:00'],['calendar','Напускане|Check-out|Plecare','12:00'],['bell','Рецепция|Reception|Recepție','24/7'],['parking','Паркинг|Parking|Parcare','Безплатно|Free|Gratuit']].map(([ic,t,d])=>`<div>${I(ic,22)}<div>${L(t)}<b>${L(d)}</b></div></div>`).join('')}</div>
   <div class="editorial"><div><h2>${L('Често задавани въпроси|Guest questions|Întrebări frecvente')}</h2><a class="fineLink" href="${href('contact','#message')}">${I('mail',20)}${L('Пишете ни|Write to us|Scrieți-ne')}</a></div>
    <div class="folds">${questions.map(([q,a,k])=>`<details name="help"><summary>${L(q)}${I('plus',18)}</summary><p>${L(a)}</p><a class="fineLink" href="${href(k)}">${L(titleOf(k))}</a></details>`).join('')}</div></div></section>`;
}
export function compare(h){
 const {L,pic,label}=h;
 return `<section id="compare" class="compareStay">
  <div class="compareHead"><div><p class="kicker">${L('С включена закуска|Breakfast included|Mic dejun inclus')}</p><h2>${L('Сравнете стаите|Compare rooms|Comparați camerele')}</h2></div>
  <div class="numStay">${L('Нощувки|Nights|Nopți')}<button ${label('Една нощ по-малко|One night less|O noapte în minus')} data-count="-1" disabled>${I('minus',18)}</button><output>1</output><button ${label('Още една нощ|One more night|Încă o noapte')} data-count="1">${I('plus',18)}</button></div></div>
  <div class="roomCards">${rooms.map(([,area,pax,price],j)=>`<article><a href="${href(suiteKeys[j])}"><div>${pic(['N08','H12','A38'][j])}</div><h3>${L(roomNames[j])}</h3></a>
   <div class="measure"><span>${I('space',17)}${area} m²</span><span>${I('people',18)}${pax} ${L('гости|guests|oaspeți')}</span>${L(j?'Град|City|Oraș':'Парк|Park|Parc')}</div>
   <div class="roomCost"><b data-cost="${j}">${price} €</b><a href="${href(suiteKeys[j])}">${L(details)}</a><a href="${href('book')}?room=${j}&amp;nights=1" data-choose>${L('Избери|Choose|Alege')}</a></div>
  </article>`).join('')}</div>
  <small class="note">${L('Ориентировъчни цени за целия престой. Свободните стаи и крайната цена ще видите при резервация.|Estimates for the full stay. You will see the free rooms and the final price when you book.|Estimări pentru întregul sejur. La rezervare vedeți camerele libere și prețul final.')}</small></section>`;
}
export function setupCompare(){
 let nights=1;
 const bar=document.querySelector('.numStay');if(!bar)return;
 const show=()=>{
  document.querySelectorAll('[data-cost]').forEach(b=>{b.textContent=nights*priceOf(+b.dataset.cost)+' €'});
  document.querySelectorAll('[data-choose]').forEach(a=>a.setAttribute('href',a.getAttribute('href').replace(/nights=\d+/,'nights='+nights)))
 };
 addEventListener('raya:content',show);
 bar.querySelectorAll('button').forEach(button=>button.onclick=()=>{
    nights=Math.min(30,Math.max(1,nights+Number(button.dataset.count)));show();
    bar.querySelector('output').value=nights;
    bar.querySelectorAll('button').forEach(b=>b.disabled=Number(b.dataset.count)<0?nights===1:nights===30);
 });
}
