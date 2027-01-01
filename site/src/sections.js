import {href,suiteKeys} from './routes.js';
import {ico as I} from './icons.js';
import {rooms,roomNames,places,pins} from './content.js';
export const capacities=[150,120,80];
export const capacityText=(i)=>`До ${capacities[i]} гости|Up to ${capacities[i]} guests|Până la ${capacities[i]} oaspeți`;
export const roomPhotos=[['N08','A59','N24'],['H12','H13'],['A38','A34','H15']];
export const roomView=['Към парка|Park view|Vedere spre parc','Към града|City view|Vedere spre oraș','Към града|City view|Vedere spre oraș'];
const included=[
 ['coffee','Включена закуска|Breakfast included|Mic dejun inclus'],
 ['bell','Рецепция 24/7|24-hour reception|Recepție 24/7'],
 ['parking','Безплатен паркинг|Free parking|Parcare gratuită'],
 ['charger','Зарядна станция 300 kW|300 kW EV charging|Încărcare electrică 300 kW']
];
export const route='https://g.page/Park-Hotel-RAYA-Garden?share';
export const social=[['Instagram','https://www.instagram.com/parkhotel_raya_garden/'],['Facebook','https://www.facebook.com/hotel.sveta.gora']];
const albumName='Снимки|Photos|Fotografii';
export function sections({pic,label,L,iconButton,book}){
 const chapter=(n,title)=>`<p class="chapter"><span aria-hidden="true"></span>${L(title)}</p>`;
  return {rooms:`
 <section id="rooms" class="folio reveal">
   <div class="roomTitle">
    <div>${chapter(1,'Парк хотел|Park Hotel|Hotel Parc')}<h2>${L(pins[0])}</h2></div>
    <a class="comparisonLink" href="#compare">${I('space',19)}${L('Сравни цените|Compare rates|Comparați prețurile')}</a>
    <div class="checkin">${I('key',22)}<div>${L('Настаняване от 14:00|Check-in from 14:00|Sosire de la 14:00')}<br>${L('Напускане до 12:00|Check-out by 12:00|Plecare până la 12:00')}</div></div>
   </div>
   <div class="suiteLayout">
    <div class="suiteImage">
      <button class="viewRoom" data-gallery="3" data-match="N08" ${label('Разгледай снимките на стаите|View room photos|Vezi fotografiile camerelor')}>
      ${roomPhotos.flatMap((set,i)=>set.map((id,j)=>pic(id,roomNames[i],i+j===0?'show':''))).join('')}
      <span class="albumLink">${I('expand',18)}${L(albumName)}</span></button>
      <div class="pictureNav">${iconButton('left','Предишна снимка|Previous photo|Fotografia anterioară','data-shift="-1"')}<span id="photoNo">01 / 08</span>${iconButton('right','Следваща снимка|Next photo|Fotografia următoare','data-shift="1"')}</div>
    </div>
    <div class="roomList">
    ${rooms.map(([,size,guests,price,copy],i)=>`<article class="suite${i===0?' picked':''}">
      <h3><button data-suite="${i}" aria-expanded="${i===0}" aria-controls="detail${i}">${L(roomNames[i])}<i></i></button></h3>
      <div class="suiteBody" id="detail${i}" ${i?'inert':''}><div>
       <div class="measure"><span>${I('space',17)}${size} m²</span><span>${I('people',18)}${guests} ${L('гости|guests|oaspeți')}</span><span>${I('pin',17)}${L(roomView[i])}</span></div>
       <p>${L(copy)}</p><a class="moreRoom" href="${href(suiteKeys[i])}">${L('Виж стаята и удобствата|Room details and amenities|Detalii și facilități')}</a>
       <div class="roomAction"><div><b><span data-rate="${i}">${price}</span> €</b> / ${L('нощувка|night|noapte')}</div><button class="solid" data-reserve="${i}">${L(book)}</button></div>
      </div></div>
     </article>`).join('')}
    </div>
   </div>
   <div class="services">${included.map(([ic,txt])=>`<div>${I(ic,25)}${L(txt)}</div>`).join('')}</div>
 </section>`,
 nearby:`<section class="folio reveal" id="nearby">
   <div class="localTitle">${chapter(4,'Наоколо|Nearby|În zonă')}
   <h2>${L('Из Търново и околностите|In and around Tarnovo|Prin Târnovo și împrejurimi')}</h2></div>
   <div class="localGuide">
    <div class="localArt">${places.map(([p,n],i)=>pic(p,n,i===1?'show':'')).join('')}</div>
    <div class="localList">
     ${[1,0,2].map(i=>`<article class="${i===1?'picked':''}">
        <h3><button data-local="${i}" aria-expanded="${i===1}" aria-controls="place${i}">${L(places[i][1])}${I('plus',23)}</button></h3>
        <div class="localBody" id="place${i}" ${i===1?'':'inert'}><div>
         <p>${L(places[i][3])}</p>
         ${i===2?`<a href="${href('winery','#cellar')}" class="textLink">${L('Виж дегустациите|Explore tastings|Vezi degustările')}</a>`:''}
        </div></div></article>`).join('')}
    </div>
   </div>
 </section>`};
}
