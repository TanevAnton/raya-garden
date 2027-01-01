// The language of the page. Every text is written once, as "bg|en|ro", and
// stays on its element, so a guest can switch in the middle of a form without
// losing what they typed.
import {DEMO} from './env.js';
export const langs=['bg','en','ro'];
const locales=['bg-BG','en-GB','ro-RO'];
const asked=new URLSearchParams(location.search).get('lang');
let index=Math.max(0,langs.indexOf(langs.includes(asked)?asked:document.documentElement.lang));
export const language=()=>index;
export const setLanguage=n=>{index=n};
export const t=v=>{const all=v.split('|');return all[index]||all[0]};
export const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const L=v=>`<span data-langtext="${escape(v)}">${escape(t(v))}</span>`;
export const label=v=>`data-label="${escape(v)}" title="${escape(t(v))}" aria-label="${escape(t(v))}"`;
// Joins texts that are each in three languages: join`До ${a} гости` is not
// possible, so each() builds every language on its own.
export const each=make=>langs.map((l,i)=>make(v=>v.split('|')[i]||v.split('|')[0],i)).join('|');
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
