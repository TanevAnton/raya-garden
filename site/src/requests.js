// The request dialogs: a table, an event, a wine tasting, a call back and a
// group stay. Each says in its receipt what is still not confirmed.
import {L,t,escape,dateText} from './i18n.js';
import {site} from './config.js';
import {sofiaNow,addDays,isDay} from './dates.js';
import {closedOn,busyOn,gardenOn,taken} from './today.js';
import {contactFields,sendFields,wireForm,receiptHtml,phoneRow} from './forms.js';
import {occasions,venues,addOns,roomNames} from './content.js';
import {capacities,capacityText} from './sections.js';
import {ico} from './icons.js';

const q=s=>document.querySelector(s);
const date='Дата|Date|Data',guest='Гости|Guests|Persoane',venueName='Място|Venue|Locație',hour='Час|Time|Ora';
const wishes='Пожелания (по избор)|Requests (optional)|Preferințe (opțional)';
// With the day of the week, which is where a wrong date shows first.
const on=(day,more)=>L(dateText(day,{weekday:'long',day:'numeric',month:'long',...more})),inYear={year:'numeric'};
const wishRow=s=>s?[['Пожелания|Requests|Preferințe',escape(s)]]:[];
const places=['restaurant','garden','conference'];
const choice=(name,text,options,chosen=0)=>`<label>${L(text)}<select name="${name}">${options.map(([value,o],i)=>`<option value="${value}" data-tr="${escape(o)}" ${i===chosen?'selected':''}>${escape(t(o))}</option>`).join('')}</select>${ico('down',17)}</label>`;
const head=(small,title)=>`<p class="eyebrow">RAYA GARDEN${small?` &nbsp; / &nbsp; ${small}`:''}</p><h2>${L(title)}</h2>`;
const phoneNote=text=>`<small class="note">${L(text)}</small>`;

const closedText='На тази дата ресторантът не работи. Изберете друга.|The restaurant is closed on this date. Please choose another.|Restaurantul este închis la această dată. Alegeți alta.';
export function makeRequests({openModal}){
 const show=(receipt,answer)=>openModal(receiptHtml(receipt,answer),'receiptBox');

 // ── a table ──
 const table={day:'',hour:'19:30',guests:2,place:new URLSearchParams(location.search).get('venue')==='garden'?1:0};
 const tableTitle='Запази маса|Book a table|Rezervă o masă';
 function tableDialog(place){
  if(place!=null)table.place=place;
  const now=sofiaNow();
  openModal(`<div class="modaltext">${head('FISH &amp; BEEF',tableTitle)}
   <form id="tableForm">
   <div class="two">${choice('place',venueName,venues.slice(0,2).map((v,i)=>[i,v]),table.place)}<label>${L(guest)}<input type="number" inputmode="numeric" name="guests" min="1" max="150" value="${table.guests}" required></label></div>
   <div class="two"><label>${L(date)}<input name="day" type="date" min="${now.date}" max="${addDays(now.date,365)}" value="${table.day||addDays(now.date,1)}" required></label>
   <label>${L(hour)}<input name="hour" type="time" step="900" value="${table.hour}" required></label></div>
   <div class="bookingNote" id="tableNote" aria-live="polite"></div>
   ${contactFields({wish:wishes})}${sendFields('Изпрати заявката|Send request|Trimite cererea')}
   ${phoneNote('Ще ви се обадим, за да потвърдим масата.|We will call you to confirm the table.|Vă sunăm pentru a confirma masa.')}</form></div>`);
  const form=q('#tableForm'),f=form.elements;
  const look=()=>{
   const now=sofiaNow(),ix=+f.place.value;
   // Set only when the day has changed: a date field that gets its limits again
   // while the guest types starts over, and 12 January becomes 2 January.
   if(f.day.min!==now.date)f.day.min=now.date;
   f.guests.max=String(capacities[ix]);
   Object.assign(table,{day:f.day.value,hour:f.hour.value,guests:f.guests.value,place:ix});
   if(closedOn(f.day.value)){q('#tableNote').innerHTML=L(closedText);return}
   const notes=[L(capacityText(ix))];
   const garden=gardenOn(f.day.value);
   if(ix&&garden==='closed')notes.push(L('В момента градината е затворена. Ще ви предложим маса в ресторанта.|The garden is closed at the moment. We will offer you a table indoors.|Momentan, grădina este închisă. Vă propunem o masă în salon.'));
   else if(ix&&garden!=='open')notes.push(L('През този месец градината обикновено е затворена. Ако е така, ще ви предложим маса в ресторанта.|The garden is usually closed this month. If so, we will offer you a table indoors.|Grădina este de obicei închisă în această lună. Dacă este cazul, vă propunem o masă în salon.'));
   else if(ix)notes.push(L('Според сезона и времето|Subject to season and weather|În funcție de sezon și vreme'));
   if(f.day.value===now.date)notes.push(L('Ако е за днес, най-сигурно е да ни се обадите: 0896 100 100.|For today it is safest to call us: +359 896 100 100.|Pentru astăzi este cel mai sigur să ne sunați: +359 896 100 100.'));
   q('#tableNote').innerHTML=notes.join('<br>')
  };
  form.addEventListener('input',look);look();
  wireForm(form,{
   check:f=>{
    const now=sofiaNow();
    if(closedOn(f.day.value))return [f.day,closedText];
    if(f.day.value===now.date&&f.hour.value<=now.hour)return [f.hour,'Този час вече мина. Изберете по-късен (българско време).|This time has already passed. Choose a later one (Bulgarian time).|Această oră a trecut deja. Alegeți una mai târzie (ora Bulgariei).'];
    const {opens,closes}=site.restaurant;
    if(f.hour.value>=closes||f.hour.value<opens)return [f.hour,`Изберете час между ${opens} и ${closes}.|Please choose a time between ${opens} and ${closes}.|Alegeți o oră între ${opens} și ${closes}.`]
   },
   build:f=>({type:'table',details:{place:places[+f.place.value],day:f.day.value,hour:f.hour.value,guests:+f.guests.value,wish:f.wish.value.trim()}}),
   done:(answer,sent)=>{const d=sent.details;show({title:'Получихме заявката ви за маса|We have your table request|Am primit cererea pentru masă',
    state:'Масата още не е запазена. Ще ви се обадим, за да я потвърдим.|Your table is not booked yet. We will call you to confirm it.|Masa nu este încă rezervată. Vă sunăm pentru a o confirma.',
    rows:[[venueName,L(venues[places.indexOf(d.place)])],[date,on(d.day)+', '+d.hour],[guest,d.guests],phoneRow(sent),...wishRow(d.wish)]},answer)}
  })
 }

 // ── an event ──
 const kinds=['wedding','corporate','birthday'],extraKeys=['stay','tasting','music'],draft={};
 function eventDialog(n,{venue='',menu=''}={}){
  const d=draft[n]??={};
  const list=n===1?venues:venues.slice(0,2),spots=[['','Още не знам|Not sure yet|Încă nu știu'],...list.map((v,i)=>[places[i],v])];
  if(menu)d.menu=menu;
  const tomorrow=addDays(sofiaNow().date,1);
  openModal(`<div class="modaltext rgRequest">${head('',n===2?'Запитване за празник|Ask about your celebration|Cerere pentru petrecere':occasions[n])}
   <form id="rgRequest">
   ${d.menu?`<p class="chosenMenu">${ico('fork',18)}<span>${L(d.menu)}</span></p>`:''}
   ${contactFields()}
   <div class="two"><label>${L('Дата, ако я знаете|Date, if you have one|Data, dacă o știți')}<input name="day" type="date" min="${tomorrow}" max="${addDays(tomorrow,1095)}" value="${d.day||''}"></label>
   <label>${L('Брой гости, приблизително|Guests, roughly|Invitați, aproximativ')}<input name="guests" type="number" inputmode="numeric" min="1" max="150" value="${d.guests||''}"></label></div>
   ${choice('room',venueName,spots,Math.max(0,spots.findIndex(([v])=>v===(d.room??venue))))}
   <div class="bookingNote" aria-live="polite"></div>
   <div class="rgOptions">${addOns.map((o,i)=>`<label><input type="checkbox" name="extras" value="${extraKeys[i]}" ${d.extras?.includes(extraKeys[i])?'checked':''}>${L(o)}</label>`).join('')}</div>
   <label>${L('Разкажете ни повече (по избор)|Tell us more (optional)|Spuneți-ne mai multe (opțional)')}<textarea name="wish" rows="2" maxlength="1000">${escape(d.wish||'')}</textarea></label>
   ${sendFields('Изпрати запитването|Send enquiry|Trimite cererea')}</form></div>`);
  const form=q('#rgRequest'),f=form.elements;
  const look=()=>{
   const k=places.indexOf(f.room.value);
   f.guests.max=k<0?150:capacities[k];
   form.querySelector('.bookingNote').innerHTML=[k>=0&&L(capacityText(k)),busyOn(f.day.value)&&L(taken)].filter(Boolean).join('<br>');
   Object.assign(d,{day:f.day.value,guests:f.guests.value,room:f.room.value,wish:f.wish.value,extras:new FormData(form).getAll('extras')})
  };
  form.addEventListener('input',look);look();
  wireForm(form,{
   build:f=>({type:'event',details:{kind:kinds[n],day:f.day.value,guests:f.guests.value?+f.guests.value:null,place:f.room.value,extras:new FormData(form).getAll('extras'),menu:d.menu?d.menu.split('|')[0]:'',wish:f.wish.value.trim()}}),
   done:(answer,sent)=>{
    const s=sent.details;delete draft[n];
    show({title:'Получихме запитването ви|We have your enquiry|Am primit cererea dvs.',
     state:'Датата още не е запазена. Ще ви се обадим, за да уточним подробностите и да ви изпратим оферта.|Your date is not booked yet. We will call you about the details and send you an offer.|Data nu este încă rezervată. Vă sunăm pentru detalii și vă trimitem o ofertă.',
     rows:[['Повод|Occasion|Ocazie',L(occasions[n])],...(s.day?[[date,on(s.day,inYear)]]:[]),...(s.guests?[[guest,s.guests]]:[]),...(s.place?[[venueName,L(venues[places.indexOf(s.place)])]]:[]),...(d.menu?[['Меню|Menu|Meniu',L(d.menu)]]:[]),phoneRow(sent)]},answer)
   }
  })
 }

 // ── the winery ──
 const visit={kind:'tasting',guests:2};
 const visits=[['tasting','Дегустация|Wine tasting|Degustare'],['dinner','Вечеря във винарната|Dinner at the winery|Cină la cramă']];
 function tastingDialog(kind){
  if(kind)visit.kind=kind;
  const tomorrow=addDays(sofiaNow().date,1);
  openModal(`<div class="modaltext">${head('OLD SCHOOL WINES','Посещение в Ялово|A visit to Yalovo|O vizită la Yalovo')}
   <form id="tastingForm">
   ${choice('kind','Какво избирате?|What would you like?|Ce alegeți?',visits,visits.findIndex(([k])=>k===visit.kind))}
   <div class="two"><label>${L('Предпочитана дата|Preferred date|Data preferată')}<input name="day" type="date" min="${tomorrow}" max="${addDays(tomorrow,365)}" value="${visit.day||''}" required></label>
   <label>${L(guest)}<input name="guests" type="number" inputmode="numeric" min="1" max="60" value="${visit.guests}" required></label></div>
   <div class="bookingNote" aria-live="polite"></div>
   ${contactFields({wish:wishes})}${sendFields('Изпрати заявката|Send request|Trimite cererea')}</form></div>`);
  const form=q('#tastingForm'),f=form.elements;
  const look=()=>{
   const dinner=f.kind.value==='dinner';
   Object.assign(visit,{kind:f.kind.value,day:f.day.value,guests:f.guests.value});
   f.guests.min=dinner?10:1;f.guests.max=dinner?20:60;
   form.querySelector('.bookingNote').innerHTML=dinner?L('Вечерята е за групи от 10 до 20 души.|Dinner is for groups of 10 to 20.|Cina este pentru grupuri de 10–20 de persoane.'):''
  };
  form.addEventListener('input',look);look();
  wireForm(form,{
   build:f=>({type:'tasting',details:{kind:f.kind.value,day:f.day.value,guests:+f.guests.value,wish:f.wish.value.trim()}}),
   done:(answer,sent)=>{const s=sent.details;show({title:'Получихме заявката ви|We have your request|Am primit cererea dvs.',
    state:'Посещението още не е потвърдено. Ще ви се обадим, за да уговорим деня и часа.|Your visit is not confirmed yet. We will call you to agree the day and time.|Vizita nu este încă confirmată. Vă sunăm pentru a stabili ziua și ora.',
    rows:[['Посещение|Visit|Vizită',L(visits.find(([k])=>k===s.kind)[1])],[date,on(s.day)],[guest,s.guests],phoneRow(sent),...wishRow(s.wish)]},answer)}
  })
 }

 // ── "call me" beside the wedding planner ──
 function callbackDialog(details=()=>({})){
  openModal(`<div class="modaltext">${head('','Да ви се обадим ли?|Shall we call you?|Vă sunăm noi?')}
   <p>${L('Оставете телефон и ще уточним всичко с един разговор.|Leave your number and we will go through everything in one call.|Lăsați numărul și stabilim totul într-o singură convorbire.')}</p>
   <form id="callbackForm">${contactFields()}
   <label>${L('Кога да ви потърсим? (по избор)|When should we call? (optional)|Când să vă sunăm? (opțional)')}<input name="when" maxlength="80"></label>
   ${sendFields('Обадете ми се|Call me|Sunați-mă')}</form></div>`);
  wireForm(q('#callbackForm'),{
   build:f=>({type:'callback',details:{when:f.when.value.trim(),...details()}}),
   done:(answer,sent)=>show({title:'Ще ви се обадим|We will call you|Vă vom suna',
    state:'Записахме номера ви. Датата за сватбата още не е запазена, ще я уговорим по телефона.|We have your number. The wedding date is not booked yet; we will agree it on the phone.|Am notat numărul. Data nunții nu este încă rezervată, o stabilim la telefon.',
    rows:[['Име|Name|Nume',escape(sent.contact.name)],phoneRow(sent),...(sent.details.when?[['Кога|When|Când',escape(sent.details.when)]]:[])]},answer)
  })
 }

 // ── a stay for a group ──
 function groupDialog(stay){
  const today=sofiaNow().date;
  openModal(`<div class="modaltext">${head('PARK HOTEL','Престой за група|Group stay|Sejur de grup')}
   <p>${L('Кажете ни кога идвате и колко души сте. Ще ви предложим стаи и обща цена.|Tell us when you are coming and how many you are. We will suggest rooms and a total price.|Spuneți-ne când veniți și câți sunteți. Vă propunem camere și un preț total.')}</p>
   <form id="groupForm"><div class="two"><label>${L('Настаняване|Check-in|Sosire')}<input type="date" name="from" min="${today}" required value="${stay.start}"></label>
   <label>${L('Напускане|Check-out|Plecare')}<input type="date" name="to" min="${addDays(stay.start,1)}" required value="${stay.end}"></label></div>
   <div class="two"><label>${L('Възрастни|Adults|Adulți')}<input type="number" inputmode="numeric" name="adults" min="1" max="120" required value="${stay.adults}"></label>
   <label>${L('Деца|Children|Copii')}<input type="number" inputmode="numeric" name="children" min="0" max="60" value="${stay.children}"></label></div>
   ${contactFields({email:'optional',wish:wishes})}${sendFields('Поискай предложение|Ask for an offer|Cere o ofertă')}</form></div>`);
  const form=q('#groupForm'),f=form.elements;
  // Only a new arrival moves the departure (see stay.js).
  form.addEventListener('input',e=>{if(e.target===f.from&&isDay(f.from.value)){f.to.min=addDays(f.from.value,1);if(f.to.value<=f.from.value)f.to.value=f.to.min}});
  wireForm(form,{
   build:f=>({type:'stay',details:{from:f.from.value,to:f.to.value,adults:+f.adults.value,children:+f.children.value||0,room:stay.room,wish:f.wish.value.trim()}}),
   done:(answer,sent)=>{const s=sent.details;show({title:'Получихме запитването ви|We have your enquiry|Am primit cererea dvs.',
    state:'Стаите още не са запазени. Ще ви изпратим предложение със свободните стаи и цената.|Your rooms are not booked yet. We will send you an offer with the available rooms and the price.|Camerele nu sunt încă rezervate. Vă trimitem o ofertă cu camerele libere și prețul.',
    rows:[['Престой|Stay|Sejur',L(dateText(s.from))+' –<br>'+L(dateText(s.to))],['Възрастни|Adults|Adulți',s.adults],...(s.children?[['Деца|Children|Copii',s.children]]:[]),phoneRow(sent),...wishRow(s.wish)]},answer)}
  })
 }
 return {tableDialog,eventDialog,tastingDialog,callbackDialog,groupDialog,show}
}
