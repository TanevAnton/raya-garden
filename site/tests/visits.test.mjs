// Our own count of visits: what is counted and under which source, what is not
// kept about anyone, and what the team sees. Every guest here is made up.
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {startPhp,noPhp,form,look,inDays,hasPhone} from './php.mjs';
import {startApache,missing} from './apache.mjs';
import {openBrowser,obstacles,patience} from './guest.mjs';
const dist=path.resolve(import.meta.dirname,'../../dist'),password='synthetic-password-2';
const hash=()=>spawnSync('php',['-r','echo password_hash($argv[1],PASSWORD_DEFAULT,["cost"=>4]);',password]).stdout.toString();
const phone=n=>`Mozilla/5.0 (Linux; Android 15; Pixel ${n}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36`;
const noTags={source:'',medium:'',campaign:''};

test('the server: visits, what brought them and what came of them',{skip:noPhp||false},async()=>{
 const web=await startPhp({RAYA_MAIL:'store',RAYA_REQUESTS_PASSWORD_HASH:hash()}),db=sql=>web.rows(sql,'visits');
 try{
  const tell=(who,body,headers={})=>web.call('/api/count.php',{body,headers:{'User-Agent':who,'Accept-Language':'bg-BG',...headers}});
  const page=(who,path='/',more={})=>tell(who,{what:'page',path,lang:'bg',from:'',tags:noTags,ad:'',agreed:null,...more});
  const sum=(what,where='1')=>Number(db(`SELECT SUM(n) n FROM totals WHERE what='${what}' AND ${where}`)[0].n||0);
  const bySource=()=>Object.fromEntries(db("SELECT source||'|'||campaign s,n FROM totals WHERE what='visit'").map(r=>[r.s,Number(r.n)]));
  // ── one visit is one visit, however many pages ──
  {const r=await page(phone(1),'/',{from:'www.google.com'});assert.equal(r.status,204);assert.equal(r.text,'')}
  await page(phone(1),'/hotel');await page(phone(1),'/hotel/standard');
  assert.deepEqual(bySource(),{'google|':1});assert.equal(sum('page'),3);assert.equal(sum('device',"name='phone'"),1);assert.equal(sum('language',"name='bg'"),1);
  // An ad later the same hour is a new visit, its second page is not; nor is the same ad's page opened anew.
  const ad={from:'l.facebook.com',tags:{source:'facebook',medium:'paid',campaign:'name-days'},ad:'facebook'};
  await page(phone(1),'/events',ad);await page(phone(1),'/events',ad);await page(phone(1),'/restaurant');
  assert.deepEqual(bySource(),{'google|':1,'meta-ads|name-days':1});
  // ── where from ──
  const from=[
   [{from:'m.facebook.com'},'facebook|'],[{ad:'facebook'},'facebook|'],[{from:'l.instagram.com'},'instagram|'],
   [{from:'www.google.bg',ad:'google',tags:{...noTags,campaign:'brand'}},'google-ads|brand'],[{tags:{source:'google',medium:'cpc',campaign:'Hotels VT'}},'google-ads|Hotels VT'],
   [{from:'com.google.android.googlequicksearchbox'},'google|'],[{from:'com.google.android.gm'},'direct|'],[{from:'duckduckgo.com'},'search|'],
   [{from:'chatgpt.com',tags:{...noTags,source:'chatgpt.com'}},'chatgpt|'],[{from:'www.google.com',tags:{source:'google',medium:'profile',campaign:'table'}},'maps|table'],
   [{from:'www.visitveliko.example'},'visitveliko.example|'],[{tags:{source:'newsletter',medium:'email',campaign:'март'}},'newsletter|март'],
   [{from:'"><script>.example'},'direct|'],[{from:['x'],tags:'x',ad:7},'direct|'],[{tags:{source:'<b>x</b>',medium:'',campaign:'a'.repeat(300)}},'bxb|'+'a'.repeat(60)]
  ];
  let n=10;for(const [more,is] of from){const was=bySource();await page(phone(++n),'/',more);const now=bySource();assert.equal(now[is],(was[is]||0)+1,JSON.stringify(more)+' → '+JSON.stringify(Object.keys(now).filter(k=>now[k]!==was[k])))}
  // ── what came of it ──
  const name=who=>({headers:{'User-Agent':who,'Accept-Language':'bg-BG'}});
  for(const what of ['call','call','call','viber','mail','search'])assert.equal((await tell(phone(1),{what,path:'/restaurant'})).status,204);
  assert.deepEqual(['call','viber','mail','search'].map(x=>sum(x,"source='meta-ads' AND campaign='name-days' AND name='/restaurant'")),[1,1,1,1]);
  const table=form('table',{place:'restaurant',day:inDays(3),hour:'20:00',guests:4,wish:''});
  for(let i=0;i<2;i++)assert.equal((await web.call('/api/enquiry.php',{body:table,...name(phone(1))})).json.ok,true);
  assert.equal((await web.call('/api/enquiry.php',{body:form('contact',{topic:'other',message:'Здравейте'}),...name('Nobody saw this one 1.0')})).json.ok,true);
  assert.equal((await web.call('/api/enquiry.php',{body:{...form('contact',{topic:'other',message:'купете'}),website:'x'},...name(phone(1))})).json.ok,true);
  assert.deepEqual(db("SELECT name,source,campaign,n FROM totals WHERE what='request' ORDER BY name").map(r=>[r.name,r.source,r.campaign,Number(r.n)]),[['contact','direct','',1],['table','meta-ads','name-days',1]],'sent twice is one request, a robot is none');
  // Clock shows the same confirmation again when the phone opens the page anew, also the next day.
  for(const who of [phone(1),phone(1),phone(12)])await tell(who,{what:'booking',number:'481516',value:212.4});
  await tell(phone(1),{what:'booking',number:'481517',value:90});await tell(phone(13),{what:'booking',number:'',value:'many'});
  assert.equal(sum('booking'),3);assert.equal(sum('value'),302);assert.equal(sum('booking',"source='meta-ads'"),2);
  // The last answer about cookies is the one that counts.
  await tell(phone(1),{what:'yes'});await tell(phone(1),{what:'yes'});await tell(phone(1),{what:'no'});await page(phone(12),'/',{agreed:true});
  assert.deepEqual([sum('yes'),sum('no')],[1,1]);
  // ── what is not counted ──
  const pages=sum('page');
  for(const robot of ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)','facebookexternalhit/1.1','Mozilla/5.0 HeadlessChrome/131.0'])assert.equal((await page(robot)).status,204);
  assert.equal(sum('page'),pages);
  assert.equal((await tell(phone(1),{what:'page'},{Origin:'https://elsewhere.example'})).status,403);
  assert.equal((await tell(phone(1),{what:'everything'})).status,400);assert.equal((await web.call('/api/count.php',{method:'GET'})).status,405);
  assert.equal((await tell(phone(1),{what:'page',path:'x'.repeat(4000)})).status,413);
  await page(phone(1),"/x'); DROP TABLE totals;--");assert.equal(sum('page',"name='/404'"),1);
  // ── nothing about a person is kept ──
  const everything=JSON.stringify(['totals','visitors','booked','keys'].map(t=>db('SELECT * FROM '+t)));
  for(const secret of ['127.0.0.1','Pixel','Mozilla','bg-BG','481516','Мария'])assert.ok(!everything.includes(secret),secret);
  assert.ok(!hasPhone(everything));
  for(const f of ['visits.sqlite'])assert.ok(!fs.readFileSync(web.data+'/requests/'+f).includes('481516'));
  // Half an hour of silence ends a visit; a new day forgets who was here.
  const change=sql=>assert.equal(spawnSync('php',['-r','(new PDO("sqlite:".$argv[1]))->exec($argv[2]);',web.data+'/requests/visits.sqlite',sql]).status,0);
  const visits=sum('visit');change('UPDATE visitors SET last=last-1900');await page(phone(12),'/');assert.equal(sum('visit'),visits+1);
  const [{value:key}]=db('SELECT value FROM keys');change("UPDATE keys SET day='2026-01-01'");change("INSERT INTO totals VALUES('2023-01-01','visit','','direct','',5)");change("UPDATE booked SET day='2026-01-01'");
  await page(phone(12),'/hotel');
  assert.equal(db('SELECT * FROM visitors').length,1);assert.notEqual(db('SELECT value FROM keys')[0].value,key);assert.equal(db('SELECT * FROM keys').length,1);
  assert.equal(db("SELECT * FROM totals WHERE day<'2026-01-01'").length,0);assert.equal(db('SELECT * FROM booked').length,0);
  // ── the numbers, for the team only ──
  const ask=(days,cookie='')=>web.call('/api/requests.php?visits='+days,{method:'GET',headers:{Cookie:cookie}});
  assert.equal((await ask(30)).status,401);
  const entry=await web.call('/api/requests.php',{body:{action:'login',password},headers:{'X-Raya-Staff':'1'}}),cookie=entry.headers.get('set-cookie').split(';')[0];
  const {visits:report}=(await ask(7,cookie)).json;
  assert.equal(report.line.length,7);assert.equal(report.line[6][0],inDays(0));assert.equal(report.now.visit,sum('visit'));assert.equal(report.line[6][1],sum('visit'));
  assert.deepEqual([report.now.booking,report.now.value,report.now.request,report.now.call],[3,302,2,1]);assert.equal(report.comparable,false);assert.equal(report.since,inDays(0));
  const ours=report.sources.find(s=>s.source==='meta-ads');assert.deepEqual([ours.campaign,ours.visit,ours.call,ours.request,ours.booking,ours.value],['name-days',1,1,1,2,302]);
  assert.equal((await ask('0 OR 1',cookie)).json.visits.line.length,30);
  // Counting is never a reason to lose a request.
  fs.rmSync(web.data+'/requests/visits.sqlite');fs.mkdirSync(web.data+'/requests/visits.sqlite');
  assert.equal((await web.call('/api/enquiry.php',{body:form('contact',{topic:'other',message:'Още едно'})})).json.ok,true);
  assert.equal((await page(phone(1))).status,204);assert.equal((await ask(7,cookie)).status,503);
  assert.doesNotMatch(web.log(),/PHP (Warning|Notice|Deprecated|Fatal)/)
 }finally{await web.stop()}
});

const skip=missing()||(!fs.existsSync(dist+'/api/count.php')&&'run `npm run build` first')||false;
let server,browser,data;
before(async()=>{
 if(skip)return;
 data=fs.mkdtempSync(path.join(os.tmpdir(),'raya-visits-'));fs.chmodSync(data,0o777);
 server=await startApache(dist,{RAYA_MAIL:'store',RAYA_ENQUIRY_DATA:data,RAYA_REQUESTS_PASSWORD_HASH:hash()});browser=await openBrowser(server)
});
after(async()=>{await browser?.close();await server?.stop();if(data)fs.rmSync(data,{recursive:true,force:true})});
const totals=(what,more='1')=>look(data+'/visits.sqlite',`SELECT name,source,campaign,n FROM totals WHERE what='${what}' AND ${more} ORDER BY name`).map(r=>[r.name,r.source,r.campaign,Number(r.n)]);
const until=async(f,what)=>{for(let i=0;i<60;i++){if(f())return;await new Promise(r=>setTimeout(r,100))}assert.fail('never counted: '+what)};

test('a guest who refuses cookies is counted too, with the ad that brought them, and nothing is left in the browser',{skip},async()=>{
 const errors=[],g=await browser.guest({agree:null,errors});
 await g.open('/events?utm_source=facebook&utm_medium=paid&utm_campaign=name-days&fbclid=Iw.secret-click');
 await until(()=>totals('visit').length===1,'the visit');assert.deepEqual(totals('visit'),[['','meta-ads','name-days',1]]);assert.deepEqual(totals('page'),[['/events','','',1]]);
 await g.press('Отказвам');await until(()=>totals('no').length,'the no');
 for(let i=0;i<3;i++)await g.tap('.callBar a[href^="tel:"]');
 await g.open('/hotel');await until(()=>totals('page').length===2,'the second page');
 assert.deepEqual(totals('visit'),[['','meta-ads','name-days',1]]);assert.deepEqual(totals('call'),[['/events','meta-ads','name-days',1]]);assert.deepEqual(totals('yes'),[]);
 // The room engine, and a booking in it that Clock reports twice.
 await g.open('/book');await g.page.waitForFunction(()=>typeof clockPmsWbePageViewCallback==='function'&&window.__clock?.length,{timeout:patience});
 await g.page.evaluate(()=>{for(let i=0;i<2;i++)clockPmsWbePageViewCallback({pageName:'completed',bookingNumbers:[4815],totalPriceCents:18000,totalPriceCurrency:'EUR'})});
 await until(()=>totals('booking').length,'the booking');await new Promise(r=>setTimeout(r,300));
 assert.deepEqual(totals('booking'),[['','meta-ads','name-days',1]]);assert.deepEqual(totals('value'),[['','meta-ads','name-days',180]]);
 assert.deepEqual(await g.said(),[],'Meta is told nothing');
 assert.equal(await g.page.evaluate(()=>document.cookie),'');assert.deepEqual(await g.page.evaluate(()=>[...Object.keys(localStorage),...Object.keys(sessionStorage)]),['raya.consent']);
 assert.ok(!JSON.stringify(look(data+'/visits.sqlite','SELECT * FROM visitors')).includes('secret-click'));
 assert.ok(g.counted.length>=6);assert.ok(!g.counted.some(c=>(c.body||'').includes('secret-click')));
 assert.deepEqual(errors,[]);await g.close()
});

test('who asks not to be followed is not counted, and a wrong address is counted as one',{skip},async()=>{
 const errors=[],g=await browser.guest({errors});
 await g.page.evaluateOnNewDocument(()=>Object.defineProperty(Navigator.prototype,'globalPrivacyControl',{get:()=>true}));
 await g.open('/events');await g.tap('.callBar a[href^="tel:"]');await new Promise(r=>setTimeout(r,200));assert.deepEqual(g.counted,[]);await g.close();
 const h=await browser.guest({errors});await h.open('/nyama-takava-stranitsa');await until(()=>totals('page',"name='/404'").length,'the wrong address');await h.close();
 assert.deepEqual(errors,[])
});

test('the team reads the numbers next to the requests',{skip},async()=>{
 const context=await browser.browser.createBrowserContext(),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 const has=s=>page.waitForFunction(x=>document.body.innerText.includes(x),{timeout:patience},s),text=()=>page.evaluate(()=>document.querySelector('#main').innerText.replace(/\u00a0/g,' '));
 await page.goto(server.origin+'/requests/#visits',{waitUntil:'load'});
 await page.type('input[type=password]',password);await page.keyboard.press('Enter');await has('Откъде идват');
 assert.match(await text(),/Реклама във Facebook и Instagram\s+name-days/);assert.match(await text(),/1 се обади или писа, 1 резервация за 180 €/);assert.match(await text(),/Посещения\n1\n/);
 assert.match(await text(),/Грешен адрес/);assert.match(await text(),/0 % от посещенията\. Само тях виждат Google и Meta/);assert.doesNotMatch(await text(),/undefined|NaN|null|Infinity/);
 assert.equal(await page.title(),'Посещения | RAYA Garden');assert.deepEqual(await obstacles(page),[]);
 // The chart answers to a finger and to the keyboard.
 const plot=await page.$('.plot');await plot.evaluate(e=>e.scrollIntoView({block:'center'}));await plot.focus();await page.keyboard.press('ArrowLeft');
 assert.match(await page.$eval('.tip',e=>e.innerText.replace(/\u00a0/g,' ')),/^0 посещения/);await page.keyboard.press('ArrowRight');assert.match(await page.$eval('.tip',e=>e.innerText.replace(/\u00a0/g,' ')),/^1 посещение\s/);
 for(const period of ['7 дни','3 месеца','12 месеца']){await page.evaluate(p=>[...document.querySelectorAll('.bar button')].find(b=>b.innerText===p).click(),period);await page.waitForFunction(p=>!document.querySelector('.waiting')&&[...document.querySelectorAll('.bar button')].find(b=>b.ariaPressed==='true')?.innerText===p,{timeout:patience},period);assert.ok(await page.$('.plot'));assert.deepEqual(await obstacles(page),[])}
 // And back to the requests.
 await page.evaluate(()=>document.querySelector('#views a').click());await has('Няма нови заявки.');assert.equal(await page.title(),'Заявки | RAYA Garden');
 assert.deepEqual(errors,[]);assert.doesNotMatch(server.log(),/PHP (Warning|Notice|Deprecated|Fatal)/);await context.close()
});
