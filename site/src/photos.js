// Photographs: the right size for the space, and only when they are needed.
// Most come from the repository (media/); the team can put another one in the
// place of any of them in the content editor (studio/schemas/sitePhotos.js).
import {photo} from './env.js';
import {content} from './live.js';
import {t,escape} from './i18n.js';
// The picture a guest sees first on each page.
const first='.coverImages .chosen,.deskPhoto .chosen,.miniBanner .chosen,.galleryOpening .chosen,.rgScenePhoto.lit img,.rgListHero .chosen';
// Pictures stacked behind the one on show. They wait until the page is up.
const behind='.coverImages img:not(.chosen),.deskPhoto>img:not(.chosen),.rgScenePhoto:not(.lit) img,.rgShot:not(.now) img,.viewRoom img:not(.show),.localArt img:not(.show),.rgDoor img';
// How wide the picture is drawn, by where it stands.
const widths=[
 ['.coverTicks','90px'],
 ['.coverImages,.rgScenePhoto,.rgView,.galleryOpening,.nextStop,.rgListHero','100vw'],
 ['.rgStrand','(max-width: 760px) 32vw, 25vw'],
 ['.rgVines','(max-width: 760px) 57vw, 29vw'],
 ['.rgDoor','(max-width: 900px) 1px, 42vw'],
 ['.deskPhoto','(max-width: 940px) 100vw, 50vw'],
 ['.rgShot,.rgAtlas,.rgCellarFrame,.rgOffers,.suiteImage,.portraitArt,.still,.localArt','(max-width: 840px) 92vw, 50vw'],
 ['.gallery','100vw'],
 ['','(max-width: 670px) 92vw, (max-width: 940px) 70vw, 35vw']
];
const connection=navigator.connection;
export const saving=()=>!!connection&&(connection.saveData||/(^|-)2g|3g/.test(connection.effectiveType||''));
// The editor's server cuts its pictures to any width we ask for.
export const sized=(image,w)=>image.url+'?'+(image.rect?'rect='+image.rect+'&':'')+'w='+Math.min(w,image.w||w)+'&q=72&auto=format';
const cuts=(image,widths)=>widths.filter((w,i,all)=>!i||!image.w||image.w>all[i-1]).map(w=>[Math.min(w,image.w||w),sized(image,w)]);
/** A photograph from the editor, where the page has none of its own. */
export function sent(image,alt,sizes,opening=false){
 const set=cuts(image,[640,1100,1800]);
 return `<img draggable="false" src="${escape(sized(image,1100))}" srcset="${set.map(([w,url])=>escape(url)+' '+w+'w').join(', ')}" sizes="${sizes}" ${image.w&&image.h?`width="${image.w}" height="${image.h}"`:''} ${image.spot?`style="object-position:${image.spot[0]}% ${image.spot[1]}%"`:''} alt="${escape(t(alt))}" data-alt="${escape(alt)}" ${opening?'fetchpriority="high" class="chosen"':'loading="lazy"'} decoding="async">`
}
function give(img){
 const id=img.dataset.img,own=content.photos[id],set=own?cuts(own,[480,800,1200,1800,2400]):photo(id);
 if(!set){console.warn('Missing image '+id);return}
 if(own?.spot||img.style.objectPosition)img.style.objectPosition=own?.spot?own.spot.map(x=>x+'%').join(' '):'';
 // An empty description is meant to be empty: that picture is decoration.
 if(own?.alt&&img.dataset.alt){img.dataset.alt=own.alt;img.alt=t(own.alt)}
 img.srcset=set.map(([w,url])=>url+' '+w+'w').join(', ');
 // For browsers without srcset, and for copying the picture's address.
 img.src=set[Math.min(1,set.length-1)][1]
}
export function loadPhotos(root,opening=false){
 for(const img of root.querySelectorAll('img[data-img]')){
  img.sizes=(widths.find(([where])=>where&&img.closest(where))||widths.at(-1))[1];
  // Attributes, not properties: the saved page and the one drawn in the
  // browser are compared as text, and older browsers do not reflect these.
  img.setAttribute('decoding','async');
  if(opening){
   if(img.matches(first)){img.setAttribute('fetchpriority','high');img.setAttribute('loading','eager')}
   else if(img.matches(behind)){img.dataset.later='';continue}
   else img.setAttribute('loading','lazy')
  }
  give(img)
 }
}
function bring(img){if(img.dataset.later===undefined)return;delete img.dataset.later;give(img)}
/** Loads the stacked pictures one after another once the page has settled,
 *  or at once in the part of the page the guest touches. */
export function loadBehind(){
 const waiting=()=>document.querySelectorAll('img[data-later]');
 const at=e=>{const part=e.target.closest?.('.cover,.rgVenue,.rgDay,.desk,.suiteLayout,.localGuide,.wdStudio,#mast');part?.querySelectorAll('img[data-later]').forEach(bring)};
 for(const type of ['pointerdown','keydown','focusin'])document.addEventListener(type,at,{passive:true});
 const quiet=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:1500}):f=>setTimeout(f,120);
 const next=()=>{
  const img=waiting()[0];
  if(!img||saving())return;
  bring(img);
  const go=()=>quiet(next);
  img.decode?img.decode().then(go,go):go()
 };
 const start=()=>setTimeout(()=>quiet(next),600);
 document.readyState==='complete'?start():addEventListener('load',start,{once:true})
}
/** The team changed photographs: show theirs in what is already drawn. */
export const renewPhotos=()=>document.querySelectorAll('img[data-img]:not([data-later])').forEach(give);
/** Shows another photograph in an element that is already on the page. */
export function swapPhoto(img,id){img.dataset.img=id;delete img.dataset.later;give(img)}
