// Every page starts here. The text is already in the HTML (see prerender.mjs);
// this draws the same page again in memory, replaces what differs, if anything
// does, and then brings it to life.
import {DEMO,STAGING,PRERENDER,file} from './env.js';
import {langs,language,setLanguage,t,L,escape,label,inLanguage,isInside} from './i18n.js';
import {loadPhotos,loadBehind,renewPhotos} from './photos.js';
import {site} from './config.js';
import {setupVenue} from './venues.js';
import {startDay,adaptFooter} from './home.js';
import {attachArt} from './objects.js';
import {setupCompare} from './concierge.js';
import {directory,activateDirectory,navigation} from './guide.js';
import {wireDetails} from './detail.js';
import {pages} from './pages.js';
import {resolveEntry,href,navKeys,suiteKeys,tourKeys,titleOf,parentKey,layoutKey,eventSlug} from './routes.js';
import {sections,roomPhotos} from './sections.js';
import {ico as I} from './icons.js';
import {roomNames,dayparts,pins,gallery,city,actions} from './content.js';
import {makeRequests} from './requests.js';
import {makeStay} from './stay.js';
import {prepareTour} from './tour-start.js';
import {content,keepFresh} from './live.js';
import {askConsent,answered} from './consent.js';
import {countPage} from './count.js';
import {startTracking} from './track.js';
import {listenToClock,loadClock,clockSpeaks,returningToBooking} from './clock.js';

const key=resolveEntry(),isHome=key==='home',slug=key==='event'?eventSlug(location.pathname):'';
// A form is only ever sent by our own code. Without this, one that failed to
// start would put the guest's details into the address bar.
document.addEventListener('submit',event=>event.preventDefault(),true);
document.body.dataset.page=layoutKey(key);
document.body.classList.toggle('innerPage',!isHome);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
pins.push(pins[0]);gallery.push(roomPhotos.flat());gallery[1].push('N16','N19');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

const pic=(name,alt='',cls='')=>`<img draggable="false" class="${cls}" data-img="${name}" alt="${escape(t(alt))}" data-alt="${escape(alt)}">`;
const close='Затвори|Close|Închide',book='Резервирай стая|Book a room|Rezervă o cameră',table='Запази маса|Book a table|Rezervă o masă',tourName='Разгледай в 3D|Explore in 3D|Explorează în 3D';
const btns=(arr,attr,on=0,cls='tabline')=>`<div class="${cls}">${arr.map((x,i)=>`<button data-${attr}="${i}" aria-pressed="${i===on}">${L(x)}</button>`).join('')}</div>`;
const iconButton=(ic,name,a,sz=20)=>`<button class="ic" ${label(name)} ${a}>${I(ic,sz)}</button>`;
const brand=`<a class="brand" href="${href('home')}" aria-label="RAYA Garden"><i></i><span>RAYA GARDEN</span></a>`;
const helpers={pic,label,L,btns,iconButton,brand,table,book,tour:tourName};

const camButtons=[['minus','out','Отдалечи|Zoom out|Micșorează'],['plus','in','Приближи|Zoom in|Mărește'],['spin','spin','Автоматично завъртане|Auto rotate|Rotire automată']];
const locations=['Хотел|Hotel|Hotel','Ресторант|Restaurant|Restaurant','Градина|Garden|Grădină'];
const bearings=['Панорама|Overview|Panoramă','Вход|Entrance|Intrare','Отгоре|Overhead|De sus'];
const stories=[
 ['Парк хотел|Park hotel|Hotel Parc','Хотелът|The hotel|Hotelul','Събуди се с гледка към парка или към стария град.|Wake up to the park or the rooftops of the old town.|Trezește-te cu vedere spre parc sau spre orașul vechi.'],
 ['Fish & Beef','Ресторантът|The restaurant|Restaurantul','Вечеря на панорамната тераса по залез.|Dinner on the panoramic terrace at sunset.|Cină pe terasa panoramică la apus.'],
 ['Събития|Events|Evenimente','Градината|The garden|Grădina','Празнувай под светлините на градината.|Gather under the garden lights.|Sărbătorește sub luminile grădinii.']
];
const views=['H01','R24','R27'],viewCentre=[.42,.70,.65];
// The stage of the 3D tour. Pictures with data-src wait for the tour itself.
const stage=()=>`<div id="journey" class="tourIdle"><section id="tour" class="stage" data-mode="1">
 <div class="horizon" aria-hidden="true">${[0,1,2].map(n=>`<img draggable="false" alt="" data-src="mood${n}.webp">`).join('')}</div>
 <div class="orbit" tabindex="0" role="application" ${label('3D модел. Завърти го със стрелките, приближи с плюс, отдалечи с минус.|3D model. Arrow keys rotate, plus and minus zoom.|Model 3D. Rotește cu săgețile, mărește cu plus sau minus.')}><canvas></canvas></div>
 <div class="posterScene" aria-hidden="true"></div>
 ${views.map((x,i)=>`<img class="visit" alt="" aria-hidden="true" draggable="false" style="object-position:${viewCentre[i]*100}% 50%;transform-origin:${viewCentre[i]*100}% 50%" data-src="visit-${x}.webp">`).join('')}
 <div class="glass" aria-hidden="true"></div>
 <div class="motes" aria-hidden="true">${Array.from({length:31},(_,i)=>`<i style="left:${(i*53.47)%100}%;top:${56+(i*32.23)%47}%;--i:${i%7};--d:-${(i*.747)%8}s"></i>`).join('')}</div>
 ${locations.map((name,i)=>`<button hidden class="pin" data-focus="${i}" ${label(name)}><i></i><span>${L(name)}</span></button>`).join('')}
 <div id="intro">
   <p class="eyebrow">${L('Парк хотел|Park Hotel|Hotel Parc')}<em></em>${L(city)}</p>
   <h1>RAYA <i>Garden</i></h1>
   <div class="startChoice"><button id="begin"><span class="reel">${I('play',22)}</span><span>${L('3D обиколка|3D tour|Tur 3D')}<small>${L('30 секунди|30 seconds|30 de secunde')}</small></span></button><a class="skipFilm" href="#explore">${L('Пропусни обиколката|Skip tour|Sari peste tur')}</a></div>
 </div>
 <div class="sceneInfo" hidden></div>
 <div class="stops">${stories.map(([sub,head],n)=>`<article inert class="stop">
    <div><p class="eyebrow">${L(sub)}</p><h2>${L(head)}</h2></div>
    <div class="cinemaLinks"><a href="${href(tourKeys[n])}">${L(actions[n])}</a><button data-gallery="${n}" data-match="${views[n]}">${I('photo',19)}${L('Снимки|Photos|Fotografii')}</button></div>
 </article>`).join('')}</div>
 <div class="loadCaption" aria-live="polite">${L('Зареждане на 3D модела|Loading the 3D model|Se încarcă modelul 3D')}</div>
 <div class="retry">${L('Моделът не се зареди.|The model could not load.|Modelul nu s-a încărcat.')} <button id="retry">${L('Опитай отново|Retry|Încearcă din nou')}</button></div>
 <div class="screenBar">
    <div class="times">${dayparts.map((d,i)=>`<button data-day="${i}" aria-pressed="${i===1}">${I(d[1],20)}${L(d[2])}</button>`).join('')}</div>
    <div class="camtools">
     <div class="vantage">
       ${iconButton('cube',bearings[0],'data-bearing="0" aria-pressed="true"')}
       ${iconButton('portal',bearings[1],'data-bearing="1" aria-pressed="false"')}
       ${iconButton('map',bearings[2],'data-bearing="2" aria-pressed="false"')}
     </div>
     <div class="optics">${camButtons.map(([ic,id,n])=>iconButton(ic,n,'data-cam="'+id+'" '+(id==='spin'?'aria-pressed="false"':''))).join('')}</div>
     ${iconButton('expand','На цял екран|Expand view|Ecran complet','id="big"')}
    </div>
 </div>
 <div class="bareNav">${locations.map((a,n)=>`<button data-focus="${n}">${L(a)}</button>`).join('')}</div>
 <button class="scrollCue" id="startScroll"><i></i>${L('Превърти за обиколка|Scroll to explore|Derulează pentru tur')}</button>
 <div class="compare" hidden role="group" ${label('Сравни модела със снимката|Compare the model and photo|Compară modelul cu fotografia')}>
    <button data-layer="mesh" aria-pressed="false">${I('cube',17)}3D</button>
    <button data-layer="photo" aria-pressed="true">${I('photo',17)}${L('Снимка|Photo|Fotografie')}</button>
 </div>
 <div class="filmBar" hidden>
   <div class="transport">
     ${iconButton('left','Назад|Back|Înapoi','id="prevScene"')}
     ${iconButton('play','Пусни|Play|Redă','id="pauseScene"')}
     ${iconButton('right','Напред|Next|Următor','id="nextScene"')}
   </div>
   <div class="strips">${locations.map((a,i)=>`<button data-jump="${i}">${L(a)}<i></i></button>`).join('')}</div>
   <button id="leave">${I('cube',19)}${L('Панорама|Overview|Panoramă')}</button>
 </div>
</section></div>`;

const navItem=n=>`<a href="${href(n)}" ${parentKey(key)===n?'class="here" aria-current="page"':''}>${L(titleOf(n))}</a>`;
const bookButton=()=>parentKey(key)==='restaurant'?`<button type="button" class="book" data-table ${label(table)}>${I('fork',18)}${L(table)}</button>`:
 `<a href="${href('book')}${suiteKeys.includes(key)?'?room='+suiteKeys.indexOf(key):''}" class="book">${I('calendar',18)}${L(book)}</a>`;
const shell=web=>`
<a class="accessSkip" href="${isHome?'#explore':'#maincontent'}">${L('Към съдържанието|Skip to content|Sari la conținut')}</a>
<header id="mast"><div class="headerinner">
${brand}<nav>${navKeys.map(navItem).join('')}</nav><div class="navright">
<div class="languages"><button aria-expanded="false" id="langBtn" ${label('BG: смени езика|EN: change language|RO: schimbă limba')}><span>${langs[language()].toUpperCase()}</span>${I('down',15)}</button>
<div id="langMenu" class="drop" hidden>${['Български','English','Română'].map((l,i)=>`<button data-lang="${i}" lang="${langs[i]}">${l}</button>`).join('')}</div></div>
${bookButton()}${iconButton('menu',navigation,'id="navButton" aria-controls="drawer" aria-expanded="false"',26)}</div></div>
<nav id="drawer" hidden ${label(navigation)}>${directory(helpers,key)}</nav></header>
<main id="maincontent" tabindex="-1">
${isHome?stage():''}${web.contents}</main>${web.footer}
<dialog id="modal"><div id="inside"></div>${iconButton('close',close,'data-close')}</dialog>`;

// The title in the three languages waits on the <title> element itself.
function nameTab(){const all=JSON.parse($('title').dataset.all||'[]');if(all[language()])document.title=all[language()]}
function localLinks(root=document){
 root.querySelectorAll('a[href]').forEach(a=>{const to=a.getAttribute('href');if(isInside(to))a.setAttribute('href',inLanguage(to))})
}

(async()=>{
 const web=await pages(key,sections(helpers),helpers,slug);
 const sheet=document.createElement('template'),app=$('#app');
 sheet.innerHTML=shell(web);
 loadPhotos(sheet.content,true);localLinks(sheet.content);
 if(app.innerHTML!==sheet.innerHTML)app.replaceChildren(document.importNode(sheet.content,true));
 if(web.title)$('title').dataset.all=JSON.stringify(web.title.split('|').map(x=>x+' | RAYA Garden'));
 nameTab();
 // One page answers every wrong address, whatever the language asked for.
 document.documentElement.lang=langs[language()];
 if(PRERENDER){window.__RAYA_READY__=true;return}
 start(web)
})();

function start(web){
 activateDirectory();adaptFooter();attachArt(key,helpers);loadPhotos($('#app'),true);loadBehind();setupCompare();
 const modal=$('#modal'),scene=$('#tour'),intro=$('#intro'),panel=$('.sceneInfo');
 if(isHome)startDay();
 const asLocked=()=>document.documentElement.classList.toggle('lock',modal.open||!!scene?.classList.contains('big'));
 function openModal(html,cls=''){
  journey.pause();
  modal.className=cls;$('#inside').innerHTML=html;loadPhotos($('#inside'));localLinks($('#inside'));
  const head=$('#inside h2,#inside h3');
  if(head){head.id='dialog-title';head.tabIndex=-1;modal.setAttribute('aria-labelledby',head.id)}
  if(!modal.open)modal.showModal();
  if(head)head.focus({preventScroll:true});
  modal.scrollTop=0;asLocked()
 }
 modal.onclose=asLocked;
 // A press that begins inside (selecting text, say) and ends outside keeps it open.
 let outside=false;
 const isOutside=e=>{const r=modal.getBoundingClientRect();return e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};
 modal.addEventListener('pointerdown',e=>{outside=isOutside(e)});
 modal.addEventListener('click',e=>{if(outside&&isOutside(e))modal.close()});
 const activate=(attr,index)=>$$('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(+b.getAttribute('data-'+attr)===index)));

 // ── the 3D tour ──
 let viewer=null,journey={pause(){},play(){},go(){},returnHome(){},active:false,index:0},selected=-1;
 const tour=scene&&prepareTour(scene,{choose,onPlay:on=>{
  const b=$('#pauseScene'),name=on?'Пауза|Pause|Pauză':'Продължи|Resume|Continuă';
  b.innerHTML=I(on?'pause':'play');b.dataset.label=name;b.title=t(name);b.setAttribute('aria-label',t(name))
 }});
 addEventListener('raya:tour',()=>{journey=tour.journey;viewer=tour.viewer});
 const signTitle='Логото отблизо|Sign close-up|Sigla de aproape';
 function timeOfDay(n){activate('day',n);viewer?.atmosphere(n)}
 function choose(n,bearing=0){
  scene.classList.remove('signFocus');if(n!==0&&location.hash==='#logo')history.replaceState(null,'',location.pathname+location.search);
  selected=n;viewer?.focus(n,bearing);activate('bearing',n<0?bearing:-1);activate('focus',n);
  scene.classList.toggle('detail',n>=0);scene.classList.toggle('clear',n<0&&bearing!==0);
  intro.hidden=n>=0||bearing!==0;panel.hidden=n<0;
  if(n<0){panel.innerHTML='';return}
  const [,head,body]=stories[n];
  panel.innerHTML=`<article>
   <button class="backtoscene" data-bearing="0">${I('cube',18)}${L(bearings[0])}</button>
   <h2>${L(head)}</h2><p class="captionIntro">${L(body)}</p>
   <div class="cinemaLinks"><a href="${href(tourKeys[n])}">${L(actions[n])}</a><button data-gallery="${n}">${I('photo',19)}${L('Снимки|Photos|Fotografii')}</button></div>${n===0?`<button id="seeSign" aria-pressed="false">${I('expand',17)}${L(signTitle)}</button>`:''}</article>`;
  localLinks(panel)
 }
 function inspect(on,instant=false){
  const control=$('#seeSign');if(!control)return;
  control.innerHTML=I(on?'portal':'expand',17)+L(on?'Целият вход|Wider view|Vedere de ansamblu':signTitle);
  control.setAttribute('aria-pressed',String(on));
  scene.classList.toggle('signFocus',on);viewer?.inspectLogo(on,instant);
  if(!instant)history.replaceState(null,'',location.pathname+location.search+(on?'#logo':''))
 }
 if(scene){
  if(location.hash==='#logo')scene.classList.add('initialSign');
  $('#begin').onclick=()=>tour.when(()=>journey.play());
  $('#startScroll').onclick=()=>journey.go(.92);
  $('#retry').onclick=()=>location.reload();
  $('#pauseScene').onclick=()=>journey.play();
  $('#prevScene').onclick=()=>journey.go(journey.index===0?0:journey.index-.09);
  $('#nextScene').onclick=()=>{
   if(journey.index===2&&scrollY>($('#journey').offsetHeight-scene.offsetHeight)*.89)scrollToPart('#explore');
   else journey.go(Math.min(2.92,journey.index+1.92))
  };
  $('#leave').onclick=()=>{journey.returnHome();choose(-1)};
  $('#big').onclick=()=>full(!scene.classList.contains('big'))
 }
 let savedY=0;
 function full(on){
  if(on)savedY=scrollY;
  scene.classList.toggle('big',on);
  $('#big').innerHTML=I(on?'close':'expand');
  $('#big').setAttribute('aria-label',on?t(close):$('#big').title);
  for(const e of $$('header,main>section:not(#tour),footer'))e.inert=on;
  asLocked();viewer?.expand(on);
  if(on)$('#big').focus({preventScroll:true});else scrollTo({top:savedY,behavior:'instant'})
 }

 // ── moving around ──
 function scrollToPart(hash){
  journey.pause();
  if(scene?.classList.contains('big'))full(false);
  if(modal.open)modal.close();
  drawer(false);
  if(hash==='#top'){scrollTo({top:0,behavior:'instant'});return}
  if(hash==='#home'||hash==='#tour'){if(tour?.ready){journey.returnHome();choose(-1)}else scrollTo({top:0,behavior:'instant'});return}
  const part=$(hash);if(!part)return;
  part.classList.add('in');
  if(hash==='#maincontent'||hash==='#explore')part.focus({preventScroll:true});
  part.scrollIntoView({block:'start',behavior:reduced.matches||Math.abs(part.getBoundingClientRect().top)>innerHeight*1.35?'instant':'smooth'})
 }
 function drawer(show){
  if(show){journey.pause();locale(false)}
  document.documentElement.classList.toggle('directoryOn',show);
  $('main').inert=show;$('footer').inert=show;
  $('#drawer').hidden=!show;$('#mast').classList.toggle('show',show);
  const b=$('#navButton'),name=show?close:navigation;
  b.innerHTML=I(show?'close':'menu',26);b.setAttribute('aria-expanded',String(show));
  b.dataset.label=name;b.setAttribute('aria-label',t(name));b.title=t(name)
 }
 function locale(open){$('#langMenu').hidden=!open;$('#langBtn').setAttribute('aria-expanded',String(open))}
 function translate(n){
  setLanguage(n);
  const url=new URL(location.href);
  url.searchParams.set('lang',langs[n]);
  if(!DEMO)history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  try{localStorage.setItem('raya.lang',langs[n])}catch{}
  document.documentElement.lang=langs[n];
  $('#langBtn span').textContent=langs[n].toUpperCase();
  nameTab();localLinks();clockSpeaks();write()
 }
 // Every text on the page, in the guest's language.
 function write(){
  $$('[data-langtext]').forEach(x=>{x.textContent=t(x.dataset.langtext)});
  $$('[data-label]').forEach(x=>{x.title=t(x.dataset.label);x.setAttribute('aria-label',x.title)});
  $$('[data-tr]').forEach(x=>{x.textContent=t(x.dataset.tr)});
  $$('[data-alt]').forEach(x=>{x.alt=t(x.dataset.alt)});
  dispatchEvent(new Event('raya:language'))
 }
 $('#langBtn').onclick=()=>locale($('#langMenu').hidden);

 // ── photographs ──
 function toggleDetail(button,open){
  button.setAttribute('aria-expanded',String(open));
  button.closest('article').classList.toggle('picked',open);
  document.getElementById(button.getAttribute('aria-controls')).inert=!open
 }
 let roomIndex=0;
 function selectSuite(n,photo=roomPhotos[n][0],collapse=false){
  const list=gallery[3];
  roomIndex=list.indexOf(photo);
  $$('.roomList h3 button').forEach((btn,i)=>toggleDetail(btn,n===i&&(!collapse||btn.getAttribute('aria-expanded')!=='true')));
  $$('.viewRoom img').forEach((el,i)=>el.classList.toggle('show',i===roomIndex));
  $('.viewRoom').dataset.match=photo;
  $('#photoNo').textContent=String(roomIndex+1).padStart(2,'0')+' / '+String(list.length).padStart(2,'0')
 }
 function shiftRoom(step){
  const list=gallery[3],photo=list[(roomIndex+step+list.length)%list.length];
  selectSuite(roomPhotos.findIndex(set=>set.includes(photo)),photo)
 }
 function choosePlace(n){
  $$('[data-local]').forEach(btn=>toggleDetail(btn,+btn.dataset.local===n&&btn.getAttribute('aria-expanded')!=='true'));
  $$('.localArt img').forEach((el,i)=>el.classList.toggle('show',i===n))
 }
 let album=0,slide=0;
 function swipe(where,move){
  let origin;
  where.addEventListener('touchstart',e=>{origin=e.touches.length===1&&!e.target.closest('.turntable,.coverTicks')?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
  where.addEventListener('touchend',e=>{
   if(!origin||!e.changedTouches.length)return;
   const dx=e.changedTouches[0].clientX-origin[0],dy=e.changedTouches[0].clientY-origin[1];origin=null;
   if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.45){if(e.cancelable)e.preventDefault();move(dx>0?-1:1)}
  },{passive:false})
 }
 if($('.viewRoom'))swipe($('.viewRoom'),shiftRoom);
 let coverIndex=0;
 function moveCover(step){
  const list=web.heroImages;
  coverIndex=(coverIndex+step+list.length)%list.length;
  $$('.coverImages img').forEach((el,i)=>el.classList.toggle('chosen',i===coverIndex));
  activate('frame',coverIndex);
  $('.openPhotos').dataset.match=list[coverIndex];$('.cover').dataset.frameNo=String(coverIndex)
 }
 if($('.cover .coverStepper'))swipe($('.cover'),moveCover);
 swipe(modal,n=>{if(modal.classList.contains('wide'))viewPhotos(album,slide+n)});
 function viewPhotos(n,i=0){
  album=n;slide=(i+gallery[n].length)%gallery[n].length;
  const id=gallery[n][slide],name=n===3?roomNames[roomPhotos.findIndex(set=>set.includes(id))]:pins[n];
  openModal(`<div class="gallery">${typeof id==='string'?pic(id,name):`<img src="${escape(id.full)}" alt="${escape(t(id.title||name))}">`}<div><h3>${L(id.title||name)}</h3><span>${slide+1} / ${gallery[n].length}</span>
  ${iconButton('left','Назад|Previous|Anterior','data-slide="-1"')}${iconButton('right','Напред|Next|Următor','data-slide="1"')}</div></div>`,'wide')
 }

 // ── requests and bookings ──
 const requests=makeRequests({openModal});
 const stay=makeStay({openModal,closeModal:()=>modal.close(),onPage:key==='book',groupDialog:requests.groupDialog});
 if(key==='book')stay.open();
 const tools={...helpers,t,openModal,requests,localLinks,key};
 wireDetails(tools);
 web.start?.(tools);
 setupVenue(layoutKey(key),tools);

 document.addEventListener('click',e=>{
  const item=e.target.closest('button,a');
  if(!e.target.closest('#langBtn'))locale(false);
  if(item?.id==='navButton'){drawer($('#drawer').hidden);return}
  if(!$('#drawer').hidden&&(!e.target.closest('#drawer')||item?.tagName==='A'))drawer(false);
  if(!item)return;
  const to=item.getAttribute('href');
  if(to?.startsWith('#')&&to.length>1){
   e.preventDefault();scrollToPart(to);
   if(to==='#tour'&&tour)tour.when(()=>journey.play());
   return
  }
  const d=item.dataset;
  if(item.id==='seeSign')inspect(item.getAttribute('aria-pressed')!=='true');
  if('cover'in d)moveCover(+d.cover);
  if('frame'in d)moveCover(+d.frame-coverIndex);
  if('lang'in d)translate(+d.lang);
  if('day'in d)timeOfDay(+d.day);
  if('jump'in d)journey.go(+d.jump+.925);
  if('suite'in d)selectSuite(+d.suite,undefined,true);
  if('shift'in d)shiftRoom(+d.shift);
  if('local'in d)choosePlace(+d.local);
  if('bearing'in d)choose(-1,+d.bearing);
  if('focus'in d)choose(+d.focus===selected?-1:+d.focus);
  if('reserve'in d)stay.open(+d.reserve);
  if('table'in d)requests.tableDialog('venue'in d?+d.venue:undefined);
  if('tasting'in d)requests.tastingDialog(d.tasting);
  if('cookies'in d)askConsent(true);
  if('gallery'in d)viewPhotos(+d.gallery,'slideTo'in d?+d.slideTo:d.match?Math.max(0,gallery[+d.gallery].indexOf(d.match)):0);
  if('slide'in d)viewPhotos(album,slide+Number(d.slide));
  if('close'in d)modal.close()
 });
 document.addEventListener('keydown',e=>{
  if($('.studyLightbox[open]'))return;
  if(modal.open){
   if(modal.classList.contains('wide')&&['ArrowLeft','ArrowRight'].includes(e.key))viewPhotos(album,slide+(e.key==='ArrowRight'?1:-1));
   return
  }
  if(e.key!=='Escape')return;
  if(!$('#langMenu').hidden){locale(false);$('#langBtn').focus();return}
  if(!$('#drawer').hidden){drawer(false);$('#navButton').focus();return}
  if(journey.active&&scene.getBoundingClientRect().bottom>innerHeight*.45){journey.returnHome();choose(-1)}
  else if(scene?.classList.contains('big'))full(false);
  else if(selected>=0)choose(-1)
 });
 const solid=key==='visit'||!!$('.rgVenue,.desk,.articlePage,.rgAtlas,.rgOffers,#rgPlan');
 const scrolled=()=>$('#mast').classList.toggle('fixed',scene?scene.getBoundingClientRect().top< -35||scrollY>innerHeight*.9&&$('#journey').classList.contains('tourIdle'):scrollY>45||solid);
 addEventListener('scroll',scrolled,{passive:true});scrolled();
 const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');reveal.unobserve(e.target)}}),{rootMargin:'0px 0px -3%'});
 $$('.reveal').forEach(s=>reveal.observe(s));

 // ── opening at a place on the page ──
 function entryPoint(){
  const route=location.hash.slice(1);
  if(!route)return;
  // A link from Google Maps, Instagram or a QR code straight to a request.
  if(route==='table'||route==='tasting'){
   history.replaceState(history.state,'',location.pathname+location.search);
   requests[route+'Dialog']();
   return
  }
  if(layoutKey(key)==='events'&&['events','planning','companyMenu'].includes(route)||key==='restaurant'&&route==='dining'){scrollTo({top:0,behavior:'instant'});return}
  if(isHome&&['logo','garden','tour'].includes(route)){
   tour.when(()=>{
    journey.returnHome();
    if(route==='logo'){choose(0);inspect(true,true)}else choose(route==='garden'?2:-1)
   });
   return
  }
  const section=document.getElementById(route);
  if(section){section.classList.add('in');section.scrollIntoView({block:'start',behavior:'instant'})}
 }
 if(location.hash){entryPoint();if(!isHome)document.fonts.ready.then(entryPoint)}
 addEventListener('hashchange',entryPoint);

 // ── everything that can wait, or needs the guest's agreement ──
 // The team wrote a text anew or changed a photograph since the last build.
 const now=()=>[content.texts,content.photos].map(x=>JSON.stringify(x));
 let [texts,photos]=now();
 addEventListener('raya:content',()=>{const [t2,p2]=now();if(p2!==photos)renewPhotos();if(t2!==texts)write();[texts,photos]=[t2,p2]});
 keepFresh();
 listenToClock();
 if(key==='book'||returningToBooking())loadClock();
 else{const later=()=>setTimeout(()=>window.requestIdleCallback?requestIdleCallback(loadClock,{timeout:4000}):loadClock(),2500);document.readyState==='complete'?later():addEventListener('load',later,{once:true})}
 startTracking(key,slug);
 countPage(!web.missing,answered());
 askConsent();
 if(STAGING){const mark=document.createElement('p');mark.className='stagingMark';mark.textContent='ТЕСТОВО КОПИЕ / STAGING';document.body.append(mark)}
 document.documentElement.dataset.ready=''
}
