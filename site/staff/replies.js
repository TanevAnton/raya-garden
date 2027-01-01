// Ready answers to guests, in the language they read the site in. They are a
// start: the team reads them, changes what it needs to and sends them itself.
const locale={bg:'bg-BG',en:'en-GB',ro:'ro-RO'};
const call={bg:'0896 100 100',en:'+359 896 100 100',ro:'+359 896 100 100'};
/** „Мария Тестова“ → „Мария“, but „г-н Петров“ and „В. Петрова“ stay whole. */
export const firstName=name=>{const [a,...more]=name.trim().split(/\s+/);return more.length&&a.length>2&&!/[.\-]/.test(a)?a:name.trim()};
/** 0888 000 111 → +359888000111 */
export function international(phone){
 let d=phone.replace(/[^\d+]/g,'');
 if(d.startsWith('+'))return d;
 if(d.startsWith('00'))return '+'+d.slice(2);
 return d.startsWith('0')?'+359'+d.slice(1):d
}
const people={bg:n=>n===1?'1 гост':n+' гости',en:n=>n===1?'1 guest':n+' guests',ro:n=>n===1?'1 persoană':n<20?n+' persoane':n+' de persoane'};
export function replies(r){
 const lang=locale[r.lang]?r.lang:'bg',d=r.details||{},name=firstName(r.name);
 const day=(s,more={})=>new Date(s+'T12:00:00').toLocaleDateString(locale[lang],{weekday:'long',day:'numeric',month:'long',...more});
 const hello={bg:'Здравейте, '+name+'!',en:'Hello '+name+',',ro:'Bună ziua, '+name+'!'}[lang];
 const bye={bg:'RAYA Garden\n'+call.bg,en:'RAYA Garden\n'+call.en,ro:'RAYA Garden\n'+call.ro}[lang];
 // „9 август 2027 г.“ already ends in a full stop.
 const write=(label,text)=>[label,[hello,text[lang].replaceAll('г..','г.'),bye].join('\n\n')];
 if(r.type==='table'){
  const garden=d.place==='garden',at=day(d.day),n=people[lang](d.guests);
  return [
   write('Потвърждение',{
    bg:`Масата ви ${garden?'в градината':'в ресторанта'} е запазена: ${at}, ${d.hour} ч., ${n}. Ако нещо се промени, обадете ни се. Очакваме ви!`,
    en:`Your table ${garden?'in the garden':'in the restaurant'} is booked: ${at}, ${d.hour}, ${n}. If anything changes, please call us. See you soon!`,
    ro:`Masa dvs. ${garden?'în grădină':'în restaurant'} este rezervată: ${at}, ora ${d.hour}, ${n}. Dacă se schimbă ceva, sunați-ne. Vă așteptăm!`}),
   write('Няма място',{
    bg:`За съжаление нямаме свободна маса за ${at}, ${d.hour} ч. Удобен ли ви е друг ден или час?`,
    en:`Unfortunately we have no free table on ${at} at ${d.hour}. Would another day or time suit you?`,
    ro:`Din păcate nu avem o masă liberă ${at}, ora ${d.hour}. V-ar conveni altă zi sau altă oră?`})
  ]
 }
 if(r.type==='event'||r.type==='wedding'){
  const kind=r.type==='wedding'?'wedding':d.kind,date=d.day||d.date;
  const what={bg:{wedding:'сватбата ви',corporate:'фирменото ви събитие',birthday:'празника ви'},en:{wedding:'your wedding',corporate:'your company event',birthday:'your celebration'},ro:{wedding:'nunta dvs.',corporate:'evenimentul companiei dvs.',birthday:'petrecerea dvs.'}}[lang][kind];
  const on=date?{bg:' на ',en:' on ',ro:' din '}[lang]+new Date(date+'T12:00:00').toLocaleDateString(locale[lang],{day:'numeric',month:'long',year:'numeric'}):'';
  return [write('Първи отговор',{
   bg:`Получихме запитването за ${what}${on}. Кога е удобно да ви се обадим, за да уточним подробностите?`,
   en:`We have your enquiry about ${what}${on}. When would be a good time to call you about the details?`,
   ro:`Am primit cererea pentru ${what}${on}. Când vă putem suna pentru a stabili detaliile?`})]
 }
 if(r.type==='tasting'){
  const dinner=d.kind==='dinner',at=day(d.day),n=people[lang](d.guests);
  return [
   write('Потвърждение',{
    bg:`Можем да ви посрещнем във винарната в Ялово: ${at}, ${n}${dinner?', вечеря с вино':', дегустация'}. В колко часа ви е удобно?`,
    en:`We can welcome you at the winery in Yalovo: ${at}, ${n}${dinner?', dinner with wine':', wine tasting'}. What time suits you?`,
    ro:`Vă putem primi la crama din Yalovo: ${at}, ${n}${dinner?', cină cu vin':', degustare'}. La ce oră v-ar conveni?`}),
   write('Денят е зает',{
    bg:`За съжаление не можем да ви посрещнем във винарната на този ден (${at}). Удобен ли ви е друг?`,
    en:`Unfortunately we cannot welcome you at the winery on that day (${at}). Would another day suit you?`,
    ro:`Din păcate nu vă putem primi la cramă în acea zi (${at}). V-ar conveni o altă zi?`})
  ]
 }
 if(r.type==='stay'){
  const n=people[lang]((d.adults||0)+(d.children||0)),from=day(d.from,{year:'numeric'}),to=day(d.to,{year:'numeric'});
  return [
   write('Оферта',{
    bg:`Имаме свободни стаи за ${n}. Настаняване: ${from}. Напускане: ${to}. Цената за целия престой е ___ €. Да ги запазим ли?`,
    en:`We have rooms for ${n}. Check-in: ${from}. Check-out: ${to}. The price for the whole stay is €___. Shall we book them for you?`,
    ro:`Avem camere pentru ${n}. Sosire: ${from}. Plecare: ${to}. Prețul pentru întregul sejur este ___ €. Le rezervăm pentru dvs.?`}),
   write('Няма място',{
    bg:`За съжаление нямаме достатъчно свободни стаи за ${n} в тези дни. Удобни ли са ви други дати?`,
    en:`Unfortunately we do not have enough rooms for ${n} on those dates. Would other dates suit you?`,
    ro:`Din păcate nu avem destule camere pentru ${n} în acele zile. V-ar conveni alte date?`})
  ]
 }
 if(r.type==='contact')return [write('Отговор',{bg:'Благодарим ви, че ни писахте. ',en:'Thank you for writing to us. ',ro:'Vă mulțumim pentru mesaj. '})];
 return []
}
