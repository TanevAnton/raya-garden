// Dates as the hotel sees them: always by Bulgarian time, wherever the guest is.
export function sofiaNow(now=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Sofia',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
 return {date:p.year+'-'+p.month+'-'+p.day,hour:p.hour+':'+p.minute}
}
// Date-only arithmetic in UTC, so a change of clocks cannot move a day.
export const addDays=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export const nightsBetween=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/86400000);
export const isDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!Number.isNaN(Date.parse(s));
