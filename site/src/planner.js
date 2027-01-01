// The wedding planner: four steps, a running estimate, and an enquiry at the
// end. The sum the couple sees here is worked out again on the server from the
// same offer, and the receipt shows the server's figure.
import data from './wedding.json';
import {L,t,escape,localDate,dateText} from './i18n.js';
import {ico as I} from './icons.js';
import {site} from './config.js';
import {href} from './routes.js';
import {content} from './live.js';
import {sofiaNow,addDays} from './dates.js';
import {busyOn,taken} from './today.js';
import {contactFields,sendFields,wireForm,phoneRow} from './forms.js';
const title='Вашата сватба|Your wedding|Nunta voastră',choose='Изберете меню|Choose a menu|Alegeți meniul';
const sections=['Дата и гости|Date & guests|Data și invitații','Меню|Menu|Meniu','Услуги|Extras|Opțiuni','Преглед|Review|Rezumat'];
const titles=['Дата и гости|Date and guests|Data și invitații',choose,'Допълнителни услуги|Optional extras|Servicii suplimentare','Вашата оферта|Your estimate|Oferta voastră'];
const adult='Стандартни менюта|Standard menus|Meniuri standard',kids='Детски менюта|Children’s menus|Meniuri pentru copii';
const estimate='Ориентировъчно с ДДС|Estimate incl. VAT|Estimare cu TVA';
const per='на човек|per person|de persoană', hour='на час|per hour|pe oră';
const ceremony='Изнесен ритуал|Outdoor ceremony|Ceremonie în aer liber';
const period='Още нямаме дата|We have no date yet|Încă nu avem o dată';
const guest='Гости|Guests|Invitați', hours='Часове|Hours|Ore',priceLater='По договаряне|By quotation|La cerere';
const champagne='Пенливо розе Pet Nat|Sparkling Pet Nat rosé|Roze spumant Pet Nat';
const price=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+'\u00a0€';
const range=(min,max)=>min===max?price(min):price(min)+' – '+price(max);
const pick=(words,name,options)=>`<label>${L(words)}<select name="${name}">${options.map((o,i)=>`<option value="${i}" data-tr="${escape(o)}">${escape(t(o))}</option>`).join('')}</select>${I('down',17)}</label>`;
export function weddingPage({pic}){
 const num=(n,label,v,min=0,max=data.max)=>`<label class="wdField">${L(label)}<input type="number" inputmode="numeric" name="${n}" value="${v}" min="${min}" max="${max}" required></label>`;
 const tick=(n,label,amount='',i=false)=>`<label class="wdToggle"><input name="${n}" type="checkbox" ${i?'checked':''}>${L(label)}${amount?' <strong>'+amount+'</strong>':''}</label>`;
 const list=a=>`<ul>${a.map(t=>'<li>'+L(t)+'</li>').join('')}</ul>`;
 const disclosure=(text,a)=>`<details><summary>${L(text)}</summary>${list(a)}</details>`;
 const intro=`
  <div data-wed-date><label class="wdField">${L('Предпочитана дата|Preferred date|Data preferată')}<input type="date" name="wdDate" required></label><p class="wdHint" data-wed-taken hidden>${L(taken)}</p></div>
  ${tick('flex',period)}
  <div data-wed-flex hidden><label class="wdField">${L('Предпочитан месец (по избор)|Preferred month (optional)|Luna preferată (opțional)')}<input name="wdMonth" type="month"></label></div>
  <div class="wdTwo">${num('standard',adult,80,1)}${num('kids',kids,0,0,data.max-1)}</div>
  <p class="wdHint">${L(`До ${data.max} гости. Детското меню е за деца до ${data.childMaxAge} г.|Up to ${data.max} guests. Children’s menus are for ages ${data.childMaxAge} and under.|Cel mult ${data.max} de invitați. Meniu pentru copii până la ${data.childMaxAge} ani.`)}</p>
  <div class="wdQuote" data-wed-rate></div>
  ${disclosure('Какво включва цената|What’s included|Ce include prețul',data.includes)}
  <a class="wdPdf" target="_blank" rel="noopener noreferrer" data-file="weddings" href="${content.files.weddings}">${L('Сватбена оферта|Wedding offer|Ofertă de nuntă')} · PDF</a>`;
 const menus=`
  <div class="paperScene">${pic('H04','Маси в ресторанта|Restaurant tables|Mesele restaurantului')}</div>
  <p>${L('Всяко меню е четиристепенно. Изберете салатата и основното ястие за гостите си.|Choose the salad and main course for your four-course menu.|Alegeți salata și felul principal pentru meniul cu patru feluri.')}</p>
  <div class="wdDishes">${data.menus.map((m,i)=>`<label class="wdDish"><input type="radio" name="dish" value="${i}" ${!i?'checked':''}><span><b>${L(m.main)}</b>${L(m.salad)}<small>${L(m.detail)}</small></span></label>`).join('')}</div>
  ${disclosure('Към всяко меню|Served with every menu|La fiecare meniu',[...data.shared,...data.drinks])}
  <section data-wed-kids hidden><h3>${L(kids)}</h3><p>${L(data.childDrinks)} · ${price(data.childPrice)}</p>
    ${num('childA',data.children[0],0)}
    <div class="wdLine">${L(data.children[1])}<b data-wed-second></b></div>
    <p class="wdHint">${L('Останалите деца получават второто меню.|The remaining children receive the second menu.|Ceilalți copii primesc al doilea meniu.')}</p>
  </section>
  <label class="wdField">${L('Хранителни изисквания (по избор)|Dietary needs (optional)|Preferințe alimentare (opțional)')}<textarea maxlength="400" rows="2" name="diet"></textarea></label>`;
 const extras=`
 <div class="paperScene">${pic('H00','Тераса с панорама към града|Terrace overlooking the city|Terasa cu vedere spre oraș') }${pic('N62','Беседка в градината|Garden gazebo|Foișor în grădină')}</div>
 <div class="wdOptions">
  ${tick('ceremony',ceremony,price(data.extras[0].price)+' / '+L(per))}
  <section data-wed-ceremony hidden class="wdDetail">
   <p>${L('Включени са три хапки на гост, минерална вода и пенливо розе за пълнолетните. Наемът на избраното място се добавя отделно.|Includes three bites per guest, mineral water and sparkling rosé for adults. The venue fee is added separately.|Sunt incluse trei gustări de persoană, apă minerală și roze spumant pentru adulți. Chiria spațiului se adaugă separat.')}</p>
   ${pick('Място за ритуала|Ceremony location|Locul ceremoniei','wdLocation',data.locations.map(i=>i.label))}
   ${num('covers',guest,80,1)}
   ${pick('Пенливо вино за пълнолетните|Sparkling wine for adults|Vin spumant pentru adulți','glass',[champagne,...data.champagne.map(c=>c.label+' +'+price(c.price))])}
   ${num('adultToast','Чаши за пълнолетни|Adult servings|Pahare pentru adulți',80,0)}
   <p class="wdHint">${L('Доплащането е само за избраните чаши. Уточнете безалкохолните напитки за останалите гости.|Only the selected servings incur the upgrade. Confirm non-alcoholic drinks for other guests.|Suplimentul se aplică numai paharelor alese. Confirmați băuturile nealcoolice pentru ceilalți invitați.')}</p>
   <fieldset><legend>${L('Изберете три хапки|Choose three bites|Alegeți trei gustări')} <b data-wed-chosen></b></legend>
    ${data.bites.map((a,i)=>tick('bite'+i,a)).join('')}
   </fieldset>
  </section>
  ${data.extras.slice(1).map(o=>`<div data-wed-option="${o.id}">${tick(o.id,o.label,price(o.price)+(o.unit==='per_hour'?' / '+L(hour):''))}
   <p class="wdHint" data-wed-bundled hidden>${L('Необходимо за избрания ритуал|Required by your ceremony location|Necesar pentru locul ceremoniei')}</p>
   ${o.unit==='per_hour'?`<section class="wdDetail" data-wed-hours hidden>${o.id==='overtime'?L('След 23 ч. или след шестия час.|After 23:00 or the sixth hour.|După ora 23:00 sau după șase ore.'):''}${num(o.id+'Hours',hours,1,1,24)}</section>`:''}</div>`).join('')}
  ${data.requests.map(o=>tick(o.id,o.label,o.price?price(o.price)+' / '+L(per):o.fromPrice?L(`от ${price(o.fromPrice)} / стая|from €${o.fromPrice} per room|de la ${price(o.fromPrice)} / cameră`):L(priceLater))).join('')}
  <section class="wdDetail" data-wed-rooms hidden>${num('roomTotal','Брой стаи|Rooms requested|Număr de camere',1,1,50)}</section>
 </div>
 <label class="wdField">${L('Други желания (по избор)|Other requests (optional)|Alte solicitări (opțional)')}<textarea maxlength="400" rows="2" name="wishes"></textarea></label>`;
 const review=`<div class="paperScene">${pic('E28',title)}</div><div data-wed-review></div>
  ${disclosure('Условия на офертата|Offer conditions|Condițiile ofertei',data.conditions)}
  <h3>${L('Как да ви отговорим?|How do we reach you?|Cum vă contactăm?')}</h3>
  ${contactFields({email:'optional'})}
  ${sendFields('Изпрати запитването|Send enquiry|Trimite cererea').replace(/<button[\s\S]*$/,'')}`;
 return `<div id="rgPlan"><div class="rgPlanBack"><a href="${href('events')}">${I('close',18)}${L('Обратно към събитията|Back to events|Înapoi la evenimente')}</a></div>
 <section class="wdStudio">
  <aside class="wdVista"><div class="deskPhoto">${['E30','B04','H00','A66','N62'].map((id,i)=>pic(id,title,i?'':'chosen')).join('')}
   <div><p class="kicker">RAYA Garden</p><h1>${L(title)}</h1></div></div></aside>
  <div class="wdBody">
   <div class="wdBalance" aria-live="polite"><div>${L(estimate)}<small data-wed-headcount></small></div><b data-wed-total></b></div>
   <div class="wdSheet">
   <div class="wdSteps">${sections.map((s,i)=>`<button type="button" data-wed-tab="${i}">${L(s)}</button>`).join('')}</div>
   <form id="wedStudioForm" novalidate>
    ${[intro,menus,extras,review].map((s,i)=>`<div data-wed-panel="${i}" ${i?'hidden':''}><h2 tabindex="-1">${L(titles[i])}</h2>${s}</div>`).join('')}
    <div role="alert" data-wed-error hidden></div>
    <div class="wdActions"><button type="button" data-wed-back hidden>${L('Назад|Back|Înapoi')}</button>
      <button class="darkbtn" type="submit" data-wed-next>${L('Продължи|Continue|Continuă')}</button></div>
    <p class="wdReach"><button type="button" class="textLink" data-callback>${I('call',17)}${L('Предпочитате да ви се обадим?|Would you rather we called you?|Preferați să vă sunăm noi?')}</button><a class="wdPdf" href="${href('events')}">${L('Всички събития|All events|Toate evenimentele')}</a></p>
   </form>
   </div>
  </div>
 </section></div>`;
}

export function startWedding({requests}){
 const host=document.querySelector('.wdStudio');
 if(!host)return;
 const q=s=>host.querySelector(s),all=s=>[...host.querySelectorAll(s)];
 const form=q('#wedStudioForm'),f=form.elements,panels=all('[data-wed-panel]'),err=q('[data-wed-error]');
 const tabs=all('[data-wed-tab]'),imgs=all('.wdVista .deskPhoto>img'),next=q('[data-wed-next]'),back=q('[data-wed-back]');
 const n=k=>Math.min(+f[k].max||9999,Math.max(0,Math.floor(+f[k].value||0)));
 const checked=k=>f[k].checked;
 const bites=()=>data.bites.filter((a,i)=>checked('bite'+i));
 const tomorrow=addDays(sofiaNow().date,1);
 f.wdDate.min=tomorrow;f.wdDate.max=addDays(tomorrow,1460);f.wdMonth.min=tomorrow.slice(0,7);
 let active=0,autoToast=true,autoCovers=true,rows=[];
 const manual={terrace:false,lawn:false,tent:false};
 const monthName=()=>dateText(f.wdMonth.value+'-01',{month:'long',year:'numeric'});
 function update(){
  const standard=n('standard'),children=n('kids'),total=standard+children;
  const lo=total<data.threshold?data.high:data.low,hi=standard<data.threshold?data.high:data.low;
  const valid=standard>=1&&total<=data.max&&f.standard.validity.valid&&f.kids.validity.valid;
  const flexible=checked('flex');
  q('[data-wed-taken]').hidden=!busyOn(f.wdDate.value);q('[data-wed-date]').hidden=flexible;q('[data-wed-flex]').hidden=!flexible;
  q('[data-wed-kids]').hidden=!children;
  f.childA.max=String(children);
  if(+f.childA.value>children)f.childA.value=children;
  q('[data-wed-second]').textContent=String(children-n('childA'));
  q('[data-wed-rate]').innerHTML=valid?
   `<span>${standard} × ${range(lo,hi)}${children?' + '+children+' × '+price(data.childPrice):''}</span><small>${L(lo!==hi?
    `Заедно с децата гостите са поне ${data.threshold}. Хотелът ще потвърди коя цена важи.|Children bring the group to at least ${data.threshold}. The hotel will confirm which rate applies.|Cu copiii sunt cel puțin ${data.threshold} de invitați. Hotelul va confirma tariful.`:
    `При ${data.threshold} или повече стандартни менюта цената е ${price(data.low)} на човек, а под ${data.threshold} е ${price(data.high)}.|€${data.low} per person for ${data.threshold} or more standard menus, €${data.high} for smaller groups.|${price(data.low)} de persoană pentru cel puțin ${data.threshold} de meniuri standard, ${price(data.high)} pentru grupuri mai mici.`)}</small>`:
    L(`Изберете от 1 до ${data.max} гости с поне едно стандартно меню.|Choose 1–${data.max} guests, including at least one standard menu.|Alegeți între 1 și ${data.max} de invitați, cu cel puțin un meniu standard.`);
  const ceremonyOn=checked('ceremony'),place=data.locations[+f.wdLocation.value];
  const lawn=ceremonyOn?place.id==='garden':manual.lawn||manual.tent;
  q('.wdOptions').parentElement.classList.toggle('lawnSelected',lawn);
  imgs[2].classList.toggle('chosen',active===2&&!lawn);
  imgs[4].classList.toggle('chosen',active===2&&lawn);
  q('[data-wed-ceremony]').hidden=!ceremonyOn;
  q('[data-wed-rooms]').hidden=!checked('accommodation');
  if(autoCovers)f.covers.value=total;else if(n('covers')>total&&total>0)f.covers.value=total;
  f.covers.max=String(total);
  const servings=Math.min(n('covers'),standard);
  f.adultToast.max=String(servings);
  if(autoToast||+f.adultToast.value>servings)f.adultToast.value=servings;
  const selected=bites();
  q('[data-wed-chosen]').textContent=' · '+selected.length+' / 3';
  data.bites.forEach((v,i)=>{const a=f['bite'+i];a.disabled=!a.checked&&selected.length>=3;});
  let sum=children*data.childPrice;
  const menu=data.menus[+f.dish.value];
  let day=flexible?(f.wdMonth.value?L(monthName()):L(period)):f.wdDate.value?L(dateText(f.wdDate.value)):'—';
  rows=[['Дата|Date|Data',day],[guest,String(total)],[adult,standard+' × '+range(lo,hi)],[sections[1],L(menu.salad)+'<br>'+L(menu.main)]];
  if(children){
   rows.push([kids,children+' × '+price(data.childPrice)]);
   data.children.forEach((a,i)=>{const amount=i?children-n('childA'):n('childA');if(amount)rows.push([a,String(amount)])});
  }
  if(f.diet.value.trim())rows.push(['Хранене|Dietary notes|Preferințe',escape(f.diet.value.trim())]);
  data.extras.slice(1).forEach(({id})=>{
    const row=q('[data-wed-option="'+id+'"]'),required=ceremonyOn&&place.requires.includes(id);
    const assigned=ceremonyOn&&id in manual;
    if(id in manual)f[id].checked=assigned?required:manual[id];
    f[id].disabled=assigned;
    row.querySelector('[data-wed-bundled]').hidden=!required;
    row.hidden=assigned&&!required;
    const qty=row.querySelector('[data-wed-hours]');
    if(qty)qty.hidden=!checked(id);
  });
  const charge=(key,count,rate)=>{
   sum+=rate*count;
   rows.push([key,(count>1?count+' × ':'')+price(rate)]);
  };
  if(ceremonyOn){
   charge(ceremony,n('covers'),data.extras[0].price);
   rows.push(['Място|Location|Locație',L(place.label)],['Хапки|Bites|Gustări',selected.map(s=>L(s)).join(', ')]);
   const upgrade=data.champagne[Number(f.glass.value)-1];
   if(upgrade&&n('adultToast'))charge(upgrade.label,n('adultToast'),upgrade.price);
   else rows.push(['Наздравица|Toast|Toast',L(champagne)+' × '+n('adultToast')]);
  }
  data.extras.slice(1).forEach(item=>{
   if(checked(item.id))charge(item.label,item.unit==='per_hour'?n(item.id+'Hours'):1,item.price);
  });
  for(const req of data.requests)if(checked(req.id)){
    if(req.price)charge(req.label,total,req.price);
    else rows.push([req.label,(req.id==='accommodation'?n('roomTotal')+' · ':'')+L(priceLater)]);
  }
  if(f.wishes.value.trim())rows.push(['Още|Other requests|Alte solicitări',escape(f.wishes.value.trim())]);
  const amount=range(standard*lo+sum,standard*hi+sum);
  rows.push([estimate,amount]);
  q('[data-wed-total]').textContent=valid?amount:'—';
  q('[data-wed-headcount]').innerHTML=L(guest)+' · '+total;
  if(active===3)q('[data-wed-review]').innerHTML=rows.map(([name,value])=>`<div class="wdLine">${L(name)}<b ${String(value).endsWith('€')?'class="numberDue"':''}>${value}</b></div>`).join('')+
   (checked('decoration')||checked('accommodation')?`<p class="wdHint">${L('Услугите по договаряне не са включени в общата сума.|Quoted services are excluded from the estimate.|Serviciile la cerere nu sunt incluse în estimare.')}</p>`:'');
 }
 function show(index,scroll=true){
  active=index;
  host.dataset.step=String(index);
  panels.forEach((panel,i)=>{
   panel.hidden=i!==index;tabs[i].setAttribute('aria-pressed',String(i===index));imgs[i].classList.toggle('chosen',i===index);
  });
  back.hidden=!active;err.hidden=true;
  next.innerHTML=L(active===3?'Изпрати запитването|Send enquiry|Trimite cererea':'Продължи|Continue|Continuă');
  update();
  if(scroll){
    panels[active].querySelector('h2').focus({preventScroll:true});
    q('.wdBody').scrollIntoView({block:'start',behavior:'instant'});
  }
 }
 function validate(i){
  if(i===0&&!checked('flex')&&!f.wdDate.value)return [f.wdDate,'Изберете дата или отбележете, че още нямате.|Choose a date, or tick that you have none yet.|Alegeți o dată sau bifați că încă nu aveți una.'];
  if(i===0&&!checked('flex')&&f.wdDate.value<tomorrow)return [f.wdDate,'Изберете по-късна дата.|Choose a later date.|Alegeți o dată mai târzie.'];
  if(i===0&&n('standard')+n('kids')>data.max)return [f.standard,`Максимум ${data.max} гости общо.|Up to ${data.max} guests in total.|Cel mult ${data.max} de invitați în total.`];
  if(i===2&&checked('ceremony')&&bites().length!==3)return [q('.wdDetail fieldset input:not(:disabled)'),'Изберете точно три хапки.|Please choose three bites.|Alegeți exact trei gustări.'];
  const bad=[...panels[i].querySelectorAll('input,select')].find(input=>{
   if(input.disabled||input.validity.valid)return false;
   for(let p=input;p&&p!==panels[i];p=p.parentElement)if(p.hidden)return false;
   return true;
  });
  if(bad)return [bad,'Проверете стойността в това поле.|Check the highlighted field.|Verificați câmpul indicat.'];
 }
 function go(to){
  if(to>active)for(let i=0;i<to;i++){
   const issue=validate(i);
   if(issue){
    if(i!==active)show(i);
    err.innerHTML=L(issue[1]);err.hidden=false;
    const field=issue[0];
    const area=field.closest('fieldset')||field.closest('label');
    area.after(err);
    field.focus({preventScroll:true});field.scrollIntoView({block:'center',behavior:'instant'});return;
   }
  }
  show(to);
 }
 form.addEventListener('input',e=>{
   err.hidden=true;
   const field=e.target;
   if(field.name==='covers')autoCovers=false;
   if(field.name==='adultToast')autoToast=false;
   if(field.name in manual)manual[field.name]=field.checked;
   update();
 });
 // Steps one to three move on; only the last one sends (wireForm below). What a
 // press does is settled before the step changes: the one that opens the last
 // step must not send it as well. Nor may the second half of a double click.
 let sending=false,moved=0;
 form.addEventListener('submit',e=>{
  e.preventDefault();sending=false;
  if(Date.now()-moved<400)return;
  if(active===3){sending=true;return}
  const from=active;go(from+1);if(active!==from)moved=Date.now()
 });
 // What the hotel gets: the choices, never the sums.
 function choices(){
  const standard=n('standard'),children=n('kids'),extras={},wanted={};
  for(const {id,unit} of data.extras.slice(1))if(checked(id))extras[id]={selected:true,...(unit==='per_hour'?{hours:n(id+'Hours')}:{})};
  if(checked('ceremony')){
   const glass=data.champagne[+f.glass.value-1],servings=n('adultToast');
   extras.ceremony={selected:true,covers:n('covers'),location:data.locations[+f.wdLocation.value].id,
    catering:data.biteIds.filter((id,i)=>checked('bite'+i)),upgrades:glass&&servings?[glass.id]:[],upgradeCovers:servings}
  }
  for(const {id} of data.requests)if(checked(id))wanted[id]={selected:true,...(id==='accommodation'?{rooms:n('roomTotal')}:{})};
  const a=n('childA');
  return {type:'wedding',offerVersion:data.version,
   date:checked('flex')?{mode:'period',period:f.wdMonth.value?monthName().split('|')[0]:''}:{mode:'date',date:f.wdDate.value},
   guests:{standard,children},menus:{primary:data.menus[+f.dish.value].id},
   childMenus:children?{[data.childIds[0]]:a,[data.childIds[1]]:children-a}:{},
   dietary:f.diet.value.trim(),extras,requests:wanted,otherWishes:f.wishes.value.trim()}
 }
 wireForm(form,{path:'/api/wedding-enquiry.php',scope:panels[3],ready:()=>sending,build:choices,
  check:()=>{
   // Something changed in an earlier step after it was checked.
   for(let i=0;i<3;i++){const issue=validate(i);if(issue){show(i);return issue}}
  },
  done:(answer,sent)=>{
   const e=answer.estimate,sum=e?range(Math.round(e.minCents/100),Math.round(e.maxCents/100)):rows.at(-1)[1];
   requests.show({title:'Получихме запитването ви|We have your enquiry|Am primit cererea voastră',
    state:'Датата още не е запазена. Ще ви се обадим, за да потвърдим деня, избраното и крайната цена.|Your date is not booked yet. We will call you to confirm the day, your choices and the final price.|Data nu este încă rezervată. Vă sunăm pentru a confirma ziua, opțiunile și prețul final.',
    rows:[...rows.slice(0,-1),[estimate,sum],phoneRow(sent)]},answer)
  }});
 q('[data-callback]').onclick=()=>requests.callbackDialog(()=>({
  day:checked('flex')?'':f.wdDate.value,period:checked('flex')&&f.wdMonth.value?monthName().split('|')[0]:'',guests:n('standard')+n('kids')}));
 tabs.forEach((b,i)=>b.onclick=()=>go(i));
 back.onclick=()=>go(Math.max(0,active-1));
 addEventListener('raya:content',update);
 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 show(0,false);
}
