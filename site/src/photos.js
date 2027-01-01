// Photographs: the right size for the space, and only when they are needed.
import {photo} from './env.js';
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
function give(img){
 const set=photo(img.dataset.img);
 if(!set){console.warn('Missing image '+img.dataset.img);return}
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
/** Shows another photograph in an element that is already on the page. */
export function swapPhoto(img,id){img.dataset.img=id;delete img.dataset.later;give(img)}
