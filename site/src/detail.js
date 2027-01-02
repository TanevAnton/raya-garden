// What the redesign adds to single pages: room facts, the gallery, the
// contact form, the archive of the New Year packages.
import {guide,compare} from './concierge.js';
import {href,titleOf,suiteKeys} from './routes.js';
import {ico as I} from './icons.js';
import {gallery,pins,rooms,roomNames,city,park} from './content.js';
import {roomPhotos} from './sections.js';
import {indexPage} from './guide.js';
import {swapPhoto,sent,sized,loadPhotos} from './photos.js';
import {content} from './live.js';
import {L as text,t,each,escape} from './i18n.js';
import {contactFields,sendFields,wireForm,phoneRow} from './forms.js';
import {mapPart} from './map.js';
import facts from './amenities.json';

const topics=[['hotel','Хотел|Hotel|Hotel'],['events','Сватба или събитие|Wedding or event|Nuntă sau eveniment'],['restaurant','Ресторант|Restaurant|Restaurant'],['lake','Езеро|Lake|Lac'],['other','Друго|Other|Altele']];
// The gallery. What the team adds in the content editor (studio/schemas/
// sitePhotos.js, by these same names) comes first in its group.
const albumKeys=['hotel','rooms','restaurant','garden','events','winery','park'];
const albumGroups=[
 ['hotel','A64','B00','A58','B02','B07','A45','H01','H03','H02','H06','H42','H00'],
 ['Стаи|Rooms|Camere',...roomPhotos.flat(),'H14','N67','B01'],
 ['restaurant','N57','F01','F02','F03','F04','F05','F06','F07','F08','N44','H04','R19','R20','R22','N16','N18','N19','N26'],
 ['garden','B03','B05','N04','B04','R23','R27','E29','E30'],
 ['events','B06','A40','E31','N33','N41','N46','A55','A66'],
 ['winery','V03','V31','V53','V54','V55','V50','V51','V29','N14','N32','N42','N47','N50','N61','N63'],
 ['park','N01','N31','N25','N05','P34','N15']
];
const albumNames=()=>albumGroups.map(([k])=>k.includes('|')?k:titleOf(k));
const added=i=>content.album.filter(p=>p.group===albumKeys[i]);
const albumOf=i=>[...added(i).map(p=>({full:sized(p,1800),title:p.alt||albumNames()[i]})),...albumGroups[i].slice(1)];
let firstAlbum=0;
const collage=pic=>albumGroups.map(([,...pictures],i)=>{
 const name=albumNames()[i],own=added(i),open=(inside,at)=>`<button data-gallery="${firstAlbum+i}" data-set="${i+1}" ${at}>${inside}<span>${I('expand',19)}</span></button>`;
 return own.map((p,j)=>open(sent(p,p.alt||name,'(max-width: 670px) 92vw, (max-width: 940px) 70vw, 35vw'),`data-slide-to="${j}"`)).join('')+pictures.map(src=>open(pic(src,name),`data-match="${src}"`)).join('')
}).join('');
/** The team added photographs since the last build. */
export function watchAlbum({pic}){
 let shown=JSON.stringify(content.album);
 addEventListener('raya:content',()=>{
  const now=JSON.stringify(content.album);if(now===shown)return;
  shown=now;albumGroups.forEach((g,i)=>{gallery[firstAlbum+i]=albumOf(i)});
  const wall=document.querySelector('.collage');wall.innerHTML=collage(pic);loadPhotos(wall,true);
  document.querySelector('[data-albumset][aria-pressed=true]').click()
 })
}
export function focusImageBank(key){
 const room=suiteKeys.indexOf(key);
 if(room>=0)return [['N08','A59','H10','N24'],[...roomPhotos[1],'N52','N11'],['A38','A34','H14','H15','N36']][room];
}
export function expand(key,original,h,tools){
 const {L,pic,book,btns}=h;
 const {hero,link,kicker,next,blocks,reachUs}=tools;
 const pairs=(title,desc,rows,below='',id='')=>`<section class="editorial" ${id?'id="'+id+'"':''}><div><h2>${title?L(title):''}</h2>${desc?'<p>'+L(desc)+'</p>':''}${below}</div><div class="ruleRows">${rows.map(([a,b])=>`<div>${L(a)}${b?'<small>'+L(b)+'</small>':''}</div>`).join('')}</div></section>`;
 if(key==='visit')return guide(h);
 if(key==='explore')return indexPage(h);
 const ix=suiteKeys.indexOf(key);
 if(ix>=0){
    const [,area,capacity,price,copy]=rooms[ix],booking=href('book')+'?room='+ix;
    const cta=`<a href="${booking}" class="satin">${L(book)}</a><a href="#layout" class="satin">${I('cube',18)}${L('3D план|3D layout|Plan 3D')}</a>`;
    return hero(['гости','guests','oaspeți'].map(g=>area+' m² · '+capacity+' '+g).join('|'),['Двойна|Double|Cameră','Двойна стая|Double room|Cameră dublă','Апартамент|Suite|Apartament'][ix],['стая|room|dublă','с балкон|with balcony|cu balcon','с балкон|with balcony|cu balcon'][ix],cta,'roomCover')+
      `<div class="jumpstrip secondary">${suiteKeys.map(k=>`<a href="${href(k)}" ${k===key?'aria-current="page"':''}>${L(titleOf(k))}</a>`).join('')}<a href="${href('hotel','#compare')}">${L('Сравни|Compare|Compară')}</a></div>`+pairs('',copy,facts.rooms[ix].map(r=>[r]),
      `<p>${L('Закуска и туристическа такса в цената.|Breakfast and tourist tax included.|Mic dejun și taxă turistică incluse.')}</p><p>${L('Настаняване от 14:00 · Напускане до 12:00|Check-in from 14:00 · Check-out by 12:00|Sosire de la 14:00 · Plecare până la 12:00')}</p><a class="solid" href="${booking}">${L(book)}</a>`).replace('<h2></h2>',`<h2><span data-rate="${ix}">${price}</span> € / ${L('нощувка|night|noapte')}</h2>`)+next('hotel','H03','Парк хотел RAYA Garden|RAYA Garden Park Hotel|Hotel Parc RAYA Garden',city);
 }
 if(key==='home')return original;
 if(key==='hotel'){
   const extra=pairs('Престоят ви включва|Included in your stay|Inclus în sejur',
   'От 45-те двойни стаи 22 са към парка, а 23 имат балкон към града. Петте апартамента също са с балкон.|Choose from 22 park-facing doubles, 23 city doubles with balconies and five suites with balconies.|Alegeți dintre 22 de camere duble spre parc, 23 cu balcon spre oraș și cinci apartamente cu balcon.',
   facts.hotel.map(x=>[x]),link('book',book,'solid'));
   return original.replace(blocks.rooms,blocks.rooms+compare(h)+extra);
 }
 if(key==='seasonal')return original+pairs('Архив на пакетите|Archived packages|Pachete arhivate',
    'Цени на човек за 2, 3 или 4 нощувки с включена закуска и вечеря. Офертата е приключила.|Per person for 2, 3 or 4 nights with breakfast and dinner. This offer has ended.|De persoană pentru 2, 3 sau 4 nopți cu mic dejun și cină. Oferta a expirat.',
    [[roomNames[0],'318,50 € / 408 € / 497,50 €'],[roomNames[1],'333,50 € / 428 € / 522,50 €'],[roomNames[2],'408,50 € / 528 € / 647,50 €'],['Единична към парка|Single, park view|Single, vedere spre parc','392 € / 506 € / 620 €'],['Единична към града|Single, city view|Single, vedere spre oraș','422 € / 546 € / 670 €'],['Допълнително легло в апартамент, дете на 3–12 г.|Suite extra bed, child aged 3–12|Pat suplimentar în apartament, copil de 3–12 ani','100 € / 125 € / 150 €'],['Допълнително легло в апартамент, дете над 12 г.|Suite extra bed, child over 12|Pat suplimentar în apartament, copil peste 12 ani','50% от пакета на човек|50% of the per-person package|50% din pachetul de persoană'],['Трети възрастен в апартамент|Third adult in a suite|Al treilea adult în apartament','70% от пакета на човек|70% of the per-person package|70% din pachetul de persoană'],['Само празнична вечеря|Gala dinner only|Doar cină festivă','140 €']],link('contact'));
 if(key==='park')return original+pairs('Наоколо|Nearby|În apropiere','',facts.visits.map(([n,d],i)=>[n,i?d:'Проверете програмата на „Звук и светлина“.|Check the Sound and Light show schedule before visiting.|Verificați programul spectacolului de sunet și lumină.']),link('contact'));
 if(key==='contact'){
   const wanted=new URLSearchParams(location.search).get('topic'),topic=Math.max(0,topics.findIndex(([name],i)=>name===wanted||String(i)===wanted));
   return original.replace('<address>',`${link('#message','Пишете ни|Write to us|Scrieți-ne')}<address>`)+
    `<section class="editorial mailPage" id="message"><div>${kicker('RAYA Garden')}<h2>${L('Пишете ни|Write to us|Scrieți-ne')}</h2><p>${L('Обичайно отговаряме до 24 часа. Ако е за днес, най-сигурно е да се обадите.|We usually reply within 24 hours. For today, it is best to call.|Răspundem de obicei în 24 de ore. Pentru astăzi, cel mai sigur este să sunați.')}</p>${reachUs}</div>
    <form id="contactForm"><label>${L('Тема|Topic|Subiect')}<select name="topic">${topics.map(([name,words],i)=>`<option value="${name}" data-tr="${escape(words)}" ${i===topic?'selected':''}>${escape(t(words))}</option>`).join('')}</select>${I('down',17)}</label>
    <label>${L('Съобщение|Message|Mesaj')}<textarea name="body" rows="4" required maxlength="2000"></textarea></label>
    ${contactFields({email:'optional',phone:''})}
    <p class="bookingNote">${L('Оставете телефон или имейл, за да ви отговорим.|Leave a phone number or an email so we can reply.|Lăsați un telefon sau un e-mail ca să vă putem răspunde.')}</p>
    ${sendFields('Изпрати съобщението|Send message|Trimite mesajul')}</form></section>`+mapPart(h,each(x=>x(park)+', 5000 '+x(city)));
 }
 if(key==='gallery'){
   const names=albumNames();
   firstAlbum=gallery.length;
   albumGroups.forEach((g,i)=>{gallery.push(albumOf(i));pins.push(names[i])});
   return `<section class="folio articlePage libraryPage"><div class="galleryOpening">${pic('H03','RAYA Garden','chosen')}<div>${kicker('RAYA Garden')}<h1>${L(titleOf(key))}</h1></div></div>
   ${btns(['Всички|All|Toate',...names],'albumset',0,'jumpstrip photoFilter')}
   <div class="collage">${collage(pic)}</div></section>`;
 }
 return original;
}
export function wireDetails({requests}){
 const form=document.querySelector('#contactForm');
 if(form)wireForm(form,{
  check:f=>f.phone.value||f.email.value?null:[f.phone,'Оставете телефон или имейл.|Leave a phone number or an email.|Lăsați un telefon sau un e-mail.'],
  build:f=>({type:'contact',details:{topic:f.topic.value,message:f.body.value.trim()}}),
  done:(answer,sent)=>{
   form.reset();
   requests.show({title:'Получихме съобщението ви|We have your message|Am primit mesajul dvs.',
    state:'Ще ви отговорим възможно най-скоро, обичайно до 24 часа.|We will reply as soon as we can, usually within 24 hours.|Vă răspundem cât mai curând, de obicei în 24 de ore.',
    rows:[['Тема|Topic|Subiect',text(topics.find(([name])=>name===sent.details.topic)[1])],...(sent.contact.phone?[phoneRow(sent)]:[]),...(sent.contact.email?[['Имейл|Email|E-mail',escape(sent.contact.email)]]:[]),['Съобщение|Message|Mesaj',escape(sent.details.message)]]},answer)
  }
 });
 document.querySelectorAll('[data-albumset]').forEach((b,i)=>b.onclick=()=>{
  document.querySelectorAll('[data-albumset]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  document.querySelectorAll('[data-set]').forEach(el=>el.hidden=i>0&&+el.dataset.set!==i);
  const photo=document.querySelector('.galleryOpening img');const id=['H03','A64','N08','N57','R27','N46','V54','N25'][i];
  swapPhoto(photo,id);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)photo.animate([{opacity:.48},{opacity:1}],{duration:480});
 });
}
