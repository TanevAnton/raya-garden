// Conference room, team dinner and terms, from the corporate offer.
import company from './corporate.json';
import {ico as I} from './icons.js';
import {escape} from './i18n.js';
import {href} from './routes.js';
export function business(L,fold,open=false){
 const grams=n=>n+' '+L('г|g|g');
 const menus=company.menus.map(o=>{
  const name=o.main.split('|').map((m,i)=>m+' + '+o.starter.split('|')[i]).join('|');
  return `<div class="rgTeamMenu"><h3>${L(o.main)} · ${grams(o.mainG)}</h3><p>${L(o.starter)} · ${grams(o.starterG)}</p><p>${L(o.detail)}</p>
   <button type="button" class="textLink" data-inquire="1" data-menu="${escape(name)}">${L('Запитване с това меню|Ask with this menu|Cere ofertă cu acest meniu')}</button></div>`
 }).join('');
 return fold('Конферентна зала|Conference room|Sală de conferințe',`<p>${L('До 80 места с проектор, Smart TV, Wi-Fi и техническа поддръжка.|Up to 80 seats with projector, smart TV, Wi-Fi and technical support.|Până la 80 de locuri cu proiector, Smart TV, Wi-Fi și asistență tehnică.')}</p>
   <dl>${[['Един час|One hour|O oră',45],['Половин ден|Half day|Jumătate de zi',109],['Цял ден|Full day|O zi',159]].map(([k,p])=>`<div><dt>${L(k)}</dt><dd>${p} €</dd></div>`).join('')}</dl>
   <p>${L('Кафе, вода и чай за 4 € на човек или кафе, вода, сладки и соленки за 6 € на човек.|Coffee, water and tea for €4 per guest or coffee, water, biscuits and savoury snacks for €6 per guest.|Cafea, apă și ceai la 4 € de persoană sau cafea, apă, biscuiți și gustări sărate la 6 € de persoană.')}</p>`,L,'meeting')+
 fold('Фирмена вечеря|Team dinner|Cină de firmă',`<strong>${L('55 € на гост|€55 per person|55 € de persoană')}</strong>${menus}<p>${company.included.map(L).join(' · ')}</p><p>${L(company.lunch)}</p>${open?'':`<a class="textLink" href="${href('corporate')}">${I('fork',17)}${L('Страница за фирмената вечеря|The team dinner page|Pagina cinei de firmă')}</a>`}`,L,'dinner',open)+
 fold('Услуги и условия|Extras & terms|Servicii și condiții',`<dl>${company.extras.map(e=>`<div><dt>${L(e.name)}</dt><dd>${L(e.price)}</dd></div>`).join('')}</dl>${company.conditions.map(s=>`<p>${L(s)}</p>`).join('')}`,L)
}
