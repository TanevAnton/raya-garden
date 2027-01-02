// What is different these days, as the team set it in the content editor under
// "Ресторантът сега": the weekly menu, the garden, days off, dates already taken.
import {content} from './live.js';
import {site} from './config.js';
import {sofiaNow,addDays} from './dates.js';
import {dateText,each} from './i18n.js';
const within=(day,{from,to})=>day>=from&&day<=to;
const text=day=>dateText(day,{day:'numeric',month:'long'});
export const weekMenu=()=>{const w=content.now.week;return w&&within(sofiaNow().date,w)?w:null};
export const until=day=>each(x=>x('до|until|până pe')+' '+x(text(day)));
export const closedOn=day=>content.now.closed.some(p=>within(day,p));
export const busyOn=day=>content.now.busy.includes(day);
/** The garden on that day: open, closed, or (by the month alone) usually closed. What the team says about it holds for two weeks. */
export const gardenOn=day=>!day?'open':content.now.garden&&day<=addDays(sofiaNow().date,14)?content.now.garden:site.gardenMonths.includes(+day.slice(5,7))?'open':'usually closed';
/** The next days off within a month, as a sentence. */
export function daysOff(){
 const today=sofiaNow().date,next=content.now.closed.filter(p=>p.to>=today&&p.from<=addDays(today,30)).sort((a,b)=>a.from<b.from?-1:1)[0];
 if(!next)return '';
 const {from,to}=next;
 if(from===to)return each(x=>x('Ресторантът не работи на|The restaurant is closed on|Restaurantul este închis pe')+' '+x(text(from))+'.');
 const start=from.slice(0,7)===to.slice(0,7)?String(+from.slice(8)):text(from);
 return each((x,i)=>x('Ресторантът не работи от|The restaurant is closed from|Restaurantul este închis în perioada')+' '+x(start)+[' до ',' to ',start.includes('|')?' – ':'–'][i]+x(text(to))+'.')
}
export const taken='Тази дата вече е заета за друго събитие. Ако ви устройва и друг ден, изпратете запитването и ще ви предложим свободна дата.|This date is already taken for another event. If another day works for you, send the enquiry and we will suggest a free date.|Această dată este deja ocupată de un alt eveniment. Dacă vă convine și altă zi, trimiteți cererea și vă vom propune o dată liberă.';
