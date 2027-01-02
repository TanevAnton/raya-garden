// "Your stay": dates and guests here, free rooms and final prices in Clock.
// The sum shown before that is our own list price and says so.
import {L,t,escape,localDate,each} from './i18n.js';
import {DEMO,STAGING} from './env.js';
import {site} from './config.js';
import {sofiaNow,addDays,nightsBetween,isDay} from './dates.js';
import {rooms,roomNames} from './content.js';
import {ico} from './icons.js';
import {findRooms,bookingPage} from './clock.js';
import {bookingIntent} from './track.js';
import {complaint,forgive} from './forms.js';

const sleeps=[2,2,4];
const query=new URLSearchParams(location.search);
const asked=Number(query.get('nights')),today=sofiaNow().date;
const stay={room:0,start:addDays(today,1),end:addDays(today,Number.isInteger(asked)&&asked>0&&asked<=30?1+asked:2),adults:2,children:0,promo:''};
const wanted=query.has('room')?Number(query.get('room')):0;
if([0,1,2].includes(wanted))stay.room=wanted;

const title='Вашият престой|Your stay|Sejurul tău';
export function makeStay({openModal,closeModal,onPage,groupDialog}){
 const d=site.direct;
 const perks=()=>[
  ['coffee','Закуската и паркингът са включени|Breakfast and parking included|Mic dejun și parcare incluse'],
  ...(d.prepaidDiscount&&stay.start>=d.prepaidFrom?[['key',each(x=>'−'+d.prepaidDiscount+'% '+x('при плащане предварително|when you pay in advance|la plata în avans'))]]:[]),
  ...(d.freeCancelDays?[['calendar',each(x=>x('Безплатна отмяна до|Free cancellation up to|Anulare gratuită cu până la')+' '+d.freeCancelDays+' '+x('дни преди настаняването|days before check-in|zile înainte de sosire'))]]:[])
 ];
 function draw(){
  const fields=`<form id="stay"><label>${L('Стая|Room|Cameră')}<select name="room">${roomNames.map((n,i)=>`<option value="${i}" data-tr="${escape(n)}" ${i===stay.room?'selected':''}>${escape(t(n))}</option>`).join('')}</select>${ico('down',17)}</label>
   <div class="two"><label>${L('Настаняване|Check-in|Sosire')}<input type="date" name="start" min="${today}" max="${addDays(today,730)}" required value="${stay.start}"></label>
   <label>${L('Напускане|Check-out|Plecare')}<input type="date" name="end" required value="${stay.end}"></label></div>
   <div class="two"><label>${L('Възрастни|Adults|Adulți')}<input type="number" name="adults" min="1" max="120" inputmode="numeric" value="${stay.adults}" required></label>
   <label>${L('Деца|Children|Copii')}<input type="number" name="children" min="0" max="60" inputmode="numeric" value="${stay.children}"></label></div>
   <div class="bookingNote" aria-live="polite"></div>
   <div id="rate"></div>
   <details class="promo" ${stay.promo?'open':''}><summary>${L('Имам промокод|I have a promo code|Am un cod promoțional')}</summary><label>${L('Промокод|Promo code|Cod promoțional')}<input type="text" name="promo" maxlength="40" autocapitalize="characters" autocomplete="off" value="${escape(stay.promo)}"></label></details>
   <button class="darkbtn"></button>
   <ul class="perks"></ul>
   <div class="opened" role="status"></div></form>`;
  if(onPage){document.querySelector('#stayHost').innerHTML=fields}
  else openModal(`<div class="modaltext"><p class="eyebrow">PARK HOTEL &nbsp; / &nbsp; RAYA GARDEN</p><h2>${L(title)}</h2>${fields}</div>`);
  const form=document.querySelector('#stay'),f=form.elements,note=form.querySelector('.bookingNote'),button=form.querySelector('.darkbtn'),opened=form.querySelector('.opened');
  let group=false;
  // Only a new arrival moves the departure. While the guest types the departure
  // it is left alone: its first digit is already a date, and a field whose
  // limits are set again starts over. One that is not after the arrival gets no
  // sum, and the form refuses it.
  function look(changed=f.start){
   if(changed===f.start&&isDay(f.start.value)){
    f.end.min=addDays(f.start.value,1);f.end.max=addDays(f.start.value,60);
    if(f.end.value<=f.start.value)f.end.value=f.end.min
   }
   Object.assign(stay,{room:+f.room.value,start:f.start.value,end:f.end.value,adults:+f.adults.value||1,children:+f.children.value||0,promo:f.promo.value.trim()});
   const people=stay.adults+stay.children,ix=stay.room,fits=people<=sleeps[ix];
   group=people>4||stay.adults>3;
   const nights=nightsBetween(stay.start,stay.end),price=rooms[ix][3];
   note.innerHTML=group?L('За тази група са нужни повече стаи. Ще ви предложим подходящи стаи и обща цена.|Your group needs more than one room. We will suggest rooms and a total price.|Grupul are nevoie de mai multe camere. Vă propunem camere și un preț total.'):
    !fits?L('Двойната стая е за двама. За трима или четирима изберете апартамента с балкон.|The double room sleeps two. For three or four, choose the suite with a balcony.|Camera dublă este pentru două persoane. Pentru trei sau patru, alegeți apartamentul cu balcon.')+` <button type="button" class="textLink" data-take-suite>${L('Избери апартамента|Choose the suite|Alege apartamentul')}</button>`:
    ix===2&&people>2?L('Апартаментът събира двама възрастни и две деца. Допълнителните легла уточнете с рецепцията.|The suite sleeps two adults and two children. Please confirm extra beds with reception.|Apartamentul are loc pentru doi adulți și doi copii. Confirmați paturile suplimentare la recepție.'):'';
   form.querySelector('#rate').innerHTML=group?`<span>${L('Групова цена|Group rate|Tarif de grup')}</span><b>${L('По запитване|On request|La cerere')}</b>`:
    nights>0&&nights<=60?`<span>${L('Ориентировъчно|Estimate|Estimare')} &nbsp; · &nbsp; ${nights} × ${price} €</span><b>${nights*price} €</b>`:
    `<span>${L('Цена за нощувка|Price per night|Preț pe noapte')}</span><b>${price} €</b>`;
   button.innerHTML=L(group?'Поискай предложение|Ask for an offer|Cere o ofertă':'Виж свободните стаи|See available rooms|Vezi camerele libere');
   form.querySelector('.perks').innerHTML=group?'':perks().map(([i,x])=>`<li>${ico(i,18)}${L(x)}</li>`).join('');
   form.querySelector('.promo').hidden=group;
   if(onPage){
    document.querySelectorAll('#bookPage .deskPhoto>img').forEach((img,j)=>img.classList.toggle('chosen',ix===j));
    document.querySelector('#chosenRoom').innerHTML=L(roomNames[ix]);
    document.querySelector('#chosenFacts').innerHTML=rooms[ix][1]+' m² &nbsp; · &nbsp; '+rooms[ix][3]+' € / '+L('нощувка|night|noapte')
   }
  }
  forgive(form,e=>{opened.innerHTML='';look(e.target)});
  addEventListener('raya:content',()=>look(null));
  form.addEventListener('click',e=>{if(e.target.closest('[data-take-suite]')){f.room.value='2';look(null);button.focus({preventScroll:true})}});
  form.addEventListener('submit',e=>{
   e.preventDefault();look(null);
   if(complaint(form))return;
   if(group){groupDialog(stay);return}
   bookingIntent('search');
   const how=findRooms({arrival:stay.start,departure:stay.end,adults:stay.adults,bonusCode:stay.promo});
   if(how==='window'){if(!onPage)closeModal();return}
   const dates=localDate(stay.start)+' – '+localDate(stay.end);
   const link=`<a class="solid" href="${escape(bookingPage)}" target="_blank" rel="noopener noreferrer">${L('Към резервациите|Go to bookings|Spre rezervări')}</a>`;
   opened.innerHTML=DEMO?`<p>${L('Тук се отваря системата за резервации на хотела с избраните дати. В това пробно копие тя не се отваря.|The hotel booking system opens here with your dates. It does not open in this trial copy.|Aici se deschide sistemul de rezervări al hotelului, cu datele alese. În această copie de probă nu se deschide.')} <b>${dates}</b></p>`:
    `<p>${L(how==='tab'?'Резервациите се отвориха в нов прозорец. Изберете същите дати:|Bookings opened in a new window. Choose the same dates:|Rezervările s-au deschis într-o fereastră nouă. Alegeți aceleași date:':'Отворете резервациите и изберете същите дати:|Open the booking page and choose the same dates:|Deschideți pagina de rezervări și alegeți aceleași date:')} <b>${dates}</b></p>${link}
     ${STAGING?`<p class="stagingNote">${L('Внимание: това е истинската система на хотела. Не довършвайте пробни резервации.|Careful: this is the hotel’s real system. Do not finish a trial booking.|Atenție: acesta este sistemul real al hotelului. Nu finalizați rezervări de probă.')}</p>`:''}`;
   opened.scrollIntoView({block:'nearest'})
  });
  look()
 }
 return {open(i){if(i>=0)stay.room=i;draw()}}
}
