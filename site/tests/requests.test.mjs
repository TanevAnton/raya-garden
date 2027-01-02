// What the server does with every form: what it accepts, what it refuses,
// what it stores, whom it tells, and what the guest is told.
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {startPhp,mailStandIn,mailboxStandIn,closedDoor,noPhp,inDays,form,guest,hasPhone} from './php.mjs';
import {site} from '../src/config.js';
const skip=noPhp||false;let mail,php;
const api='/api/enquiry.php',send=(type,details,more)=>php.call(api,{body:form(type,details,more)});
const table={place:'restaurant',day:inDays(3),hour:'20:00',guests:4,wish:''};
before(async()=>{if(skip)return;mail=await mailStandIn();php=await startPhp({RAYA_MAIL:'live',RAYA_FORMSPREE_ENDPOINT:mail.url})});
after(async()=>{await php?.stop();await mail?.stop()});
beforeEach(()=>{if(skip)return;mail.taken.length=0;mail.state.mood='ok';if(fs.existsSync(php.data+'/requests/requests.sqlite'))php.rows('DELETE FROM hits')});

test('a table request is stored, sent to the hotel and answered with a number',{skip},async()=>{
 const r=await send('table',{...table,wish:'Маса до прозореца,\nмоля'});
 assert.equal(r.status,200,r.text);
 assert.match(r.json.reference,/^RG-\d{6}-[2-9A-HJKMNP-Z]{4}$/);
 assert.deepEqual([r.json.ok,r.json.stored,r.json.notified,r.json.sandbox],[true,true,true,undefined]);
 const [m]=mail.taken,[row]=php.rows('SELECT * FROM requests ORDER BY id DESC LIMIT 1');
 assert.equal(mail.taken.length,1);
 assert.match(m._subject,/^Маса за 4, (понеделник|вторник|сряда|четвъртък|петък|събота|неделя), \d+ \S+ \d{4} г\., 20:00 \| Мария Тестова \| RG-\d{6}-\w{4}$/);
 assert.ok(m._subject.endsWith(r.json.reference),'the number a guest names on the phone is in the subject');
 for(const part of [r.json.reference,'0888 000 111','Ресторант','20:00','Маса до прозореца','още не е потвърдена'])assert.ok(m.summary.includes(part),part);
 assert.ok(!('email' in m),'an empty address must not be sent: the mail service refuses it');
 assert.match(m.summary,/Имейл: не е оставен\. Обадете се на госта/,'nobody answers the mail service instead of the guest');
 assert.deepEqual([row.reference,row.type,row.status,row.day,row.notified,row.mail],[r.json.reference,'table','new',table.day,1,''])
});

test('every kind of request goes through',{skip},async()=>{
 const good=[
  ['table',{...table,place:'garden',guests:120}],
  ['event',{kind:'wedding',day:'',guests:null,place:'',extras:[],menu:'',wish:''}],
  ['event',{kind:'corporate',day:inDays(40),guests:80,place:'conference',extras:['stay','music'],menu:'Меню 3: Пилешки шишчета',wish:'Проектор'}],
  ['event',{kind:'birthday',day:inDays(1),guests:12,place:'garden',extras:['tasting'],menu:'',wish:''}],
  ['tasting',{kind:'tasting',day:inDays(5),guests:2,wish:''}],['tasting',{kind:'dinner',day:inDays(5),guests:10,wish:''}],
  ['callback',{when:'след 18 ч.',day:'',period:'юни 2027',guests:80}],['callback',{when:''}],
  ['stay',{from:inDays(10),to:inDays(12),adults:6,children:2,room:1,wish:''}]
 ];
 for(const [type,details] of good){const r=await send(type,details);assert.equal(r.status,200,type+' '+JSON.stringify(details)+' '+r.text)}
 php.rows('DELETE FROM hits');
 const byMail=await send('contact',{topic:'hotel',message:'Имате ли място за две коли?'},{contact:{name:'Ana Test',phone:'',email:'ana@example.com'},lang:'ro',page:'/contact'});
 assert.equal(byMail.status,200,byMail.text);
 assert.equal(mail.taken.at(-1).email,'ana@example.com');
 assert.match(mail.taken.at(-1).summary,/Имейл: ana@example\.com/);assert.doesNotMatch(mail.taken.at(-1).summary,/не е оставен/);
 assert.match(mail.taken.at(-1).summary,/Език на госта: румънски/);
 assert.equal(mail.taken.length,good.length+1)
});

test('what does not add up is refused, with the name of the field',{skip},async()=>{
 const bad=[
  ['table',{...table,day:inDays(-1)},'day'],['table',{...table,day:'2027-02-30'},'day'],['table',{...table,day:inDays(500)},'day'],
  ['table',{...table,hour:'03:00'},'hour'],['table',{...table,hour:'23:00'},'hour'],['table',{...table,hour:'25:00'},'hour'],
  ['table',{...table,guests:151},'guests'],['table',{...table,place:'garden',guests:121},'guests'],['table',{...table,guests:0},'guests'],['table',{...table,guests:2.5},'guests'],['table',{...table,place:'roof'},'place'],
  ['event',{kind:'corporate',day:'',guests:81,place:'conference'},'guests'],['event',{kind:'wedding',day:'',guests:20,place:'conference'},'room'],['event',{kind:'rave',day:''},'kind'],['event',{kind:'birthday',day:inDays(-3)},'day'],
  ['tasting',{kind:'dinner',day:inDays(5),guests:9},'guests'],['tasting',{kind:'dinner',day:inDays(5),guests:21},'guests'],['tasting',{kind:'tasting',day:'',guests:2},'day'],
  ['stay',{from:inDays(5),to:inDays(5),adults:6,children:0},'to'],['stay',{from:inDays(5),to:inDays(200),adults:6,children:0},'to'],['stay',{from:inDays(5),to:inDays(6),adults:0,children:0},'adults'],
  ['contact',{topic:'hotel',message:'   '},'body'],['contact',{topic:'hotel',message:'Здравейте'},'phone',{contact:{name:'Мария',phone:'',email:''}}],
  ['table',table,'phone',{contact:{...guest,phone:'обадете се'}}],['table',table,'phone',{contact:{...guest,phone:'12'}}],['table',table,'name',{contact:{...guest,name:' '}}],
  ['table',table,'email',{contact:{...guest,email:'не@'}}],['table',table,'consent',{consent:false}],['table',table,'consent',{consent:'yes'}]
 ];
 for(const [type,details,field,more] of bad){
  const r=await send(type,details,more),names=Object.keys(r.json?.fields||{}).map(k=>k.split('.').pop());
  assert.equal(r.status,422,type+' '+field+' '+r.text);assert.ok(names.includes(field),field+' expected, got '+names)
 }
 assert.equal(mail.taken.length,0)
});

test('the page and the server keep the same hours, and the garden the same number of guests',()=>{
 const php=fs.readFileSync(new URL('../../public/api/enquiry.php',import.meta.url),'utf8'),garden=fs.readFileSync(new URL('../src/venues.js',import.meta.url),'utf8');
 for(const [name,hour] of [['OPENS',site.restaurant.opens],['CLOSES',site.restaurant.closes]])assert.ok(php.includes(`const RAYA_${name} = '${hour}';`),name);
 const seats=/'garden' => (\d+)/.exec(php)[1];assert.ok(garden.includes(`До ${seats} гости през топлите месеци`))
});

test('an hour that has passed today is refused, by the clock in Bulgaria',{skip},async()=>{
 const hour=new Date().toLocaleTimeString('sv-SE',{timeZone:'Europe/Sofia',hour:'2-digit',minute:'2-digit'});
 if(hour<='07:01')return;
 const r=await send('table',{...table,day:inDays(0),hour:hour<'22:59'?hour:'22:59'});
 assert.equal(r.status,422);assert.equal(r.json.fields['details.hour'],'past')
});

test('sending twice is one request',{skip},async()=>{
 const body=form('table',table),both=await Promise.all([php.call(api,{body}),php.call(api,{body})]),again=await php.call(api,{body});
 assert.deepEqual([...both,again].map(r=>r.status),[200,200,200]);
 assert.equal(new Set([...both,again].map(r=>r.json.reference)).size,1);
 assert.equal(again.json.duplicate,true);assert.equal(mail.taken.length,1)
});

test('guests who send at the same moment are all in the list',{skip},async()=>{
 const numbers=new Set();
 for(let round=0;round<20;round++){
  const all=await Promise.all([...Array(8)].map(()=>send('table',table)));
  for(const r of all){assert.deepEqual([r.status,r.json?.stored],[200,true],r.text+php.log().slice(-400));numbers.add(r.json.reference)}
  php.rows('DELETE FROM hits')
 }
 const kept=new Set(php.rows('SELECT reference FROM requests').map(x=>x.reference));
 assert.equal(numbers.size,160);assert.deepEqual([...numbers].filter(n=>!kept.has(n)),[])
});

test('when the mail service fails the guest hears about it, and the message goes out later',{skip},async()=>{
 for(const mood of ['refuse','down']){
  mail.state.mood=mood;
  const r=await send('table',table);
  assert.equal(r.status,200);assert.deepEqual([r.json.stored,r.json.notified],[true,false],mood)
 }
 assert.ok(php.rows("SELECT mail FROM requests WHERE notified=0").every(x=>x.mail.length>10));
 // A minute later the next visit of the staff's list sends both.
 mail.state.mood='ok';php.rows('UPDATE requests SET created_at=created_at-120 WHERE notified=0');
 await signIn(php);
 assert.equal(mail.taken.length,2);assert.equal(php.rows('SELECT id FROM requests WHERE notified=0').length,0)
});

test('without a place to store, the message still reaches the hotel; without both, nobody says "sent"',{skip},async()=>{
 const other=await startPhp({RAYA_MAIL:'live',RAYA_FORMSPREE_ENDPOINT:mail.url,RAYA_ENQUIRY_DATA:'/proc/nowhere'});
 try{
  const r=await other.call(api,{body:form('table',table)});
  assert.equal(r.status,200,r.text);assert.deepEqual([r.json.stored,r.json.notified],[false,true]);
  mail.state.mood='down';
  const none=await other.call(api,{body:form('table',table)});
  assert.equal(none.status,502);assert.equal(none.json.ok,false)
 }finally{await other.stop()}
});

test('the host’s own mail carries the message when the service does not',{skip},async()=>{
 const box=fs.mkdtempSync('/tmp/raya-sendmail-');
 fs.writeFileSync(box+'/sendmail','#!/bin/sh\ncat > '+box+'/letter\n',{mode:0o755});
 fs.writeFileSync(box+'/php.ini',`sendmail_path=${box}/sendmail -t\n`);
 mail.state.mood='down';
 const other=await startPhp({RAYA_MAIL:'live',RAYA_FORMSPREE_ENDPOINT:mail.url,RAYA_PHP_MAIL:'',PHP_INI_SCAN_DIR:':'+box});
 try{
  const r=await other.call(api,{body:form('table',table,{contact:{...guest,name:'Мария\r\nBcc: someone@example.com',email:'maria@example.com'}})});
  assert.equal(r.json.notified,true,r.text);
  const letter=fs.readFileSync(box+'/letter','utf8'),head=letter.split(/\r?\n\r?\n/)[0];
  assert.match(head,/^To: hotel@svetagora\.bg$/m);assert.match(head,/^Reply-To: .*<maria@example\.com>$/m);assert.doesNotMatch(head,/^Bcc/mi);
  const text=Buffer.from(letter.split('Content-Transfer-Encoding: base64')[1].split('--')[0].replace(/\s/g,''),'base64').toString();
  assert.match(text,/Телефон: 0888 000 111/)
 }finally{await other.stop();fs.rmSync(box,{recursive:true})}
});

test('once the site has a mailbox of its own, the mail goes out from there and nobody else sees it',{skip},async()=>{
 const box=await mailboxStandIn('right password'),dir=fs.mkdtempSync('/tmp/raya-mailbox-'),settings=dir+'/raya-mailer-config.php';
 const write=secret=>fs.writeFileSync(settings,`<?php\nreturn ['username' => 'no-reply@rayagarden.bg', 'password' => '${secret}'];\n`);
 const hash=(await import('node:child_process')).spawnSync('php',['-r','echo password_hash($argv[1],PASSWORD_DEFAULT,["cost"=>4]);',password]).stdout.toString();
 fs.writeFileSync(dir+'/qr-config.php',`<?php return ['admin_password_hash'=>'${hash}'];`);write('right password');
 // The first door is shut, as some are at a host: the second one is found.
 const own=await startPhp({RAYA_MAIL:'live',RAYA_FORMSPREE_ENDPOINT:mail.url,RAYA_MAILER_CONFIG:settings,RAYA_QR_CONFIG:dir+'/qr-config.php',RAYA_MAIL_SERVERS:await closedDoor()+','+box.door});
 try{
  const signed=(await change(own,{action:'login',password})).headers.get('set-cookie').split(';')[0],list=async()=>(await own.call(staff,{method:'GET',headers:{Cookie:signed}})).json;
  assert.equal((await list()).mail,null,'nothing was sent yet');
  const r=await own.call(api,{body:form('table',table,{contact:{...guest,email:'maria@example.com'}})});
  assert.deepEqual([r.json.stored,r.json.notified],[true,true],r.text);
  assert.equal(mail.taken.length,0,'Formspree was not asked');
  const [letter]=box.letters,[head,...body]=letter.text.split('\r\n\r\n');
  assert.equal(letter.as,'no-reply@rayagarden.bg');assert.deepEqual(letter.envelope,['MAIL FROM:<no-reply@rayagarden.bg>','RCPT TO:<hotel@svetagora.bg>']);
  assert.match(head,/^From: "RAYA Garden" <no-reply@rayagarden\.bg>$/m);assert.match(head,/^To: hotel@svetagora\.bg$/m);assert.match(head,/^Reply-To: .*<maria@example\.com>$/m);
  assert.match(Buffer.from(body[1].split('--')[0].replace(/\s/g,''),'base64').toString(),/Телефон: 0888 000 111/);
  assert.deepEqual((await list()).mail,{from:'no-reply@rayagarden.bg',works:true,why:''});
  // A changed password: the request still gets through, and the team is told.
  write('an old password');
  const late=await own.call(api,{body:form('table',table)});
  assert.equal(late.json.notified,true,late.text);assert.equal(mail.taken.length,1);assert.equal(box.letters.length,1);
  const now=(await list()).mail;assert.equal(now.works,false);assert.match(now.why,/^smtp: .* auth\b/);
  assert.doesNotMatch(own.log(),/password|Мария/);assert.ok(!hasPhone(own.log()))
 }finally{await own.stop();await box.stop();fs.rmSync(dir,{recursive:true})}
});

test('robots are kept apart and nobody is alerted',{skip},async()=>{
 for(const more of [{website:'http://spam.example'},{elapsed:1}]){
  const r=await send('table',table,more);
  assert.equal(r.status,200);assert.equal(r.json.notified,false)
 }
 const links=await send('contact',{topic:'other',message:'http://a.example http://b.example www.c.example'});
 assert.equal(links.json.notified,false);
 assert.equal(mail.taken.length,0);assert.equal(php.rows("SELECT id FROM requests WHERE status='spam'").length,3)
});

test('ten requests an hour from one connection, then a pause',{skip},async()=>{
 const seen=[];for(let i=0;i<12;i++)seen.push((await send('callback',{when:''})).status);
 assert.deepEqual(seen,[...Array(10).fill(200),429,429]);
 const [hit]=php.rows('SELECT who FROM hits LIMIT 1');
 assert.match(hit.who,/^[0-9a-f]{32}$/,'the address itself is never stored')
});

test('only our own pages can post, and only what we expect',{skip},async()=>{
 const body=form('table',table);
 assert.equal((await php.call(api,{body,headers:{Origin:'https://elsewhere.example'}})).status,403);
 assert.equal((await php.call(api,{method:'GET'})).status,405);
 assert.equal((await php.call(api,{raw:'{"a":'})).status,400);
 assert.equal((await php.call(api,{raw:JSON.stringify({...body,details:{...table,wish:'x'.repeat(20000)}})})).status,413);
 assert.equal((await php.call(api,{body:{...body,type:'pizza'}})).status,400);
 assert.equal(mail.taken.length,0)
});

test('a copy of the site never writes to the hotel',{skip},async()=>{
 const copy=await startPhp({RAYA_FORMSPREE_ENDPOINT:mail.url});
 try{
  const r=await copy.call(api,{body:form('table',table)});
  assert.equal(r.json.sandbox,true);assert.equal(mail.taken.length,0);
  assert.match(fs.readFileSync(copy.data+'/requests/outbox/'+r.json.reference+'.txt','utf8'),/Телефон: 0888 000 111/)
 }finally{await copy.stop()}
});

test('requests older than a year are erased',{skip},async()=>{
 await send('table',table);
 php.rows('UPDATE requests SET created_at=created_at-366*86400');
 await send('table',table);
 assert.equal(php.rows('SELECT id FROM requests').length,1)
});

test('the log says what happened and nothing about the guest',{skip},async()=>{
 await send('table',{...table,wish:'Рожден ден на Петър'});
 const log=php.log();
 assert.match(log,/told by formspree/);assert.doesNotMatch(log,/Мария|0888|Петър|PHP (Warning|Notice|Deprecated|Fatal)/)
});

// ── the staff's list ──
const staff='/api/requests.php',password='synthetic-password-1';
const change=(server,body,cookie,headers={})=>server.call(staff,{body,headers:{'X-Raya-Staff':'1',Cookie:cookie||'',...headers}});
async function signIn(server){
 // A config file as on the server, one folder above the web root.
 const hash=(await import('node:child_process')).spawnSync('php',['-r','echo password_hash($argv[1],PASSWORD_DEFAULT,["cost"=>4]);',password]).stdout.toString();
 fs.writeFileSync(server.data+'/qr-config.php',`<?php return ['admin_password_hash'=>'${hash}'];`);
 const other=await startPhp({RAYA_QR_CONFIG:server.data+'/qr-config.php',RAYA_ENQUIRY_DATA:server.data+'/requests',RAYA_MAIL:'live',RAYA_FORMSPREE_ENDPOINT:mail.url});
 try{
  const r=await change(other,{action:'login',password});
  assert.equal(r.status,200,r.text);
  const cookie=r.headers.get('set-cookie');
  assert.match(cookie,/HttpOnly/i);assert.match(cookie,/SameSite=Strict/i);
  const value=cookie.split(';')[0],list=await other.call(staff,{method:'GET',headers:{Cookie:value}});
  return {value,list,other}
 }finally{await other.stop()}
}
test('the staff’s list needs the password, and every change a header of its own',{skip},async()=>{
 const hash=(await import('node:child_process')).spawnSync('php',['-r','echo password_hash($argv[1],PASSWORD_DEFAULT,["cost"=>4]);',password]).stdout.toString();
 fs.writeFileSync(php.data+'/qr-config.php',`<?php return ['admin_password_hash'=>'${hash}'];`);
 const s=await startPhp({RAYA_QR_CONFIG:php.data+'/qr-config.php',RAYA_MAIL:'live',RAYA_FORMSPREE_ENDPOINT:mail.url});
 try{
  await s.call(api,{body:form('table',table)});
  assert.equal((await s.call(staff,{method:'GET'})).status,401);
  assert.equal((await change(s,{action:'update',id:1,status:'confirmed'})).status,401);
  assert.equal((await change(s,{action:'login',password:'wrong'})).status,401);
  const r=await change(s,{action:'login',password}),cookie=r.headers.get('set-cookie').split(';')[0];
  const list=()=>s.call(staff+'?show=all',{method:'GET',headers:{Cookie:cookie}});
  let [row]=(await list()).json.requests;
  assert.equal(row.name,guest.name);assert.equal(row.status,'new');
  assert.equal((await s.call(staff,{body:{action:'update',id:row.id,status:'confirmed'},headers:{Cookie:cookie}})).status,403,'no header');
  assert.equal((await change(s,{action:'update',id:row.id,status:'confirmed'},cookie,{Origin:'https://elsewhere.example'})).status,403,'another site');
  assert.equal((await change(s,{action:'update',id:row.id,status:'maybe'},cookie)).status,400);
  assert.equal((await change(s,{action:'update',id:row.id,status:'confirmed',note:'маса 12'},cookie)).status,200);
  [row]=(await list()).json.requests;assert.deepEqual([row.status,row.note],['confirmed','маса 12']);
  assert.equal((await change(s,{action:'delete',id:row.id},cookie)).status,200);
  assert.equal((await list()).json.requests.length,0);
  assert.equal((await s.call(staff,{method:'GET',headers:{Cookie:cookie.replace(/.$/,c=>c==='0'?'1':'0')}})).status,401,'a changed cookie');
  for(let i=0;i<10;i++)await change(s,{action:'login',password:'wrong'});
  assert.equal((await change(s,{action:'login',password})).status,429,'ten wrong passwords')
 }finally{await s.stop()}
});
