// The build scripts read this file too, and they have no mode.
const demo=typeof __MODE__!=='undefined'&&__MODE__==='demo';
// The addresses of the site. They match the ones rayagarden.bg already uses:
// no slash at the end, languages as ?lang=en and ?lang=ro.
export const routes={
 home:['','RAYA Garden'],
 hotel:['hotel','Хотел|Hotel|Hotel'],
 restaurant:['restaurant','Ресторант|Restaurant|Restaurant'],
 events:['events','Събития|Events|Evenimente'],
 winery:['winery','Винарна|Winery|Cramă'],
 park:['park','Парк|Park|Parc'],
 contact:['contact','Контакти|Contact|Contact'],
 wedding:['svatben-konfigurator','Сватбен калкулатор|Wedding planner|Calculator de nuntă'],
 corporate:['events/firmena-vecherya','Фирмена вечеря|Team dinner|Cină de firmă'],
 seasonal:['event/nova-godina-2027','Нова година 2027|New Year 2027|Anul Nou 2027'],
 book:['book','Резервирай стая|Book a room|Rezervă o cameră'],
 visit:['visit','Преди пристигане|Before you arrive|Înainte de sosire'],
 explore:['explore','Пътеводител|Guest guide|Ghid'],
 standard:['hotel/standard','Двойна стая|Double room|Cameră dublă'],
 balcony:['hotel/standard-city','Двойна стая с балкон|Double with balcony|Cameră dublă cu balcon'],
 suite:['hotel/deluxe','Апартамент с балкон|Suite with balcony|Apartament cu balcon'],
 menu:['restaurant/menu','Меню|Food menu|Meniu'],
 drinks:['restaurant/drinks','Напитки|Drinks|Băuturi'],
 wines:['restaurant/wine-list','Винена листа|Wine list|Lista de vinuri'],
 offers:['offers','Оферти|Offers|Oferte'],
 gallery:['gallery','Галерия|Gallery|Galerie'],
 privacy:['privacy-policy','Поверителност|Privacy|Confidențialitate'],
 cookies:['cookies','Бисквитки|Cookies|Cookie-uri'],
 // Event pages the team publishes in the content editor: /event/<name>.
 event:['event','Събитие|Event|Eveniment'],
 missing:['404','Няма такава страница|Page not found|Pagina nu există']
};
// Places that live inside a page. /garden and /events/conference were pages of
// their own in the design; on the server they lead here (see .htaccess).
const places={garden:['restaurant','#garden'],conference:['events','#meeting']};
const placeNames={garden:'Лятна градина|Summer garden|Grădina de vară',conference:'Конферентна зала|Conference room|Sală de conferințe'};
const clean=path=>path.replace(/\/index\.html$/,'').replace(/^\/+|\/+$/g,'');
export function keyFor(path){
 const p=clean(path);
 const key=Object.keys(routes).find(k=>k!=='event'&&k!=='missing'&&routes[k][0]===p);
 return key||(/^event\/[a-z0-9-]+$/i.test(p)?'event':'missing')
}
export const eventSlug=path=>clean(path).split('/')[1]||'';
export function resolveEntry(){
 // The saved copy knows its own name; a page opened from a folder does not
 // have a meaningful address.
 const named=document.documentElement.dataset.entry;
 if(demo&&named)return named;
 const route=clean(location.pathname),place=Object.keys(places).find(k=>({garden:'garden',conference:'events/conference'})[k]===route);
 if(place){
   const [key,hash]=places[place];
   history.replaceState(null,'',href(key)+location.search+hash);
   return key
 }
 return keyFor(location.pathname)
}
const demoFile=key=>key==='home'?'index.html':routes[key][0].replaceAll('/','-')+'.html';
export const href=(key,hash='')=>places[key]?href(places[key][0],places[key][1]):
 (demo?demoFile(key):'/'+routes[key][0])+hash;
export const titleOf=key=>placeNames[key]||routes[key][1];
export const navKeys=['hotel','restaurant','events','winery','contact'];
export const tourKeys=["hotel","restaurant","garden"];
export const suiteKeys=['standard','balcony','suite'];
export const catalogueKeys=['menu','drinks','wines'];
export const parentKey=key=>suiteKeys.includes(key)||key==='book'||key==='visit'?'hotel':[...catalogueKeys,'garden'].includes(key)?'restaurant':['conference','offers','wedding','corporate','seasonal','event'].includes(key)?'events':key;
// The team dinner is the events page opened at the right place, with an
// address, a title and a share card of its own: the ads for companies lead there.
export const layoutKey=key=>key==='corporate'?'events':key;
