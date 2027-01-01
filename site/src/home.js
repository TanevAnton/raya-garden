import {skyline} from './skyline.js';
import {ico} from './icons.js';
import {gallery,pins,park,city} from './content.js';
import {href,titleOf,navKeys} from './routes.js';
import {route,social} from './sections.js';
import {site} from './config.js';
import {file} from './env.js';
import {each} from './i18n.js';

const chapters=[
 {
   tab:'Стаи|Rooms|Camere',icon:'sun',moment:'Сутрин|Morning|Dimineața',
   title:'Стаи и апартаменти|Rooms & suites|Camere și apartamente',
   copy:'Сутрешно кафе с гледка към парка или на балкона над Търново.|Morning coffee with a park view or on a balcony above Veliko Tarnovo.|Cafeaua de dimineață cu vedere spre parc sau de pe balcon, deasupra orașului.',
   page:'hotel',primary:'Виж стаите|Explore rooms|Vezi camerele',secondary:'Резервирай|Book a room|Rezervă',to:'book',
   photos:['H12','H10','H14','A34','H00'],position:'53% 54%'
 },
 {
   tab:'Ресторант|Dining|Restaurant',icon:'day',moment:'По обяд|Midday|La prânz',
   title:'Fish & Beef',copy:'Обяд до панорамните прозорци с гледка към стария град.|Take a seat by the windows for lunch overlooking the old town.|Alegeți o masă lângă fereastră pentru un prânz cu vedere spre orașul vechi.',
   page:'restaurant',primary:'За ресторанта|The restaurant|Restaurantul',secondary:'Виж менюто|View menu|Vezi meniul',to:'menu',
   photos:['N18','F03','N16','F02','H04','F04'],position:'73% 52%'
 },
 {
   tab:'Градина|Garden|Grădină',icon:'sun',moment:'По залез|Sunset|La apus',
   title:'Лятна градина|Summer garden|Grădina de vară',
   copy:'Съберете се за вечеря в беседка край барбекюто.|On warm evenings, gather in a garden gazebo for dinner by the barbecue.|În serile calde, luați cina într-un foișor din grădină, lângă grătar.',
   page:'garden',primary:'Виж градината|See the garden|Vezi grădina',secondary:'Запази маса|Book a table|Rezervă o masă',to:'table',
   photos:['R27','B04','R19','R25','R24'],position:'65% 48%'
 },
 {
   tab:'Събития|Events|Evenimente',icon:'moon',moment:'Вечер|Evening|Seara',
   title:'Сватби и събития|Weddings & events|Nunți și evenimente',
   copy:'Изберете място за празника, меню и стаи за гостите си.|Choose a venue for your celebration, a menu and rooms for your guests.|Alegeți locul petrecerii, meniul și camerele pentru invitați.',
   page:'events',primary:'Виж събитията|View events|Evenimente',secondary:'Планирай сватба|Plan a wedding|Planifică nunta',to:'wedding',
   photos:['E28','N46','E30','A55','N33'],position:'55% 52%'
 }
];
const vineyard='Винарна Ялово|Yalovo Winery|Crama Yalovo';
const viewPhotos='Разгледай снимките|View photos|Vezi fotografiile';
function addSet(title,ids){
  const n=gallery.length;
  gallery.push(ids);pins.push(title);return n
}
export function homeStory({pic,label,L}){
 const sets=chapters.map(c=>addSet(c.title,c.photos));
 const cellar=addSet(vineyard,['V29','W39','V54','V31','V55']);
 const tabset='Един ден в RAYA|A day at RAYA|O zi la RAYA';
 const first='Един ден|A day|O zi',last='в RAYA|at RAYA|la RAYA';
 const guide=(id,name,type)=>`<a href="${href(id)}">${ico(type,21)}${L(name)}</a>`;
 return `<section id="explore" tabindex="-1" class="rgDay" aria-labelledby="dayTitle" data-time="0">
  <div class="rgIntro">
    ${skyline()}
    <h2 id="dayTitle">${L(first)} <i>${L(last)}</i></h2>
    <div class="rgTabs" role="tablist" ${label(tabset)}>
       ${chapters.map((c,i)=>`<button type="button" role="tab" id="dayTab${i}" aria-selected="${!i}" aria-controls="dayPanel${i}" tabindex="${i?-1:0}">${L(c.tab)}</button>`).join('')}
       <b aria-hidden="true"></b>
    </div>
  </div>
  <div class="rgPhotography">
   ${chapters.map((c,i)=>`<button type="button" class="rgShot${!i?' now':''}" style="--focal:${c.position}" data-gallery="${sets[i]}" ${i?'inert':''} ${label(each(t=>t(c.moment)+': '+t(viewPhotos).toLowerCase()))}>
    ${pic(c.photos[0],c.title)}
    <i class="rgMoment">${ico(c.icon,22)}${L(c.moment)}</i><b>${ico('expand',19)}</b>
    </button>`).join('')}
  </div>
  <div class="rgDetails">
    ${chapters.map((c,i)=>`<section role="tabpanel" tabindex="0" aria-labelledby="dayTab${i}" id="dayPanel${i}" ${i?'hidden':''}>
      <h3>${L(c.title)}</h3><p>${L(c.copy)}</p>
      <div class="rgChoices"><a class="rgPrimary" href="${href(c.page)}">${L(c.primary)}</a>
      ${c.to==='table'?`<button class="rgInk" data-table data-venue="1">${L(c.secondary)}</button>`:`<a class="rgInk" href="${href(c.to)}">${L(c.secondary)}</a>`}</div>
    </section>`).join('')}
  </div>
  <div class="rgShortcuts">
    ${guide('gallery',titleOf('gallery'),'photo')}
    ${guide('offers',titleOf('offers'),'document')}
    ${guide('explore',titleOf('explore'),'map')}
  </div>
 </section>
 <section class="rgOutings" id="nearby" ${label('Около хотела|Around the hotel|În apropierea hotelului')}>
  <div class="rgCellar">
    <button class="rgVines" type="button" data-gallery="${cellar}" ${label('Снимки от Ялово|Yalovo photographs|Fotografii din Yalovo')}>
      <span>${pic('V29','Лозята по залез|Vineyard at sunset|Via la apus')}</span>
      <span>${pic('W39','Сред бъчвите в Ялово|The barrel cellar at Yalovo|Printre butoaiele de la Yalovo')}</span>
      <b>${ico('photo',20)}</b>
    </button>
    <div class="rgCellarCopy">
      <p class="rgWhere">${ico('wine',21)}${L('На 15 км от хотела|15 km from the hotel|La 15 km de hotel')}</p>
      <h2>${L('Винарна|Yalovo|Crama')} <i>${L('Ялово|Winery|Yalovo')}</i></h2>
      <p>${L('В старото училище на село Ялово днес отлежават вина. Опитайте Гъмза и Памид с местни сирена и домашни сладка.|Wine now ages in Yalovo’s old schoolhouse. Taste Gamza and Pamid with local cheeses and homemade preserves.|În vechea școală din Yalovo se învechesc acum vinuri. Degustați Gamza și Pamid cu brânzeturi locale și dulcețuri de casă.')}</p>
      <a class="rgInk" href="${href('winery')}">${L('Посети винарната|Visit the winery|Vizitează crama')}</a>
    </div>
  </div>
  <div class="rgPark">
    <div class="rgView">${pic('N05','Панорама към Велико Търново|View over Veliko Tarnovo|Panoramă spre Veliko Târnovo')}</div>
    <div class="rgParkCopy"><p class="rgWhere">${ico('pin',20)}${L(city)}</p>
    <h2>${L(park)}</h2>
    <p>${L('Поемете пеша от хотела по сенчестите алеи с гледка към града.|Follow the shaded paths from the hotel to views across the city.|Porniți de la hotel pe aleile umbrite, cu vedere spre oraș.')}</p>
    <a class="rgPrimary" href="${href('park')}">${L('Места за разходка|Explore local walks|Locuri de plimbare')}</a></div>
  </div>
 </section>`
}

export function adaptFooter(){
 const wide=matchMedia('(min-width: 950px)');
 const navigation=document.querySelector('.rgFootMenu');
 const adapt=()=>{navigation.open=wide.matches};
 adapt();wide.addEventListener?.('change',adapt);
}
export function startDay(){
 const wrap=document.getElementById('explore');
 const tabs=[...wrap.querySelectorAll('[role=tab]')],panels=wrap.querySelectorAll('[role=tabpanel]');
 const line=wrap.querySelector('.rgTabs b'),stage=wrap.querySelector('.rgPhotography');
 const photos=stage.querySelectorAll('.rgShot');
 let active=0,origin=null,blockClick=false;
 const align=()=>{
   const tab=tabs[active];line.style.width=tab.offsetWidth+'px';line.style.transform='translateX('+tab.offsetLeft+'px)'
 };
 function select(index,focus=false){
   active=(index+tabs.length)%tabs.length;
   wrap.dataset.time=String(active);
   tabs.forEach((tab,i)=>{
     const on=i===active;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;
     panels[i].hidden=!on;photos[i].classList.toggle('now',on);photos[i].inert=!on;
   });
   align();
   if(focus)tabs[active].focus({preventScroll:true})
 }
 tabs.forEach((tab,i)=>{
   tab.onclick=()=>select(i);
   tab.onkeydown=e=>{
     const idx={Home:0,End:tabs.length-1,ArrowRight:i+1,ArrowLeft:i-1}[e.key];
     if(idx!=null){e.preventDefault();select(idx,true)}
   }
 });
 new ResizeObserver(align).observe(wrap.querySelector('.rgTabs'));
 const watch=new ResizeObserver(align);tabs.forEach(t=>watch.observe(t));align();
 // Allow vertical scrolling and pinch-zoom throughout the photograph.
 stage.onpointerdown=e=>{
    blockClick=false;
    if(e.button!==0||!e.isPrimary){origin=null;return}
    origin=[e.clientX,e.clientY,e.pointerId];
    e.target.closest('.rgShot')?.setPointerCapture(e.pointerId)
 };
 stage.onpointercancel=()=>{origin=null};
 stage.onpointerup=e=>{
   if(!origin||origin[2]!==e.pointerId)return;
   const dx=e.clientX-origin[0],dy=e.clientY-origin[1];origin=null;
   if(Math.abs(dx)>Math.max(34,Math.abs(dy)*1.3)){
     blockClick=true;select(active+(dx<0?1:-1))
   }
 };
 stage.addEventListener('click',e=>{
   if(blockClick&&e.detail){e.preventDefault();e.stopPropagation()}
   blockClick=false
 },true);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const parkView=document.querySelector('.rgView');
 let inView=false,scheduled=false;
 function move(){
    scheduled=false;
    if(!inView||reduce.matches){parkView.style.removeProperty('--drift');return}
    const rect=parkView.getBoundingClientRect();
    parkView.style.setProperty('--drift',Math.max(-1,Math.min(1,(rect.top+rect.height*.5-innerHeight*.5)/innerHeight)).toFixed(3));
 }
 function request(){if(inView&&!scheduled){scheduled=true;requestAnimationFrame(move)}}
 new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;request()}).observe(parkView);
 window.addEventListener('scroll',request,{passive:true});reduce.addEventListener?.('change',move)
}

export function homeFooter({label,L,book},home=true){
 const explore='Навигация|Explore the site|Navigare';
 const outside=(url,name)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`;
 return `<footer id="contact" class="rgFooter">
 ${home?`<div class="rgArrival">
   <a class="rgSketch" href="${href('home','#logo')}" ${label('Виж входа в 3D|View the entrance in 3D|Vezi intrarea în 3D')}><img src="${file('entrance-ink.svg')}" width="920" height="394" loading="lazy" decoding="async" alt=""></a>
   <div><h2>${L('Парк хотел RAYA Garden|RAYA Garden Park Hotel|Hotel Parc RAYA Garden')}</h2>
   <p>${L(park)}, 5000 ${L(city)}</p>
   <div class="rgReach">
     <a href="tel:${site.phone}">${ico('call',18)}${site.phoneWorld}</a>
     <a href="mailto:${site.email}">${ico('mail',18)}${site.email}</a>
   </div>
   <div class="rgChoices"><a class="rgPrimary" href="${href('book')}">${L(book)}</a>
     <a class="rgInk" target="_blank" rel="noopener noreferrer" href="${route}">${ico('pin',18)}${L('Упътване|Directions|Indicații')}</a>
   </div></div>
 </div>`:`<div class="rgMiniReach"><a href="tel:${site.phone}">${ico("call",18)}${site.phoneWorld}</a><a href="mailto:${site.email}">${ico("mail",18)}${site.email}</a>${outside(route,ico("pin",18)+L("Упътване|Directions|Indicații"))}</div>`}
 <div class="rgTail">
  <details class="rgFootMenu"><summary>${L(explore)}${ico('plus',22)}</summary>
    <div><a href="${home?'#tour':href('home','#tour')}">${L('3D обиколка|3D tour|Tur 3D')}</a>
     ${[...navKeys,'park','visit','explore'].map(k=>`<a href="${href(k)}">${L(titleOf(k))}</a>`).join('')}</div>
  </details>
  <div class="rgSocial">${social.map(([n,url])=>outside(url,n)).join('')}<a class="rgUp" href="#top" ${label('Към началото|Back to top|Înapoi sus')}>${ico('down',22)}</a></div>
  <div class="rgLegal"><a href="${href('privacy')}">${L(titleOf('privacy'))}</a><a href="${href('cookies')}">${L(titleOf('cookies'))}</a><button type="button" data-cookies>${L('Настройки за бисквитки|Cookie settings|Setări cookie-uri')}</button></div>
  <small>© RAYA Garden · ${L(site.company.bg+'|'+site.company.en+'|'+site.company.ro)}. ${L('3D моделът и пейзажът са илюстративни.|The 3D model and landscape are illustrative.|Modelul 3D și peisajul sunt ilustrative.')}</small>
 </div></footer>`
}
