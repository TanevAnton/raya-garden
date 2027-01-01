// A short sum of everything a build takes from the content editor, and of what
// changes by itself with the date: an offer that starts or ends, the weekly
// menu, days off. Two builds with the same sum show the same thing.
import {createHash} from 'node:crypto';
import {running} from '../src/cms.js';
import {site} from '../src/config.js';
export function digest(content,today){
 const {week,closed}=content.now,soon=new Date(Date.parse(today)+30*864e5).toISOString().slice(0,10);
 const byDate={
  offers:content.offers.filter(o=>running(o,today)).map(o=>o.id),
  week:!!week&&today>=week.from&&today<=week.to,
  closed:closed.filter(p=>p.to>=today&&p.from<=soon),
  garden:site.gardenMonths.includes(+today.slice(5,7)),
  prepaid:today>=site.direct.prepaidFrom
 };
 return createHash('sha256').update(JSON.stringify([content,byDate])).digest('hex').slice(0,16)
}
