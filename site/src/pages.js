// Which sections make up each page.
import {homeStory,homeFooter} from './home.js';
import {sculpture} from './objects.js';
import {expand,focusImageBank,watchAlbum} from './detail.js';
import {venuePage,cellar} from './venues.js';
import {eventPage,missingPage,offersPage,watchOffers} from './event-page.js';
import {ico as I} from './icons.js';
import {href,titleOf,suiteKeys,catalogueKeys} from './routes.js';
import {gallery,pins,roomNames,rooms,park,city} from './content.js';
import {content,refresh} from './live.js';
import {site,reach} from './config.js';
import {startMap} from './map.js';
import {PRERENDER} from './env.js';
const events='Събития|Events|Evenimente';
const photos='Галерия|Gallery|Galerie';
const roomTitle='Стаи и апартаменти|Rooms and suites|Camere și apartamente';
const reception='Рецепция 24/7|24-hour reception|Recepție 24/7';
const directions='Упътване до хотела|Get directions|Indicații spre hotel';
const bank={
 hotel:['A64','H03','N08','H12','H42'],
 winery:['V31','V54','V29','V53','V55'],
 park:['N25','N31','N01','N15','P34'],
 seasonal:['A40','A55','N46']
};
// Long texts and lists come in files of their own, only to the pages that
// show them (build.mjs lists the same ones, to fetch them early).
const part=key=>catalogueKeys.includes(key)?import('./dining.js'):key==='privacy'||key==='cookies'?import('./legal.js'):
 key==='wedding'?import('./planner.js'):key==='events'||key==='corporate'?import('./business.js'):null;
export async function pages(key,blocks,helpers,slug){
 const more=await part(key);
 const {pic,label,L,iconButton,book,tour}=helpers;
 const heroImages=focusImageBank(key)||bank[key]||[];
 const link=(to,text=titleOf(to),cls='fineLink')=>`<a href="${to.startsWith('#')?to:href(to)}" class="${cls}">${L(text)}</a>`;
 const phone=`<a class="callUs" href="tel:${site.phone}">${I('call',18)}${site.phoneWorld}</a>`;
 const email=`<a class="callUs" href="mailto:${site.email}">${I('mail',18)}${site.email}</a>`;
 const map=`<a href="${reach.map}" target="_blank" rel="noopener noreferrer" class="solid">${I('pin',19)}${L(directions)}</a>`;
 const kicker=text=>`<p class="kicker">${L(text)}</p>`;
 const next=(page,media,name,tag)=>`<a class="nextStop" href="${href(page)}">${pic(media)}<div>${kicker(tag)}<h2>${L(name)}</h2><span class="satin">${L(titleOf(page))}</span></div></a>`;
 const hero=(labelText,heading,accent,cta,opts='')=>{
   const index=gallery.length;
   const ix=suiteKeys.indexOf(key);
   gallery.push(heroImages);pins.push(titleOf(key));
   return `<section class="cover ${opts} edition" id="cover" data-frame-no="0">
      <div class="coverImages">${heroImages.map((id,i)=>pic(id,titleOf(key),i?'':'chosen')).join('')}</div>
      <div class="filigree" aria-hidden="true"></div>${key==='winery'?sculpture('wine',helpers):''}
      <div class="coverText">${ix>=0?`<a class="crumb" href="${href('hotel')}">${L(roomTitle)}</a>`:''}${kicker(labelText)}<h1>${L(heading)}${accent?' <i>'+L(accent)+'</i>':''}</h1>
         ${ix>=0?`<p class="byNight"><span class="bare" data-rate="${ix}">${rooms[ix][3]}</span> € <span>/ ${L('нощувка|night|noapte')}</span></p>`:''}
         <div class="coverLinks">${cta}</div>
      </div>
      <div class="coverStepper"><button data-gallery="${index}" data-match="${heroImages[0]}" class="openPhotos">${I('photo',20)}${L(photos)}</button>${iconButton('left','Назад|Previous|Anterior','data-cover="-1"',17)}
       <div class="coverTicks">${heroImages.map((id,i)=>`<button data-frame="${i}" aria-pressed="${!i}" ${label(key==='winery'&&!i?'3D вино|3D wine|Vin 3D':'Снимка '+(i+1)+'|Photo '+(i+1)+'|Fotografie '+(i+1))}>${pic(id,'')}${key==='winery'&&!i?I('cube',19):''}</button>`).join('')}</div>
       ${iconButton('right','Напред|Next|Următor','data-cover="1"',17)}</div>
   </section>`;
 };
 const still=(image,title,txt,cta='')=>`<article class="still reveal">${pic(image,title)}<h3 aria-level="2">${L(title)}</h3><p>${L(txt)}</p>${cta}</article>`;
 const duo=(a,b)=>`<div class="duo">${a}${b}</div>`;
 const portrait=(small,head,body,photo,detail,below='')=>`<section class="portrait reveal">
  <div class="portraitArt">${pic(photo,head)}${pic(detail,head)}</div>
  <div class="portraitText">${kicker(small)}<h2>${L(head)}</h2><p>${L(body)}</p>${below}</div></section>`;
 const reachUs=`<div class="callList">${phone}${email}<a class="callUs" href="${site.viber}">${I('chat',18)}Viber 0879 107 500</a></div>`;
 const nav3d=`<a href="${href('home','#tour')}" class="fineLink">${I('cube',19)}${L(tour)}</a>`;
 // A PDF from the content editor by its name there, or a fixed one by address.
 const packet=(name,txt)=>`<a target="_blank" rel="noopener noreferrer" ${content.files[name]?`data-file="${name}" href="${content.files[name]}"`:`href="${name}"`} class="documentLine">${I('document',19)}${L(txt)} <small>PDF</small></a>`;
 const roomPick=()=>`<section id="bookPage" class="desk">
   <div class="deskPhoto">${rooms.map(([id],i)=>pic(i===1?'H12':id,roomNames[i],i?'':'chosen')).join('')}
     <div>${kicker('RAYA Garden')}<h2 id="chosenRoom">${L(roomNames[0])}</h2><p id="chosenFacts"></p></div></div>
   <div class="deskPanel">${kicker('Директна резервация|Book direct|Rezervare directă')}<h1>${L('Вашият престой|Your stay|Sejurul tău')}</h1>
      <div id="stayHost"></div>${link('hotel',roomTitle)}</div>
 </section>`;
 const archive='https://cdn.sanity.io/files/q2yxl7gs/production/';
 let contents='',title='',start=null,missing=key==='missing';
 switch(key){
  case 'home':
   contents=homeStory(helpers);break;
  case 'hotel':
   contents=hero('Парк хотел · Велико Търново|Park Hotel · Veliko Tarnovo|Hotel Parc · Veliko Târnovo','RAYA','Garden',link('#rooms',roomTitle,'satin')+link('#compare','Сравни цените|Compare rates|Compară tarifele','satin'),'hotelCover')+
    blocks.rooms+portrait(park,'Между града и гората|Between the town and the woods|Între oraș și pădure',
    'Сутрин започнете със закуска в панорамния ресторант. От входа на хотела тръгнете пеша по алеите на парка, а вечерта се върнете на терасата за вечеря.|Have breakfast in the panoramic restaurant, then step outside to walk the wooded paths. Return to the terrace in the evening for dinner above the city.|Luați micul dejun la restaurantul panoramic și porniți la plimbare pe aleile parcului. Seara, reveniți pe terasă pentru cină cu vedere spre oraș.',
    'B01','A59',`<a href="${href('home','#logo')}" class="fineLink">${I('cube',19)}${L('Входът в 3D|The entrance in 3D|Intrarea în 3D')}</a>`)+next('restaurant','H05','Fish & Beef','Панорамен ресторант|Panoramic restaurant|Restaurant panoramic');break;
  case 'restaurant':contents=venuePage('restaurant',helpers);break;
  case 'events':case 'corporate':contents=venuePage('events',helpers,{business:more.business,corporate:key==='corporate'});break;
  case 'wedding':contents=more.weddingPage(helpers);start=more.startWedding;break;
  case 'winery':
   contents=hero('Old School Wines','Винарна|Winery|Crama','Ялово|Yalovo|Yalovo',link('#cellar','Дегустации|Wine tastings|Degustări','satin'),'wineCover')+cellar(helpers);break;
  case 'park':
   contents=hero(city,'Парк|Park|Parcul','Света гора|Sveta Gora|Sveta Gora',link('#nearby','Места за разходка|Explore the area|Descoperă zona','satin'))+
    duo(still('P36','По алеите|Under the trees|Pe alei',
    'От хотела тръгнете по сенчестите алеи. В парка има велоалеи, детска площадка и места за пикник.|Follow the shaded paths from the hotel. The park has cycling paths, a playground and picnic spots.|Urmați aleile umbrite de lângă hotel. În parc veți găsi piste de biciclete, un loc de joacă și locuri de picnic.'),
    still('N15','В стария град|In the old town|În orașul vechi',
    'Поемете по калдъръмените улички на Търново и потърсете малките работилници на Самоводската чаршия.|Explore the cobbled streets of Tarnovo and visit the workshops along Samovodska Charshia.|Explorați străzile pietruite din Târnovo și atelierele de pe Samovodska Charshia.'))+blocks.nearby;break;
  case 'contact':
   contents=`<section class="desk contactPage"><div class="deskPhoto">${pic('B02',titleOf('hotel'),'chosen')}</div><div class="deskPanel">${kicker(reception)}<h1>${L(titleOf('contact'))}</h1>${reachUs}<address>RAYA Garden<br>${L(park)}, 5000 ${L(city)}<br>${L('България|Bulgaria|Bulgaria')}</address>${map}${nav3d}</div></section>`;start=startMap;break;
  case 'book':contents=roomPick();break;
  case 'seasonal':
   contents=hero('Архив · 31.12.2026|Archive · 31.12.2026|Arhivă · 31.12.2026','Нова година|New Year|Anul Nou','2027',link('#offers','Празнични пакети|Festive packages|Oferte festive','satin'))+
   `<div id="offers">${portrait(events,'Новогодишна вечер|New Year’s Eve|Revelion',
     'Посрещнахме 2027 г. заедно и офертата приключи. Брошурите остават тук за справка.|We welcomed 2027 together and the offer has ended. The brochures stay here for reference.|Am întâmpinat anul 2027 împreună, iar oferta s-a încheiat. Broșurile rămân aici pentru consultare.',
    'A66','A55',packet(archive+'3d4675b8172fc2eeb46210d770ddbe334de39654.pdf','Хотелски пакет|Hotel package|Pachet hotelier')+packet(archive+'033a6488e027930afd270158c4626c2151d4f756.pdf','Вечеря в ресторанта|Restaurant dinner|Cină la restaurant')+phone)}</div>`;break;
  case 'gallery':start=watchAlbum;break;
  case 'offers':contents=offersPage(helpers,{packet,link});start=watchOffers;break;
  case 'privacy':case 'cookies':contents=more.legalPage(key,helpers,kicker);break;
  case 'event':{
   const find=()=>content.events.find(e=>e.slug===slug);
   // Published after the last build: ask the editor before giving up.
   if(!find()&&!PRERENDER)await refresh();
   const event=find();
   if(event){contents=eventPage(event,helpers,{kicker});title=event.title;break}
   contents=missingPage(helpers);title=titleOf('missing');missing=true;break
  }
  case 'missing':contents=missingPage(helpers);break;
  default:if(catalogueKeys.includes(key)){contents=more.catalogue(key,helpers);start=tools=>{const again=more.startMenu(key,tools);addEventListener('raya:language',again)}}
 }
 contents=expand(key,contents,helpers,{hero,link,kicker,packet,portrait,next,blocks,reachUs});
 return {contents,footer:homeFooter(helpers,key==='home'),heroImages,title,start,missing}
}
