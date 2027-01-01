// /requests: what guests sent from the site, for the hotel's team, and next to
// it how many people came and from where (visits.js).
// Everything a guest typed is put on the page as text, never as HTML.
import {replies,international} from './replies.js';
import {visitsView} from './visits.js';
const api='/api/requests.php',main=document.querySelector('#main'),leave=document.querySelector('#leave'),views=document.querySelector('#views'),title=document.querySelector('h1');
const statuses={new:'Нова',contacted:'Свързахме се',confirmed:'Потвърдена',declined:'Отказана',spam:'Съмнителна'};
const tabs=[['new','Нови'],['all','Всички'],['spam','Съмнителни']];
const empty={new:'Няма нови заявки.',all:'Още няма заявки.',spam:'Няма съмнителни заявки.'};
const trouble={
 offline:'Няма връзка със сървъра. Опитайте пак.',
 'wrong-password':'Паролата не е вярна.',
 'rate-limited':'Твърде много грешни опити. Опитайте пак след 15 минути.',
 'no-password':'Паролата още не е зададена на сървъра.',
 'no-storage':'Списъкът не може да се отвори на този сървър.'
};
let show='new',search='',data=null,seen='',timer=0;

/** el('p',{class:'x',onclick:f},'text',child) */
function el(tag,props={},...children){
 const e=document.createElement(tag);
 for(const [k,v] of Object.entries(props)){
  if(v==null||v===false)continue;
  if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
  else if(k in e&&typeof v!=='string')e[k]=v;
  else e.setAttribute(k,v===true?'':v)
 }
 return fill(e,children)
}
function fill(e,children){e.append(...children.flat(Infinity).filter(c=>c!=null&&c!==false&&c!==''));return e}
async function ask(body,query='?show='+(search?'every':show)){
 try{
  const r=await fetch(body?api:api+query,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',
   headers:body?{'Content-Type':'application/json','X-Raya-Staff':'1'}:{},body:body&&JSON.stringify(body)});
  const answer=await r.json().catch(()=>null);
  return answer||{ok:false,error:'offline'}
 }catch{return {ok:false,error:'offline'}}
}

// ── signing in ──
function signIn(message=''){
 clearInterval(timer);data=null;seen='';leave.hidden=views.hidden=true;title.className='';document.title='Заявки | RAYA Garden';
 const error=el('p',{class:'error',role:'alert'},message),password=el('input',{type:'password',name:'password',autocomplete:'current-password',required:true});
 const button=el('button',{type:'submit',class:'main'},'Влез');
 main.replaceChildren(el('form',{class:'door',onsubmit:async e=>{
  e.preventDefault();button.disabled=true;
  const r=await ask({action:'login',password:password.value});
  button.disabled=false;
  if(r.ok){await load();return}
  error.textContent=trouble[r.error]||trouble.offline;password.select()
 }},el('label',{},'Парола',password),el('p',{class:'hint'},'Същата като за поръчките по масите.'),error,button));
 password.focus()
}
leave.onclick=async()=>{await ask({action:'logout'});signIn()};

// ── one request ──
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Sofia'});
const zone={timeZone:'Europe/Sofia'};
function when(seconds){
 const at=new Date(seconds*1000),day=at.toLocaleDateString('sv-SE',zone),hour=at.toLocaleTimeString('bg-BG',{...zone,hour:'2-digit',minute:'2-digit'}).replace(/\s?ч\.?$/,'');
 const before=new Date(Date.parse(today())-864e5).toISOString().slice(0,10);
 return (day===today()?'днес':day===before?'вчера':at.toLocaleDateString('bg-BG',{...zone,day:'numeric',month:'long'}))+', '+hour
}
const languages={bg:'български',en:'английски',ro:'румънски'};
function card(r){
 const phone=r.phone&&international(r.phone),box=el('article',{class:'request '+r.status,'data-id':String(r.id)});
 const save=async change=>{
  const a=await ask({action:'update',id:r.id,...change});
  if(a.error==='sign-in'){signIn();return false}
  note.textContent=a.ok?'':'Не се записа. Опитайте пак.';
  if(a.ok)Object.assign(r,change);
  return a.ok
 };
 const note=el('p',{class:'error',role:'alert'});
 const status=el('select',{'aria-label':'Статус',onchange:async()=>{
  const before=r.status;
  if(await save({status:status.value})){box.className='request '+r.status;count(before,-1);count(r.status,1);head()}
  else status.value=before
 }},Object.entries(statuses).map(([k,v])=>el('option',{value:k,selected:k===r.status},v)));
 // Saved a moment after the last letter, so there is no button to forget.
 let wait=0;const saved=el('span',{class:'hint',role:'status'});
 const keep=async()=>{clearTimeout(wait);const value=text.value.trim();if(value!==r.note&&await save({note:value}))saved.textContent='Бележката е записана.'};
 const text=el('textarea',{rows:'2',maxlength:'1000',placeholder:'Бележка за екипа',onchange:keep,oninput:()=>{saved.textContent='';clearTimeout(wait);wait=setTimeout(keep,900)}});text.value=r.note;
 // A ready answer in the guest's language: read it, change it, copy it.
 const answers=replies(r),reply=el('div',{class:'reply',hidden:true});
 if(answers.length){
  const area=el('textarea',{rows:'6','aria-label':'Отговор до госта',lang:r.lang}),copied=el('span',{class:'hint',role:'status'});
  const use=i=>{area.value=answers[i][1];[...choose.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));links()};
  const choose=el('div',{class:'choose'},answers.map(([name],i)=>el('button',{type:'button',onclick:()=>use(i)},name)));
  const sms=phone&&el('a',{class:'small'},'SMS'),mail=r.email&&el('a',{class:'small'},'Имейл');
  function links(){
   if(sms)sms.href='sms:'+phone+'?body='+encodeURIComponent(area.value);
   if(mail)mail.href='mailto:'+encodeURIComponent(r.email)+'?subject='+encodeURIComponent('RAYA Garden, '+r.reference)+'&body='+encodeURIComponent(area.value)
  }
  area.addEventListener('input',links);
  fill(reply,[answers.length>1&&choose,area,el('div',{class:'row'},el('button',{type:'button',class:'small main',onclick:async()=>{
   try{await navigator.clipboard.writeText(area.value);copied.textContent='Копирано'}catch{area.select();copied.textContent='Текстът е маркиран, копирайте го.'}
  }},'Копирай'),sms,mail,copied)]);
  use(0)
 }
 const sure=el('span',{class:'sure',hidden:true},'Да изтрием ли заявката завинаги? ',
  el('button',{type:'button',class:'small danger',onclick:async()=>{const a=await ask({action:'delete',id:r.id});if(a.ok){count(r.status,-1);data.requests=data.requests.filter(x=>x!==r);head();draw()}else note.textContent='Не се изтри. Опитайте пак.'}},'Да, изтрий'),
  el('button',{type:'button',class:'small',onclick:()=>{sure.hidden=true;erase.hidden=false}},'Не'));
 const erase=el('button',{type:'button',class:'quiet',onclick:()=>{sure.hidden=false;erase.hidden=true}},'Изтрий');
 return fill(box,[
  el('div',{class:'top'},el('h2',{},r.title),status),
  el('p',{class:'who'},el('b',{},r.name),' · ',when(r.created_at),' · ',el('span',{},r.reference),r.lang!=='bg'&&' · '+languages[r.lang]),
  el('div',{class:'row'},
   phone&&el('a',{class:'small main',href:'tel:'+phone},r.phone),
   phone&&el('a',{class:'small',href:'viber://chat?number='+encodeURIComponent(phone)},'Viber'),
   r.email&&el('a',{class:'small',href:'mailto:'+encodeURIComponent(r.email)},r.email),
   answers.length>0&&el('button',{type:'button',class:'small','aria-expanded':'false',onclick:e=>{reply.hidden=!reply.hidden;e.target.setAttribute('aria-expanded',String(!reply.hidden))}},'Готов отговор')),
  reply,
  el('details',{open:show!=='all'&&!search},el('summary',{},'Подробности'),el('dl',{},r.summary.map(([k,v])=>[el('dt',{},k),el('dd',{},v)]))),
  text,saved,
  !r.notified&&r.status!=='spam'&&el('p',{class:'hint warn'},'Имейлът за тази заявка още не е тръгнал към пощата на хотела.'),
  note,el('p',{class:'foot'},erase,sure)])
}
const count=(status,n)=>{data.counts[status]=Math.max(0,(data.counts[status]||0)+n)};

// ── the list ──
const list=el('div',{class:'list'}),news=el('button',{type:'button',class:'news',hidden:true,onclick:()=>{news.hidden=true;draw()}},'Има нови заявки. Покажи ги');
const find=el('input',{type:'search',placeholder:'Име, телефон или номер','aria-label':'Търсене',oninput:()=>{
 const before=!search,now=find.value.trim();search=now;
 // A guest who calls with a number may be in any tab.
 if(before!==!now)load();else draw()
}});
const choices=tabs.map(([k,v])=>[k,v,el('button',{type:'button',onclick:()=>{show=k;search=find.value='';load()}})]);
const bar=el('div',{class:'bar'},el('nav',{},choices.map(c=>c[2])),find);
// ── the two screens: #visits is the address of the second ──
const stats=visitsView({el,ask:query=>ask(null,query),leave:()=>signIn(),trouble});
const elsewhere=el('p',{class:'hint end'},el('a',{href:'/admin/'},'Поръчки по масите'),' · ',el('a',{href:'https://raya-garden.sanity.studio',target:'_blank',rel:'noopener'},'Редактор на сайта'));
let parts=[];const counting=()=>location.hash==='#visits';
function open(){
 if(!data)return;
 leave.hidden=views.hidden=false;title.className='spoken';title.textContent=counting()?'Посещения на сайта':'Заявки от сайта';
 [...views.children].forEach((a,i)=>i===Number(counting())?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 main.replaceChildren(...counting()?[stats.view,elsewhere]:parts);head();
 if(counting())stats.load()
}
addEventListener('hashchange',open);

// The tabs and the search field stay where they are and only change their words:
// a field that is put on the page again loses the cursor, and a phone its keyboard.
function head(){
 const n=data.counts.new||0;
 document.title=(n?'('+n+') ':'')+(counting()?'Посещения':'Заявки')+' | RAYA Garden';
 views.firstElementChild.textContent='Заявки'+(n?' '+n:'');
 for(const [k,v,button] of choices){button.textContent=v+(k!=='all'&&data.counts[k]?' '+data.counts[k]:'');button.setAttribute('aria-pressed',String(!search&&k===show))}
}
function draw(){
 const digits=s=>s.replace(/\D/g,''),s=search.toLowerCase(),d=digits(search);
 const rows=data.requests.filter(r=>!s||[r.name,r.reference,r.email,r.title].some(x=>x.toLowerCase().includes(s))||(d.length>3&&digits(international(r.phone)).includes(d.replace(/^0/,''))));
 list.replaceChildren(...(rows.length?rows.map(card):[el('p',{class:'empty'},s?'Няма такава заявка.':empty[show])]))
}
const busy=()=>list.contains(document.activeElement)&&/^(TEXTAREA|SELECT)$/.test(document.activeElement.tagName)||!!list.querySelector('.reply:not([hidden]),.sure:not([hidden])');
async function load(quiet=false){
 // Another tab was opened meanwhile: this answer is not for it. More letters in
 // the search are fine, the answer holds every request.
 const asked=show+!search,answer=await ask();
 if(asked!==show+!search)return;
 if(!answer.ok){
  if(answer.error==='sign-in'){signIn();return}
  if(data){warn.textContent=trouble[answer.error]||trouble.offline;return}
  signIn(trouble[answer.error]||trouble.offline);return
 }
 const now=JSON.stringify(answer.requests.map(r=>[r.id,r.status,r.note,r.notified])),first=!data;
 const changed=now!==seen;
 data=answer;seen=now;warn.textContent='';post.textContent=posting(answer.mail);post.classList.toggle('warn',!!answer.mail&&!answer.mail.works);
 if(first){
  parts=[answer.sandbox&&el('p',{class:'copy'},'Това е пробно копие. Оттук нищо не стига до хотела.'),bar,warn,news,list,
   el('p',{class:'hint end'},'Заявките се изтриват сами след '+Math.round(answer.keepDays/30.4)+' месеца.'),post,elsewhere].filter(Boolean);
  open();
  clearInterval(timer);timer=setInterval(()=>load(true),60000)
 }
 head();
 if(!quiet||first)draw();
 // Nobody loses a half-written note to a refresh.
 else if(changed){if(busy())news.hidden=false;else draw()}
}
const warn=el('p',{class:'error',role:'alert'}),post=el('p',{class:'hint end'});
// Only once the site has a mailbox of its own: from where the mail leaves.
const posting=m=>!m?'':m.works?'Имейлите към хотела тръгват от '+m.from+'.':
 'Пощата '+m.from+' не приема заявките: '+(/ auth\b/.test(m.why)?'адресът или паролата не са верни':'няма връзка с нея')+'. Засега имейлите тръгват по стария начин.';
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data)load(true)});
const first=await ask();
if(first.ok)await load();else signIn(first.error==='sign-in'?'':trouble[first.error]||trouble.offline);
