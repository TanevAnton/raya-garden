// The language of the page. Every text is written once, as "bg|en|ro", and
// stays on its element, so a guest can switch in the middle of a form without
// losing what they typed. The team may have written a text anew in the content
// editor (studio/schemas/siteTexts.js): then theirs is shown, and the one in
// the code stays on the element as its name.
import {DEMO,PRERENDER} from './env.js';
import {content} from './live.js';
import {textId} from './text-id.js';
export const langs=['bg','en','ro'];
const locales=['bg-BG','en-GB','ro-RO'];
const asked=new URLSearchParams(location.search).get('lang');
let index=Math.max(0,langs.indexOf(langs.includes(asked)?asked:document.documentElement.lang));
export const language=()=>index;
export const setLanguage=n=>{index=n};
const written=(v,i)=>{const all=v.split('|');return all[i]||all[0]};
// How a text put together by each() is made, so it can be made again after the
// team changed one of its parts.
const recipes=new Map();
const say=(v,i)=>{
 const again=recipes.get(v);
 return again?again(part=>say(part,i),i):content.texts[textId(v)]?.[i]||written(v,i)
};
export const t=v=>say(v,index);
export const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const L=v=>`<span data-langtext="${escape(v)}">${escape(t(v))}</span>`;
export const label=v=>`data-label="${escape(v)}" title="${escape(t(v))}" aria-label="${escape(t(v))}"`;
// Joins texts that are each in three languages: join`До ${a} гости` is not
// possible, so each() builds every language on its own.
export const each=make=>{
 const parts=new Set(),all=langs.map((l,i)=>make(v=>{parts.add(v);return written(v,i)},i)).join('|');
 if(!parts.has(all)){
  recipes.set(all,make);
  // For the list of texts the editor shows (prerender.mjs).
  if(PRERENDER)(window.__RAYA_PARTS__??={})[all]=[...parts]
 }
 return all
};
export const localDate=(s,options={day:'numeric',month:'short',year:'numeric'})=>new Date(s+'T12:00:00').toLocaleDateString(locales[index],options);
/** The same date written out in all three languages at once. */
export const dateText=(s,options={day:'numeric',month:'long',year:'numeric'})=>locales.map(l=>new Date(s+'T12:00:00').toLocaleDateString(l,options)).join('|');
// An address inside the site, in the language the guest reads.
export function inLanguage(address){
 const lang=langs[index];
 if(DEMO)return address.replace(/^([\w-]+)(?:\.(?:en|ro))?\.html/,(m,page)=>page+(index?'.'+lang:'')+'.html');
 const u=new URL(address,location.origin);
 if(index)u.searchParams.set('lang',lang);else u.searchParams.delete('lang');
 return u.pathname+u.search+u.hash
}
export const isInside=address=>DEMO?/^[\w-]+(\.(en|ro))?\.html/.test(address):/^\/(?!\/|api\/|media\/|menu$|admin)/.test(address);
