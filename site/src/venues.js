// The restaurant and the events pages: one picture, a few tabs, and what to do
// next. Each tab has an address (/restaurant#garden, /events#business), and the
// team dinner has a page of its own that opens on the right tab.
import {ico as I} from './icons.js';
import {href,titleOf} from './routes.js';
import {vignette} from './vignettes.js';
import {gallery,pins} from './content.js';
import {content} from './live.js';
import {weekMenu,until,daysOff} from './today.js';
import {site} from './config.js';
import {file} from './env.js';
import {escape,each} from './i18n.js';

const albumName='Разгледай снимките|View photos|Vezi fotografiile';
const brochure='Оферта в PDF|Offer PDF|Oferta PDF';
const ask='Запитване|Enquire|Cerere';
const callUs='Обади се|Call us|Sună-ne';
const guides={
 events:[
  {id:'wedding',name:'Сватба|Wedding|Nuntă',headline:'Сватба в градината|A garden wedding|Nuntă în grădină',
   desc:'Кажете „да“ под арката на открито. За вечерята изберете градината или панорамния салон.|Exchange vows under the garden arch. Stay outdoors for dinner or move into the panoramic dining room.|Spuneți „da” sub arcada din grădină. Pentru cină, alegeți grădina sau salonul panoramic.',
   photos:['E28','E30','H00','B04','E29','A55'],pos:'51% 52%'},
  {id:'party',name:'Празник|Celebration|Petrecere',headline:'С близките ви|Family celebrations|În familie',
   desc:'Имен ден, рожден ден, кръщене или годишнина? Съберете близките си на дълга маса в салона, а през лятото и в беседка в градината.|A birthday, christening, name day or anniversary? Bring your family together at a long table indoors or, in summer, in a garden gazebo.|O zi de naștere, un botez, o onomastică sau o aniversare? Adunați-vă la o masă lungă în salon, iar vara într-un foișor din grădină.',
   photos:['N46','A55','R27','N33','H04','N21'],pos:'50% 54%'},
  {id:'business',name:'За фирми|Business|Companii',headline:'Среща и вечеря|Meetings & dinner|Întâlniri și cină',
   desc:'Съберете до 80 души за семинар в залата. Продължете с вечеря в ресторанта, до 150 гости.|Host up to 80 people for a seminar, then meet for dinner in the restaurant for up to 150 guests.|Organizați un seminar pentru 80 de persoane, apoi o cină la restaurant pentru până la 150 de invitați.',
   photos:['B06','N41','A66','N54','N12','E31'],pos:'50% 56%'}
 ],
 restaurant:[
  {id:'salon',name:'В салона|Indoors|În salon',headline:'Маса с гледка|A table with a view|O masă cu vedere',
   desc:'Риба и стекове на скара с гледка към Търново. Отворено всеки ден, с места за 150 гости.|Enjoy fresh fish and grilled steaks overlooking Veliko Tarnovo. Our dining room seats 150 and opens daily.|Pește și fripturi la grătar cu vedere spre Veliko Târnovo. Deschis zilnic, cu 150 de locuri.',
   photos:['N18','F03','F01','F04','N19','N16','H05','F02','F07','F08'],pos:'64% 52%'},
  {id:'garden',name:'Лятна градина|Summer garden|Grădina de vară',headline:'Вечеря в беседката|Dinner in the garden|Cină în foișor',
   desc:'Риба от езерото в парк „Света гора“, приготвена на барбекю. До 120 гости през топлите месеци.|Try fish from the lake in Sveta Gora Park, cooked over the grill. The garden seats 120 in the warmer months.|Încercați peștele din lacul parcului Sveta Gora, pregătit pe grătar. Grădina are 120 de locuri în sezonul cald.',
   photos:['R27','R19','R25','F03','R24','R23','R22','R20'],pos:'60% 48%'}
 ]
};
// What the team dinner page says instead of the general business text.
const dinner={headline:'Вечеря за екипа|Dinner for the team|Cină pentru echipă',
 desc:'55 € на човек за салата, основно, чийзкейк, домашен хляб, 50 мл ракия и безалкохолно. Шест менюта, едно от тях вегетарианско. До 150 гости.|€55 per person for salad, main course, cheesecake, homemade bread, 50 ml of rakia and a soft drink. Six menus, one of them vegetarian, for up to 150 guests.|55 € de persoană pentru salată, fel principal, cheesecake, pâine de casă, 50 ml de rachiu și o băutură răcoritoare. Șase meniuri, unul vegetarian, pentru până la 150 de invitați.',
 photos:['A66','N54','B06','E31','A55','N41'],pos:'50% 50%'};
const docLink=(name,L)=>`<a class="rgInk" target="_blank" rel="noopener noreferrer" data-file="${name}" href="${content.files[name]}">${L(brochure)}</a>`;
function fold(title,inside,L,id='',open=false){
 return `<details class="rgFold" ${id?'data-fold="'+id+'"':''} ${open?'open':''}><summary>${L(title)}${I('plus',18)}</summary><div>${inside}</div></details>`
}
const ornament=k=>`<div class="rgDivider" aria-hidden="true">${vignette(k)}${k==='events'?`<img class="rgArch" src="${file('entrance-ink.svg')}" width="920" height="394" alt="">`:''}</div>`;
function album(name,photos){
 const n=gallery.length;gallery.push(photos);pins.push(name);return n
}
// Days off, this week's menu, the garden: one line each, and nothing on a usual day.
const today=(L,i)=>{
 const off=daysOff(),week=weekMenu(),garden=content.now.garden;
 return [off&&L(off),!i&&week&&`<a href="${href('menu')}">${L(each(x=>x('Седмично меню|Weekly menu|Meniul săptămânii')+' '+x(until(week.to))))}</a>`,
  i&&garden&&L(garden==='open'?'Градината е отворена.|The garden is open.|Grădina este deschisă.':'В момента градината е затворена.|The garden is closed at the moment.|Momentan, grădina este închisă.')
 ].filter(Boolean).map(line=>`<p>${line}</p>`).join('')
};
/** The phone stays within reach of the thumb on pages people come to from an ad. */
export const callBar=(L,button)=>`<div class="callBar"><a href="tel:${site.phone}">${I('call',18)}${L(callUs)}</a><a href="${site.viber}">${I('chat',18)}Viber</a>${button}</div>`;
export function venuePage(key,h,{business,corporate=false}={}){
 const {pic,label,L,table}=h;
 const events=key==='events',first=corporate?2:0;
 const list=guides[key]=guides[key].map((o,i)=>corporate&&i===2?{...o,...dinner}:o);
 const albums=list.map(o=>album(o.headline,o.photos));
 const group=events?'Повод|Occasion|Ocazie':venueWord;
 const title=corporate?L(titleOf('corporate')):events?L(titleOf(key)):'Fish <i>&amp; Beef</i>';
 function actions(i){
  if(!events)return `<a class="rgPrimary" href="${href('menu')}${i?'?venue=garden':''}">${L('Виж менюто|View menu|Vezi meniul')}</a><button type="button" class="rgInk" data-table data-venue="${i}">${L(table)}</button>`;
  if(!i)return `<a href="${href('wedding')}" class="rgPrimary">${L('Планирай сватба|Plan a wedding|Planifică nunta')}</a>${docLink('weddings',L)}`;
  const phone=`<a class="rgInk" href="tel:${site.phone}">${I('call',17)}${L(callUs)}</a>`;
  return `<button type="button" class="rgPrimary" data-inquire="${i===1?2:1}">${L(ask)}</button>${phone}${i===2?docLink('corporate',L):''}`
 }
 return `<section class="rgVenue" id="${events?'planning':'rgDining'}" data-first="${first}" data-section="${list[first].id}">
 <div class="rgScene">
   ${list.map((o,i)=>`<button type="button" data-gallery="${albums[i]}" class="rgScenePhoto ${i===first?'lit':''}" style="--crop:${o.pos}" ${i===first?'':'inert'} ${label(albumName)}>
     ${pic(o.photos[0],o.headline,i===first?'chosen':'')}<b>${I('expand',20)}</b></button>`).join('')}
   <div class="rgLegend"><p>${events?'RAYA GARDEN':L('Ресторант|Restaurant|Restaurant')}</p><h1>${title}</h1></div>
 </div>
 <div class="rgBox">
  ${ornament(key)}
  <div class="rgTabs rgSwitch" role="tablist" ${label(group)}>${list.map((o,i)=>`<button type="button" role="tab" id="select-${o.id}" aria-controls="panel-${o.id}" aria-selected="${i===first}" tabindex="${i===first?0:-1}">${L(o.name)}</button>`).join('')}<b aria-hidden="true"></b></div>
  ${list.map((o,i)=>`<div class="rgPanel" role="tabpanel" id="panel-${o.id}" aria-labelledby="select-${o.id}" tabindex="0" ${i===first?'':'hidden'}>
    <h2>${L(o.headline)}</h2><p>${L(o.desc)}</p>
    ${events?'':`<div class="rgToday">${today(L,i)}</div>`}<div class="rgChoices">${actions(i)}</div>
    <div class="rgStrand">${o.photos.slice(1,4).map((photo,j)=>`<button data-gallery="${albums[i]}" data-match="${photo}" ${label('Снимка '+(j+2)+'|Photo '+(j+2)+'|Fotografie '+(j+2))}>${pic(photo,o.headline)}</button>`).join('')}</div>
    ${i===2?business(L,fold,corporate):!events&&i?`<a class="rgVenueTour" href="${href('home','#garden')}">${I('cube',17)}${L('Градината в 3D|Garden in 3D|Grădina în 3D')}</a>`:''}
   </div>`).join('')}
 </div></section>${events?callBar(L,`<button type="button" data-inquire="auto">${I('mail',18)}${L(ask)}</button>`):''}`
}
const venueWord='Място|Venue|Locație';
export function cellar(h){
 const {L,pic,label}=h;
 const title='Дегустация в Ялово|A tasting in Yalovo|Degustare la Yalovo';
 const index=album(title,['V54','V29','V31','V55','N63','V53','N61','V50','N32']);
 return `<section id="cellar" class="rgCellarVisit"><div class="rgCellarFrame"><button data-gallery="${index}" ${label(albumName)}>${pic('V54',title)}<b>${I('expand',20)}</b></button>${pic('V29','Лозята на Ялово|Vines at Yalovo|Podgoriile din Yalovo')}</div>
  <div class="rgBox" id="tastings">${ornament('winery')}<span class="rgDistance">${L('15 км от хотела|15 km from the hotel|15 km de hotel')}</span>
  <h2>${L(title)}</h2>
  <p>${L('Опитайте Гъмза, Мавруд и Памид с местни сирена и домашни сладка в старото училище на Ялово. Посещенията са с предварителна уговорка.|Taste Gamza, Mavrud and Pamid with local cheeses and homemade preserves in Yalovo’s old schoolhouse, by appointment.|La vechea școală din Yalovo, cu programare, degustați Gamza, Mavrud și Pamid cu brânzeturi locale și dulcețuri de casă.')}</p>
  <div class="rgChoices"><button type="button" class="rgPrimary" data-tasting="tasting">${L('Заяви дегустация|Request a tasting|Cere o degustare')}</button><a href="tel:${site.phone}" class="rgInk">${I('call',17)}${L(callUs)}</a><a href="${href('wines')}" class="rgInk">${L(titleOf('wines'))}</a></div>
  ${fold('Вечеря във винарната|Dinner at the winery|Cină la cramă',`<p>${L('За групи от 10 до 20 души с предварителна заявка. Пишете ни кога искате да дойдете и ще проверим дали е свободно.|For groups of 10 to 20, arranged in advance. Tell us when you would like to come and we will check the date.|Pentru grupuri de 10–20 de persoane, cu rezervare. Spuneți-ne când doriți să veniți și verificăm data.')}</p><button type="button" class="rgInk" data-tasting="dinner">${L('Заяви вечеря|Request a dinner|Cere o cină')}</button>`,L)}
  ${fold('Вината на Ялово|Wines of Yalovo|Vinurile din Yalovo',`<p>${L('Гроздето се бере на ръка. В някогашните класни стаи отлежават малки серии вина. Освен местните сортове ще откриете Каберне Совиньон, Мерло и Шардоне.|The grapes are picked by hand. Small batches age in former classrooms. Alongside local grapes, discover Cabernet Sauvignon, Merlot and Chardonnay.|Strugurii se culeg manual, iar vinurile se învechesc în loturi mici în fostele clase. Pe lângă soiurile locale, descoperiți Cabernet Sauvignon, Merlot și Chardonnay.')}</p><a class="rgInk" href="https://www.vinarnayalovo.com" target="_blank" rel="noopener noreferrer">Old School Wines</a>`,L)}
 </div></section>`
}

// Ads and newsletters can name the tab they are about: ?for=corporate as on
// the current site, or the campaign name in the address.
function fromAd(list){
 const q=new URLSearchParams(location.search),words=[q.get('for'),q.get('utm_campaign'),q.get('utm_content')].join(' ').toLowerCase();
 const id=/corporat|firm|business|company/.test(words)?'business':/name-?day|imen|birthday|rojden|family|party|celebrat/.test(words)?'party':/wedding|svat/.test(words)?'wedding':'';
 return list.findIndex(o=>o.id===id)
}
export function setupVenue(key,{requests,L,localLinks}){
 const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-inquire]');if(!b)return;
  const n=b.dataset.inquire==='auto'?({wedding:0,party:2,business:1})[q('.rgVenue')?.dataset.section]??2:+b.dataset.inquire;
  requests.eventDialog(n,{menu:b.dataset.menu,venue:n===1&&q('[data-fold="meeting"]')?.open&&!q('[data-fold="dinner"]').open?'conference':''})
 });
 if(!guides[key])return;
 const root=q('.rgVenue'),tabs=all('.rgSwitch button'),line=q('.rgSwitch b'),photos=all('.rgScenePhoto'),panels=all('.rgPanel');
 const list=guides[key],first=+root.dataset.first;
 let active=first;
 const pos=()=>{const el=tabs[active];line.style.width=el.offsetWidth+'px';line.style.transform='translateX('+el.offsetLeft+'px)'};
 function select(i,save=false,focus=false){
   active=(i+list.length)%list.length;
   tabs.forEach((tab,j)=>{
     const on=active===j;
     tab.setAttribute('aria-selected',on);tab.tabIndex=on?0:-1;
     panels[j].hidden=!on;photos[j].classList.toggle('lit',on);photos[j].inert=!on;
   });
   root.dataset.section=list[active].id;
   if(key==='restaurant'){
     const book=q('.navright [data-table]');if(book)book.dataset.venue=active;
     q('.rgSideLinks a').setAttribute('href',q('.rgPanel:not([hidden]) a.rgPrimary').getAttribute('href'))
   }
   if(save)history.replaceState(null,'',location.pathname+location.search+(active===first?'':'#'+list[active].id));
   if(focus)tabs[active].focus({preventScroll:true});
   pos()
 }
 const news=all('.rgToday');
 if(news.length)addEventListener('raya:content',()=>news.forEach((el,i)=>{el.innerHTML=today(L,i);localLinks(el)}));
 const resize=new ResizeObserver(pos);
 resize.observe(q('.rgSwitch'));tabs.forEach(b=>resize.observe(b));
 tabs.forEach((b,i)=>{
   b.onclick=()=>select(i,true);
   b.onkeydown=e=>{
     const x={Home:0,End:tabs.length-1,ArrowRight:i+1,ArrowLeft:i-1}[e.key];
     if(x!=null){e.preventDefault();select(x,true,true)}
   }
 });
 let start=null,skip=false;
 const scene=q('.rgScene');
 scene.addEventListener('pointerdown',e=>{
   skip=false;start=null;if(e.button!==0||!e.isPrimary)return;
   start=[e.clientX,e.clientY];e.target.closest('button')?.setPointerCapture(e.pointerId)
 });
 scene.addEventListener('pointercancel',()=>{start=null});
 scene.addEventListener('pointerup',e=>{
   if(!start)return;
   const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
   if(Math.abs(dx)>Math.max(40,Math.abs(dy)*1.35)){skip=true;select(active+(dx<0?1:-1),true)}
 });
 scene.addEventListener('click',e=>{if(skip&&e.detail){e.preventDefault();e.stopPropagation()}skip=false},true);
 function route(){
   const value=location.hash.slice(1);
   if(key==='events'&&value==='planner'){location.replace(q('.rgPanel a.rgPrimary').href);return}
   const inside=key==='events'&&['meeting','dinner'].includes(value),named=list.findIndex(c=>c.id===(inside?'business':value));
   select(named>=0?named:Math.max(first,fromAd(list)));
   if(inside){
     const details=q('[data-fold="'+value+'"]');
     details.open=true;requestAnimationFrame(()=>details.scrollIntoView({block:'start',behavior:'instant'}))
   }
 }
 route();
 window.addEventListener('hashchange',route)
}
