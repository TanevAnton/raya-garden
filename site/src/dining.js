// The menu, the drinks and the wine list, with a search across all languages.
// Prices, portions and allergens are checked against the menu of the table
// ordering (public/api/qr-menu.json) every time the site is built. The weekly
// menu, a new price and a dish that is off for some days come from the content
// editor (today.js), what ran out tonight from the staff screen of the table
// ordering (at-table.js); all of it shows without a new build.
import food from './menu-full.json';
import drinks from './drinks-full.json';
import wine from './wine-full.json';
import {titleOf,href} from './routes.js';
import {content} from './live.js';
import {ico as I} from './icons.js';
import {each} from './i18n.js';
import {dishId} from './dish-id.js';
import {weekMenu,until} from './today.js';
import {atTable,watchTable} from './at-table.js';
import {sofiaNow} from './dates.js';

// [[allergen numbers of each dish], …] in the order of menu-full.json.
const inDish=__ALLERGENS__;
// The name of each row in the table ordering, 0 where it has none (lib/table-menu.mjs).
const tableId=__AT_TABLE__;
const allergens={1:'глутен|gluten|gluten',2:'ракообразни|crustaceans|crustacee',3:'яйца|eggs|ouă',4:'риба|fish|pește',5:'фъстъци|peanuts|arahide',6:'соя|soy|soia',7:'мляко|milk|lapte',8:'ядки|nuts|nuci și alune',9:'целина|celery|țelină',10:'синап|mustard|muștar',11:'сусам|sesame|susan',12:'сулфити|sulphites|sulfiți',13:'лупина|lupin|lupin',14:'мекотели|molluscs|moluște'};
const contains=list=>each((x)=>x('Алергени|Allergens|Alergeni')+': '+list.map(n=>x(allergens[n])).join(', '));

const lists={menu:food,drinks,wines:wine};
const menuName='Меню|Menu|Meniu';
const labels={menu:'Ястия|Food|Mâncare',drinks:'Напитки|Drinks|Băuturi',wines:'Вина|Wine|Vinuri'};
const searches={
 menu:'Ястие или съставка|Dish or ingredient|Preparat sau ingredient',
 drinks:'Търси напитка|Find a drink|Caută o băutură',
 wines:'Вино или изба|Wine or winery|Vin sau cramă'
};
const art={menu:['F03','F02'],drinks:['N16','F05'],wines:['N14','V03']};
const pdfName='Менюто в PDF|The menu as a PDF|Meniul în PDF';
const resetName='Изчисти търсенето|Clear search|Șterge căutarea';
const magnifier='<svg width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>';
const pages=Object.keys(lists);

export function catalogue(k,{L,pic,table,label}){
 const garden=new URLSearchParams(location.search).get('venue')==='garden';
 const [hero,still]=art[k],file=k==='wines'?'wines':'menu';
 return `<section class="rgList">
  <div class="rgListHero">
   ${pic(hero,'','chosen')}
   <a href="${href('restaurant',garden?'#garden':'')}" ${label(each(t=>'Fish & Beef, '+t(titleOf('restaurant')).toLowerCase()))}>Fish &amp; Beef</a>
   <h1>${L(menuName)}</h1>
   <button type="button" data-table ${garden?'data-venue="1"':''}>${L(table)}</button>
  </div>
  <div class="rgCatalogue">
   <div class="rgListTools">
    <nav ${label(menuName)}>${pages.map(n=>`<a href="${href(n)}${garden?'?venue=garden':''}" ${n===k?'aria-current="page"':''}>${L(labels[n])}</a>`).join('')}</nav>
    <div class="rgListUtility">
     <div class="rgFind">${magnifier}<input type="search" enterkeyhint="search" autocomplete="off" id="findPlate" aria-controls="plates" ${label(searches[k])}>
      <button type="button" hidden id="clearFilter" ${label(resetName)}>${I('close',18)}</button>
     </div>
     <a class="rgMenuPDF" data-file="${file}" href="${content.files[file]}" target="_blank" rel="noopener noreferrer" ${label(pdfName)}>${I('document',18)}PDF</a>
    </div>
   </div>
   <div class="rgListBody">
    <div class="rgListArt" aria-hidden="true">${pic(still)}</div>
    <div class="rgListResults">
     <a class="rgAtTable" hidden></a>
     <p role="status" aria-atomic="true" class="rgResultCount"></p>
     <div id="plates">${courseList(k,L)}</div>
     <p class="rgMenuNote">${L(k==='menu'?'Алергените са по данни от менюто на ресторанта. Ако имате алергия, кажете на сервитьора, преди да поръчате.|Allergens are listed as in the restaurant’s menu. If you have an allergy, please tell your waiter before you order.|Alergenii sunt cei din meniul restaurantului. Dacă aveți o alergie, spuneți-i ospătarului înainte de a comanda.':'За състава и алергените вижте менюто в PDF или попитайте екипа ни.|For ingredients and allergens, see the PDF menu or ask our team.|Pentru ingrediente și alergeni, consultați meniul PDF sau întrebați echipa noastră.')}</p>
    </div>
   </div>
  </div>
 </section>`;
}

// The weekly menu, while there is one, is the first course.
const week='Седмично меню|Weekly menu|Meniul săptămânii';
const courses=key=>{const w=key==='menu'&&weekMenu();return w?[[week,...w.dishes.map(d=>[d.name,d.note,'',d.price])],...lists[key]]:lists[key]};
const number=s=>+s.replace(',','.');
// Written into the page itself, so search engines and a phone on a slow
// connection have every dish and price before any script runs.
const courseList=(key,L)=>{
 const {changes}=content.now,today=sofiaNow().date,w=key==='menu'&&weekMenu();
 return courses(key).map(([heading,...items],c)=>{
  const weekly=w&&!c,course=w?c-1:c;
  const rows=items.map((item,i)=>{
   const [name,description,weight,listed]=item,has=key==='menu'&&!weekly?inDish[course][i]:[];
   const portion=weight===1?'бр.|pc|buc.':key==='menu'?'г|g|g':'мл|ml|ml';
   const news=weekly?null:changes[dishId(key,heading,item)];
   // A slip of the finger in the editor must not sell the sea bass for 2 euro.
   const price=news?.price&&number(news.price)>=number(listed)*.4&&number(news.price)<=number(listed)*2.5?news.price:listed;
   const gone=news?.until>=today||!weekly&&atTable.out.includes(tableId[key][course][i]);
   const small=gone?L('В момента няма|Not available now|Momentan indisponibil'):weight?weight+' '+L(portion):'';
   return `<li><div><h3>${L(name)}</h3>${description&&description!==heading?`<p>${L(description)}</p>`:''}${has.length?`<p class="rgAllergens">${L(contains(has))}</p>`:''}</div>
     <div class="rgPrice">${price?`<strong>${price} €</strong>`:''}${small?`<small>${small}</small>`:''}</div></li>`;
  });
  return `<details class="rgCourse${weekly?' rgWeek" open':'"'}><summary><span role="heading" aria-level="2">${L(heading)}${weekly?` <small>${L(until(w.to))}</small>`:''}</span>${I('plus',20)}</summary><ul>${rows.join('')}</ul></details>`
 }).join('')
};

// Search across the supplied translations so a named dish is easy to find even
// when the guest is reading the page in another language.
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
export function startMenu(key,{t,L}){
 const field=document.querySelector('#findPlate');
 const clear=document.querySelector('#clearFilter');
 const wrap=document.querySelector('#plates');
 const status=document.querySelector('.rgResultCount');
 const tools=document.querySelector('.rgListTools');
 let drawn,beforeSearch=null;
 function look(){
   const all=courses(key);
   drawn=[...wrap.children].map((group,c)=>{
     const [heading,...items]=all[c];
     return {group,rows:[...group.querySelectorAll('li')],terms:items.map(([name,d])=>normalize([heading,name,d].join(' ')))};
   })
 }
 look();
 function render(){
   const query=normalize(field.value);
   const words=query.split(/\s+/);
   clear.hidden=!field.value;
   if(query&&!beforeSearch)beforeSearch=drawn.map(c=>c.group.open);
   let count=0;
   drawn.forEach(({group,rows,terms},i)=>{
     let shown=0;
     rows.forEach((row,j)=>{
       row.hidden=!!query&&!words.every(word=>terms[j].includes(word));
       if(!row.hidden)shown++;
     });
     group.hidden=shown===0;
     if(query)group.open=!!shown;
     else if(beforeSearch)group.open=beforeSearch[i];
     count+=shown;
   });
   if(!query)beforeSearch=null;
   status.textContent=!query?'':count?t('Резултати|Results|Rezultate')+' · '+count:t('Няма съвпадения. Опитайте с друга дума.|No matches. Try another word.|Niciun rezultat. Încercați alt cuvânt.');
 }
 // A guest may start a search halfway through an open category. Bring
 // the first match into view without moving a toolbar already in place.
 function search(){
   render();
   if(status.getBoundingClientRect().top<tools.getBoundingClientRect().bottom-1){
     tools.parentElement.scrollIntoView({block:'start',behavior:'instant'});
   }
 }
 const reset=()=>{field.value='';search();field.focus({preventScroll:true})};
 field.oninput=search;
 field.onkeydown=e=>{
   if(e.key==='Escape'&&field.value){e.preventDefault();e.stopPropagation();reset()}
 };
 clear.onclick=reset;
 // Only while guests can order from their phone: the way there for someone who
 // sat down and opened the website instead of the code on the table.
 const order=document.querySelector('.rgAtTable');
 const refresh=()=>{
   field.placeholder=t(searches[key]);render();
   order.hidden=!atTable.open;
   if(atTable.open){order.innerHTML=L('Вече сте на масата? Поръчайте от телефона си|Already at the table? Order from your phone|Sunteți deja la masă? Comandați de pe telefon')+I('arrow',18);order.href='/menu'+t('|?lang=en|?lang=en')}
 };
 refresh();
 // The team changed something: draw the list again, with the same courses open.
 const redraw=()=>{
   const name=group=>group.querySelector('[data-langtext]').dataset.langtext,open=new Set(drawn.filter(c=>c.group.open).map(c=>name(c.group)));
   wrap.innerHTML=courseList(key,L);
   for(const group of wrap.children)if(open.has(name(group)))group.open=true;
   beforeSearch=null;look();refresh()
 };
 addEventListener('raya:content',redraw);
 addEventListener('raya:table',redraw);
 watchTable();
 return refresh;
}
