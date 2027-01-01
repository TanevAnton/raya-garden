// The HTML around a page: head, share card, language addresses, search data.
import {site} from '../src/config.js';
import {routes,suiteKeys,parentKey,layoutKey} from '../src/routes.js';
import {meta,pageTitle,pageText} from '../src/seo.js';
export const langs=['bg','en','ro'];
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const name=(key,n)=>key==='home'?'RAYA Garden':routes[key][1].split('|')[n];

// Runs before anything is drawn: a guest whose language we know goes straight
// to it instead of seeing the page switch. Nothing is asked from any server.
// Search engines are left where they are, so /hotel stays Bulgarian for them.
const languageFirst=`(function(){try{var q=new URLSearchParams(location.search),l=q.get('lang'),k='raya.lang',c=function(s){return s==='bg'||s==='en'||s==='ro'};if(c(l)){localStorage.setItem(k,l);return}if(/bot|crawl|spider|slurp|externalhit|google|lighthouse|headless/i.test(navigator.userAgent))return;var s=localStorage.getItem(k);if(!c(s)){var a=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'bg']).map(function(x){return x.slice(0,2).toLowerCase()}),z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){}s=a[0]==='bg'?'bg':a[0]==='ro'||z==='Europe/Bucharest'||z==='Europe/Chisinau'?'ro':a.indexOf('bg')>0||(a[0]==='en'&&z==='Europe/Sofia')?'bg':'en'}if(s!=='bg'){q.set('lang',s);location.replace(location.pathname+'?'+q+location.hash)}}catch(e){}})()`;

export const address=(key,slug='')=>key==='event'?'/event/'+slug:'/'+routes[key][0];
export const canonical=(path,lang)=>site.origin+(path==='/'?'/':path)+'?lang='+lang;

function searchData(key,n,prices,share,path){
 const url=canonical(path,langs[n]),place={'@type':'PostalAddress',streetAddress:['Парк „Света гора“','Sveta Gora Park','Parcul Sveta Gora'][n],addressLocality:['Велико Търново','Veliko Tarnovo','Veliko Târnovo'][n],postalCode:'5000',addressCountry:'BG'};
 const geo={'@type':'GeoCoordinates',latitude:43.0713391,longitude:25.6492636},map='https://g.page/Park-Hotel-RAYA-Garden?share';
 const graph=[{
  '@type':'Hotel','@id':site.origin+'/#hotel',name:'Park Hotel RAYA Garden',url:site.origin+'/',image:share('hotel'),
  telephone:site.phone,email:site.email,priceRange:`${prices[0]}–${prices[2]} €`,checkinTime:'14:00',checkoutTime:'12:00',numberOfRooms:50,
  address:place,geo,hasMap:map,sameAs:['https://www.instagram.com/parkhotel_raya_garden/','https://www.facebook.com/hotel.sveta.gora'],
  amenityFeature:[['Безплатен Wi-Fi','Free Wi-Fi','Wi-Fi gratuit'],['Безплатен паркинг','Free parking','Parcare gratuită'],['Закуска','Breakfast','Mic dejun'],['Ресторант','Restaurant','Restaurant'],['Зарядна станция за електромобили','EV charging','Încărcare pentru mașini electrice'],['Конферентна зала','Conference room','Sală de conferințe']].map(a=>({'@type':'LocationFeatureSpecification',name:a[n],value:true}))
 }];
 if(['restaurant','menu','drinks','wines'].includes(key))graph.push({
  '@type':'Restaurant','@id':site.origin+'/#restaurant',name:'Fish & Beef · RAYA Garden',url:canonical('/restaurant',langs[n]),image:share('restaurant'),
  telephone:site.phone,address:place,geo,hasMap:map,acceptsReservations:true,
  servesCuisine:[['Риба','Seafood','Pește'][n],['Стекове','Steak','Fripturi'][n],['Българска кухня','Bulgarian','Bucătărie bulgărească'][n]],
  hasMenu:canonical('/restaurant/menu',langs[n]),parentOrganization:{'@id':site.origin+'/#hotel'}
 });
 const ix=suiteKeys.indexOf(key);
 if(ix>=0)graph.push({'@type':'HotelRoom',name:name(key,n),url,image:share('hotel'),containedInPlace:{'@id':site.origin+'/#hotel'},
  occupancy:{'@type':'QuantitativeValue',maxValue:ix===2?4:2},floorSize:{'@type':'QuantitativeValue',value:[18,20,40][ix],unitCode:'MTK'}});
 if(key!=='home'&&key!=='missing'){
  const parent=parentKey(key),trail=[['home','/']];
  if(parent!==key)trail.push([parent,address(parent)]);
  trail.push([key,path]);
  graph.push({'@type':'BreadcrumbList',itemListElement:trail.map(([k,p],i)=>({'@type':'ListItem',position:i+1,name:name(k,n),item:canonical(p,langs[n])}))});
 }
 return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c');
}

/**
 * key    page name from routes.js
 * lang   bg | en | ro
 * build  what build.mjs made: {mode,css,script,preload[],files,share(name),prices}
 * body   ready-made content, or '' for a page drawn by the browser alone
 * slug, title, text, image   for event pages from the content editor;
 *                            `titles` is the title in all three languages
 */
export function documentHtml({key,lang,build,body='',slug='',title='',titles,text='',image=''}){
 const n=langs.indexOf(lang),{mode,files}=build,live=mode==='live',path=address(key,slug);
 const all=langs.map((l,i)=>titles?titles[i]+' | RAYA Garden':pageTitle(key,i));
 const T=all[n],D=text||pageText(key,n,build.prices),card=image||build.share(meta[key].share);
 const open=live&&meta[key].index!==false,url=canonical(path,lang);
 const hints=key==='home'?`
<link rel="preload" as="image" href="${files['open.webp']}" media="(min-aspect-ratio:94/100)" fetchpriority="high">
<link rel="preload" as="image" href="${files['phone.webp']}" media="(max-aspect-ratio:94/100)" fetchpriority="high">`:'';
 const aboutDemo=mode==='demo'&&key==='home'&&lang==='bg'?`
<meta name="claude:search" content="Clickable preview of the redesigned Park Hotel RAYA Garden website in Bulgarian, English and Romanian: rooms, restaurant, garden, events and weddings, winery, offers and contacts. It opens with a 3D tour of the hotel at sunset. Forms, prices and the wedding calculator can be tried; nothing is sent or booked.">`:'';
 const static_=mode==='demo'?'':`
<script>${languageFirst}</script>`;
 return `<!doctype html>
<html lang="${lang}" data-entry="${key}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1${mode==='demo'?'':', viewport-fit=cover'}">${static_}
<title data-all="${esc(JSON.stringify(all))}">${esc(T)}</title>${aboutDemo}${D?`
<meta name="description" content="${esc(D)}">`:''}
<meta name="robots" content="${open?'index,follow,max-image-preview:large':'noindex,nofollow'}">
<meta name="theme-color" content="#15362b">${live&&key!=='missing'?`
<meta name="facebook-domain-verification" content="${site.facebookDomain}">
<link rel="canonical" href="${esc(url)}">
${langs.map(l=>`<link rel="alternate" hreflang="${l}" href="${esc(canonical(path,l))}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${site.origin+path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Park Hotel RAYA Garden">
<meta property="og:title" content="${esc(T)}">
<meta property="og:description" content="${esc(D)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(card)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${['bg_BG','en_US','ro_RO'][n]}">
<meta name="twitter:card" content="summary_large_image">`:''}
<link rel="icon" type="image/png" href="${files['logo.png']}">
<link rel="apple-touch-icon" href="${files['logo.png']}">
<link rel="preload" as="font" href="${files['CormorantGaramond_400Regular.woff2']}" type="font/woff2" crossorigin>
<link rel="preload" as="font" href="${files['Manrope_400Regular.woff2']}" type="font/woff2" crossorigin>${hints}
<link rel="stylesheet" href="${build.css}">
<script type="module" src="${build.script}"></script>${build.preload.map(p=>`
<link rel="modulepreload" href="${p}">`).join('')}
<noscript><style>.reveal{opacity:1!important;transform:none!important}</style></noscript>${live&&key!=='missing'?`
<script type="application/ld+json">${searchData(key,n,build.prices,build.share,path)}</script>`:''}
</head>
<body class="${key==='home'?'':'innerPage'}" data-page="${layoutKey(key)}">
<div id="app">${body||`<div class="beforeStart"><p>RAYA Garden</p><noscript>${['Телефон 0896 100 100. За да видите сайта, включете JavaScript.','Phone +359 896 100 100. Please turn on JavaScript to see the site.','Telefon +359 896 100 100. Pentru a vedea site-ul, activați JavaScript.'][n]}</noscript></div>`}</div>
</body></html>
`;
}
