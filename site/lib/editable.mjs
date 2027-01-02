// The list of texts and photographs the team can change in the content editor,
// page by page, in the order they stand on the page. Made from the finished
// pages (prerender.mjs) and put on the website as /editable.json, where the
// editor reads it (studio/components/): so it always shows what the site shows,
// also after a release, and nothing has to be entered there first.
//
// Not in the list: forms and their messages, the buttons of the 3D tour, the
// menus (they have a place of their own, "Ресторантът сега"), the offers and
// event pages (written in the editor anyway), and names that are the same in
// every language.
import {textId} from '../src/text-id.js';
import {routes,titleOf} from '../src/routes.js';

// The order in the editor. What stands on every page comes last.
const order=['home','hotel','standard','balcony','suite','restaurant','menu','events','corporate','wedding','winery','park','explore','visit','contact','gallery','offers','privacy','cookies'];
const everywhere='frame';
// Three lists of one and the same page, as the guest sees it.
const partOf={drinks:'menu',wines:'menu'};
const names={home:'Начало',corporate:'Фирмена вечеря',menu:'Меню, напитки, вина',[everywhere]:'На всяка страница: меню и край'};

/** Runs inside a saved page: what is written on it and which photographs it has. */
export function readPage(){
 const skip='form,select,option,dialog,.rgCourse,.rgAtTable,[data-offers],.languages,.accessSkip,.screenBar,.filmBar,.bareNav,.compare,.retry,.loadCaption,.pin,.vantage,.optics,.rgResultCount,#wedStudioForm,[data-wed-review]';
 const heading=e=>e?.querySelector('h1,h2,h3')?.textContent.replace(/\s+/g,' ').trim()||'';
 // The heading above it: of the small part it stands in, or the next larger one.
 const under=e=>{for(let at=e.closest('section,article,footer,header,#drawer');at;at=at.parentElement?.closest('section,article,footer,header'))if(heading(at))return heading(at);return ''};
 const kind=e=>{
  const h=e.closest('h1,h2,h3,h4');if(h)return h.tagName==='H1'?'Голямо заглавие':h.tagName==='H2'?'Заглавие':'Подзаглавие';
  if(e.closest('button,a,summary'))return 'Бутон или връзка';
  return e.closest('.kicker,.eyebrow,.rgWhere,.rgMoment,small')?'Малък надпис':'Текст'
 };
 const place=e=>e.closest('#mast,footer')?'frame':'page';
 const parts=window.__RAYA_PARTS__||{},open=v=>parts[v]?parts[v].flatMap(open):[v];
 const texts=[...document.querySelectorAll('#app [data-langtext]')].filter(e=>!e.closest(skip)).flatMap(e=>{
  const raw=e.dataset.langtext,own=open(raw),whole=own.length>1||own[0]!==raw;
  return own.map(v=>({v,place:place(e),kind:kind(e),under:under(e),...(whole?{inside:e.textContent}:{})}))
 });
 const photos=[...document.querySelectorAll('#app img[data-img]')].map(e=>({id:e.dataset.img,alt:e.dataset.alt||'',place:place(e),under:under(e)}));
 return {texts,photos}
}

/** pages: {key: what readPage found}; photos: {id: [[width, address], …]}; origin: where the site is. */
export function editable(pages,photos,version){
 const list=[...order,everywhere].map(key=>({key,name:names[key]||titleOf(key).split('|')[0],path:key===everywhere?'/':'/'+routes[key][0],texts:[],photos:[]})),by=Object.fromEntries(list.map(p=>[p.key,p]));
 for(const [part,page] of Object.entries(partOf))by[part]=by[page];
 const text={},where={},seen={};
 const note=(bucket,id,key)=>{const all=bucket[id]??=[];if(!all.includes(key))all.push(key)};
 for(const key of Object.keys(pages))for(const x of pages[key].texts){
  const words=x.v.split('|');
  // Names, numbers and signs are the same everywhere: nothing to translate, nothing to change.
  if(words.length!==3||!/\p{L}{2}/u.test(words[0]))continue;
  const id=textId(x.v),to=by[x.place==='frame'?everywhere:key];if(!to)continue;
  if(text[id]&&text[id]!==x.v)throw Error('Two texts have the same name for the editor: '+x.v+' and '+text[id]);
  text[id]=x.v;
  if(to.texts.some(y=>y.id===id))continue;
  note(where,id,to.key);to.texts.push({id,bg:words[0],en:words[1],ro:words[2],kind:x.kind,...(x.under?{under:x.under}:{}),...(x.inside?{inside:x.inside}:{})})
 }
 for(const key of Object.keys(pages))for(const x of pages[key].photos){
  const to=by[x.place==='frame'?everywhere:key];if(!to||to.photos.some(y=>y.id===x.id)||!photos[x.id])continue;
  note(seen,x.id,to.key);to.photos.push({id:x.id,alt:x.alt.split('|')[0],...(x.under?{under:x.under}:{})})
 }
 // Photographs that show only after a press on "see the photos".
 const rest=Object.keys(photos).filter(id=>!seen[id]&&/^[A-Z]\d+$/.test(id));
 by.gallery.photos.push(...rest.map(id=>({id,alt:'',under:'Показва се при „Разгледай снимките“'})));
 for(const page of list){
  page.texts.forEach(x=>{const also=where[x.id].filter(k=>k!==page.key);if(also.length)x.also=also.map(k=>by[k].name)});
  page.photos.forEach(x=>{const also=(seen[x.id]||[]).filter(k=>k!==page.key);if(also.length)x.also=also.map(k=>by[k].name);const all=photos[x.id];x.small=(all.find(([w])=>w>=400)||all.at(-1))[1];x.large=all.at(-1)[1]})
 }
 return {version,pages:list.filter(p=>p.texts.length||p.photos.length)}
}
