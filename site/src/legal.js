// The privacy and cookie policy pages.
import {updated,privacy,cookies} from './policies.js';
import {href,titleOf} from './routes.js';
import {each} from './i18n.js';
const names={privacy:'Политика за поверителност|Privacy policy|Politica de confidențialitate',cookies:'Политика за бисквитки|Cookie policy|Politica privind cookie-urile'};
export function legalPage(key,{L},kicker){
 // "# " marks a small heading and "- " a list item, in all three languages.
 const plain=s=>s.split('|').map(x=>x.slice(2)).join('|');
 const lines=list=>{
  let html='',open=false;
  for(const s of list){
   const item=s.startsWith('- ');
   if(item!==open){html+=item?'<ul>':'</ul>';open=item}
   html+=item?`<li>${L(plain(s))}</li>`:s.startsWith('# ')?`<h3>${L(plain(s))}</h3>`:`<p>${L(s)}</p>`
  }
  return html+(open?'</ul>':'')
 };
 const other=key==='privacy'?'cookies':'privacy';
 return `<section class="folio articlePage policies">${kicker(each((x,i)=>'rayagarden.bg · '+updated.split('|')[i]))}
  <h1>${L(names[key])}</h1>
  ${{privacy,cookies}[key].map(([title,...rest])=>`<article>${title?`<h2>${L(title)}</h2>`:''}${lines(rest)}</article>`).join('')}
  <p class="otherPolicy"><a class="fineLink" href="${href(other)}">${L(names[other])}</a></p></section>`
}
