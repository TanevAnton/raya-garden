// How many people come to the site, what brings them and what they do next.
// The numbers are our own count (public/api/_lib/visits.php): every guest is in
// it, also those who refuse cookies and whom Google and Meta never see.
import {keyFor,titleOf,eventSlug} from '../src/routes.js';
const periods=[[7,'7 дни'],[30,'30 дни'],[90,'3 месеца'],[365,'12 месеца']];
const before={7:'предишните 7 дни',30:'предишните 30 дни',90:'предишните 3 месеца',365:'предишните 12 месеца'};
const names={direct:'Директно или неизвестно',google:'Търсене в Google','google-ads':'Реклама в Google',maps:'Профилът в Google Maps','meta-ads':'Реклама във Facebook и Instagram',
 facebook:'Facebook',instagram:'Instagram',chatgpt:'ChatGPT','chatgpt-ads':'Реклама в ChatGPT',search:'Други търсачки',clock:'Писмото за резервацията от Clock'};
const requests={table:'маса',event:'събитие',wedding:'сватба',callback:'обратно обаждане',tasting:'дегустация',stay:'стаи за група',contact:'съобщение'};
const months=['ян','фев','март','апр','май','юни','юли','авг','септ','окт','ноем','дек'];
const languages={bg:'Български',en:'Английски',ro:'Румънски'},devices={phone:'Телефон',computer:'Компютър',tablet:'Таблет'};
/** 1 заявка, 2 заявки; 1 284 посещения */
const say=(n,one,many)=>n.toLocaleString('bg-BG')+'\u00a0'+(n===1?one:many),euro=n=>'за\u00a0'+n.toLocaleString('bg-BG')+'\u00a0€';
const part=(n,all)=>all?Math.round(n/all*100):0;
const date=(day,how)=>new Date(day+'T12:00:00Z').toLocaleDateString('bg-BG',{timeZone:'UTC',...how});
function pageName(path){
 const key=path==='/404'?'missing':keyFor(path);
 if(key==='home')return 'Начална страница';
 if(key==='missing')return 'Грешен адрес (няма такава страница)';
 return key==='event'?'Събитие: '+eventSlug(path):titleOf(key).split('|')[0]
}
/** Days, weeks or months, so that there are never more columns than fit. */
function columns(line,days){
 if(days<=30)return line.map(([day,n])=>({n,name:date(day,{weekday:'long',day:'numeric',month:'long'}),tick:date(day,{day:'numeric',month:'numeric'})}));
 const groups=new Map();
 line.forEach(([day,n],i)=>{
  const key=days===90?'w'+Math.floor((line.length-1-i)/7):day.slice(0,7),g=groups.get(key)||{n:0,from:day};
  g.n+=n;g.to=day;groups.set(key,g)
 });
 return [...groups.values()].map(g=>days===90
  ?{n:g.n,name:date(g.from,{day:'numeric',month:'long'})+' – '+date(g.to,{day:'numeric',month:'long'}),tick:date(g.from,{day:'numeric',month:'numeric'})}
  :{n:g.n,name:date(g.from,{month:'long',year:'numeric'}),tick:months[Number(g.from.slice(5,7))-1]})
}
/** 0, 50, 100: clean numbers a little above the highest column. */
function scale(most){
 const ten=10**Math.floor(Math.log10(Math.max(most,1)/2||1)),step=Math.max(1,[1,2,5,10].map(x=>x*ten).find(s=>s*3>=most)||ten*10);
 const top=Math.max(step,Math.ceil(most/step)*step);
 return {top,marks:Array.from({length:top/step+1},(_,i)=>i*step)}
}

export function visitsView({el,ask,leave,trouble}){
 let days=30,report=null;
 const box=el('div',{class:'visits'}),choose=periods.map(([n,label])=>[n,el('button',{type:'button',onclick:()=>{days=n;load()}},label)]);
 const view=el('div',{},el('div',{class:'bar'},el('nav',{'aria-label':'Период'},choose.map(c=>c[1]))),box);

 function chart(){
  const list=columns(report.line,days),{top,marks}=scale(Math.max(...list.map(c=>c.n)));
  const by=days<=30?'по дни':days===90?'по седмици':'по месеци';
  const tip=el('p',{class:'tip',hidden:true}),value=el('b'),label=el('span');tip.append(value,label);
  const bars=list.map(c=>{const bar=el('i');bar.style.height=c.n/top*100+'%';return el('div',{class:'col'},bar)});
  let on=-1;
  const point=i=>{
   bars[on]?.classList.remove('on');on=i;tip.hidden=i<0;
   if(i<0)return;
   bars[i].classList.add('on');value.textContent=say(list[i].n,'посещение','посещения');label.textContent=list[i].name;
   // Above its column, and never over the edge of the chart.
   const wide=plot.clientWidth,middle=bars[i].offsetLeft+bars[i].offsetWidth/2,half=tip.offsetWidth/2;
   tip.style.left=Math.min(Math.max(middle,half),wide-half)+'px'
  };
  const cols=el('div',{class:'cols'},bars),plot=el('div',{class:'plot',tabindex:'0',role:'img',
   'aria-label':`Посещения ${by}: общо ${say(report.now.visit,'посещение','посещения')}. Числата са в таблицата под графиката.`,
   onpointermove:e=>{const r=cols.getBoundingClientRect(),i=Math.floor((e.clientX-r.left)/r.width*list.length);point(i>=0&&i<list.length?i:-1)},
   onpointerleave:()=>point(-1),onblur:()=>point(-1),onfocus:()=>{if(on<0&&plot.matches(':focus-visible'))point(list.length-1)},
   onkeydown:e=>{const step={ArrowLeft:-1,ArrowRight:1}[e.key];if(step){e.preventDefault();point(Math.min(Math.max((on<0?list.length:on)+step,0),list.length-1))}}
  },marks.map(m=>{const line=el('span',{class:'mark'},m.toLocaleString('bg-BG'));line.style.bottom=m/top*100+'%';return line}),cols,tip);
  // As many dates under the columns as can be read on a phone.
  const every=Math.ceil(list.length/(days===365?6:5));
  const ticks=el('div',{class:'ticks','aria-hidden':'true'},list.map((c,i)=>el('span',{},(list.length-1-i)%every?'':c.tick)));
  const table=el('details',{},el('summary',{},'Числата '+by),el('table',{},el('thead',{},el('tr',{},el('th',{scope:'col'},days<=30?'Ден':days===90?'Седмица':'Месец'),el('th',{scope:'col'},'Посещения'))),
   el('tbody',{},[...list].reverse().map(c=>el('tr',{},el('td',{},c.name),el('td',{},c.n.toLocaleString('bg-BG')))))));
  return el('figure',{class:'panel'},el('figcaption',{},'Посещения '+by),plot,ticks,table)
 }

 const tile=(label,n,was,more)=>{
  // Only against a stretch that was counted from its first day to its last.
  const change=report.comparable&&was?Math.round((n-was)/was*100):null;
  return el('div',{class:'tile'},el('dt',{},label),el('dd',{},el('b',{},n.toLocaleString('bg-BG')),
   change!==null&&el('span',{},change===0?'колкото '+before[days]:`с ${Math.abs(change)}\u00a0% ${change>0?'повече':'по-малко'} от ${before[days]}`),more&&el('span',{},more)))
 };
 const contact=x=>x.call+x.viber+x.mail;
 const what=r=>[contact(r)&&say(contact(r),'се обади или писа','се обадиха или писаха'),r.request&&say(r.request,'заявка','заявки'),
  r.booking&&say(r.booking,'резервация','резервации')+(r.value?' '+euro(r.value):'')].filter(Boolean).join(', ');
 function row(name,n,most,more,small){
  const bar=el('i');bar.style.width=(most?n/most*100:0)+'%';
  return el('li',{},el('p',{},el('span',{class:'name'},name,small&&[' ',el('small',{},small)]),el('b',{},n.toLocaleString('bg-BG'))),el('div',{class:'meter','aria-hidden':'true'},bar),more&&el('p',{class:'hint'},more))
 }
 function foldable(rows,first){
  const more=rows.slice(first),button=more.length>1&&el('button',{type:'button',class:'quiet',onclick:()=>{list.append(...more);button.remove()}},`Покажи още ${more.length}`);
  const list=el('ul',{class:'rows'},more.length>1?rows.slice(0,first):rows);
  return [list,button]
 }
 function draw(){
  const {now,before:was,sources}=report;
  for(const [n,button] of choose)button.setAttribute('aria-pressed',String(n===days));
  if(!now.visit&&!now.request){box.replaceChildren(el('p',{class:'empty'},'Още няма посещения за този период.'));return}
  const split=(list,names)=>{const all=list.reduce((a,[,n])=>a+n,0);return list.map(([k,n])=>`${names[k]||k} ${part(n,all)} %`).join(', ')};
  const most=Math.max(...sources.map(s=>s.visit),1),pages=Math.max(...report.pages.map(p=>p[1]),1),calls=Object.fromEntries(report.calls);
  box.replaceChildren(
   el('dl',{class:'tiles'},tile('Посещения',now.visit,was.visit),tile('Обаждания и писма',contact(now),contact(was)),
    tile('Заявки от сайта',now.request,was.request),tile('Резервации на стаи',now.booking,was.booking,now.value?euro(now.value):now.search?'Търсили са стая: '+now.search.toLocaleString('bg-BG'):'')),
   chart(),
   el('section',{class:'panel'},el('h2',{},'Откъде идват'),foldable(sources.map(s=>row(names[s.source]||s.source,s.visit,most,what(s),s.campaign)),8)),
   el('section',{class:'panel'},el('h2',{},'Най-гледани страници'),foldable(report.pages.map(([path,n])=>row(pageName(path),n,pages,calls[path]&&say(calls[path],'се обади оттук','се обадиха оттук'))),8)),
   el('section',{class:'panel'},el('h2',{},'Още за гостите'),el('dl',{class:'pairs'},
    el('dt',{},'Устройство'),el('dd',{},split(report.devices,devices)),el('dt',{},'Език на сайта'),el('dd',{},split(report.languages,languages)),
    now.request>0&&[el('dt',{},'Заявки за'),el('dd',{},report.requests.map(([k,n])=>(requests[k]||k)+' '+n).join(', '))],
    el('dt',{},'Приели бисквитките'),el('dd',{},`${part(now.yes,now.visit)} % от посещенията. Само тях виждат Google и Meta, затова в техните отчети хората са по-малко.`))),
   el('p',{class:'hint end'},`Броим от ${date(report.since,{day:'numeric',month:'long',year:'numeric'})}, без бисквитки и без имена. Три натискания на телефона при едно посещение са едно обаждане. Менюто за поръчки от масата не влиза тук.`))
 }
 async function load(){
  for(const [n,button] of choose)button.setAttribute('aria-pressed',String(n===days));
  box.classList.add('waiting');
  const asked=days,answer=await ask('?visits='+asked);
  if(asked!==days)return;
  box.classList.remove('waiting');
  if(!answer.ok){
   if(answer.error==='sign-in'){leave();return}
   box.replaceChildren(el('p',{class:'error',role:'alert'},trouble[answer.error]||trouble.offline));return
  }
  report=answer.visits;draw()
 }
 return {view,load}
}
