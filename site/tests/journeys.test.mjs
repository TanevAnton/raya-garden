// What guests come to do, from the first page to the receipt: a room, a table,
// a celebration, a wedding, a message. In a real browser against the site's own
// PHP on a real Apache. Every guest is made up, nothing leaves this computer:
// messages for the hotel land in a folder.
//   SHOTS=/some/folder  also saves pictures of the receipts
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {startApache,missing} from './apache.mjs';
import {openBrowser,patience} from './guest.mjs';
import {inDays,hasPhone} from './php.mjs';
const dist=path.resolve(import.meta.dirname,'../../dist'),shots=process.env.SHOTS;
const skip=missing()||(!fs.existsSync(dist+'/pages')&&'run `npm run build` first')||false;
let server,browser,data;
before(async()=>{
 if(skip)return;
 data=fs.mkdtempSync(path.join(os.tmpdir(),'raya-journey-'));fs.chmodSync(data,0o777);
 server=await startApache(dist,{RAYA_MAIL:'store',RAYA_ENQUIRY_DATA:data});browser=await openBrowser(server)
});
after(async()=>{await browser?.close();await server?.stop();if(data)fs.rmSync(data,{recursive:true,force:true})});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const rows=name=>JSON.parse(spawnSync('php',['-r','$d=new PDO("sqlite:".$argv[1]);$s=$d->prepare("SELECT * FROM requests WHERE name=?");$s->execute([$argv[2]]);echo json_encode($s->fetchAll(PDO::FETCH_ASSOC));',data+'/requests.sqlite',name]).stdout.toString()||'[]');
// The server takes ten requests an hour from one connection; each test starts anew.
const emptyList=()=>{for(const f of fs.readdirSync(data))if(f.startsWith('requests.sqlite'))fs.rmSync(path.join(data,f))};
const both=f=>Promise.all(['phone','computer'].map(f));
/** Waits as long as a person needs at least, sends, and returns the receipt. */
async function send(g,button,picture){
 await pause(2100);await g.tap(button);
 await g.has('RG-','dialog[open]');
 if(shots)await g.page.screenshot({path:`${shots}/${picture}.png`});
 const text=await g.text('dialog[open]');
 assert.ok(!/undefined|\[object|NaN/.test(text),text);
 return {text,reference:text.match(/RG-(?:WD-)?\d{6,8}-[A-Z0-9]{4}/)[0]}
}
async function clean(g){
 // Nothing about the guest in the address, in other people's servers or in cookies.
 const seen=decodeURIComponent(await g.page.evaluate(()=>location.href))+g.asked.map(u=>decodeURIComponent(u)).join();
 assert.doesNotMatch(seen,/Тестов|example\.com/);assert.ok(!hasPhone(seen));
 assert.equal(await g.page.evaluate(()=>document.cookie),'');
 assert.deepEqual(g.errors,[]);await g.close()
}

test('a room: dates here, free rooms and the final price in Clock',{skip},async()=>{
 await both(async shape=>{
  const g=await browser.guest({shape});
  await g.open('/');
  // Past the tour, or straight from the header: both are there from the start.
  await g.tap('.skipFilm');await g.page.waitForFunction(()=>Math.abs(document.querySelector('#explore').getBoundingClientRect().top)<160,{timeout:patience});
  await Promise.all([g.page.waitForNavigation({waitUntil:'load'}),g.page.evaluate(()=>document.querySelector('header a.book').click())]);
  await g.page.waitForFunction(()=>window.__clock?.some(x=>x[0]==='init'));
  await g.fill({room:'2',start:inDays(40),end:inDays(43),children:2},'#stay');
  assert.match(await g.text('#rate'),/3 × 149 €\s*447 €/);
  // Three nights in the suite, final price at Clock: the site only says "estimate".
  assert.match((await g.text('#rate')).toLowerCase(),/ориентировъчно/);
  await g.press('Виж свободните стаи','#stay');
  assert.deepEqual((await g.clock()).at(-1),['show',{submit:true,arrival:inDays(40),departure:inDays(43),adults:2,bonusCode:null}]);
  assert.equal(g.posts.length,0,'dates for a normal stay go to Clock only');
  await clean(g)
 });
 // The engine is down or blocked: its own page opens, and if that is blocked too there is a link.
 const g=await browser.guest({clock:false});await g.open('/book');
 await g.page.evaluate(()=>{window.__opened=[];window.open=u=>{window.__opened.push(u);return null}});
 await g.fill({start:inDays(10),end:inDays(11),promo:''},'#stay');await g.press('Виж свободните стаи','#stay');
 await g.has('Отворете резервациите и изберете същите дати','#stay .opened');
 assert.match((await g.page.evaluate(()=>window.__opened[0])),/clock-software\.com/);
 assert.match(await g.page.$eval('#stay .opened a',a=>a.href),/clock-software\.com.*15003/);
 // Yesterday and a stay that ends before it begins cannot be asked for.
 await g.fill({start:inDays(-1)},'#stay');assert.equal(await g.page.$eval('#stay',f=>f.checkValidity()),false);
 await g.fill({start:inDays(5),end:inDays(4)},'#stay');assert.match(await g.text('#rate'),/^Цена за нощувка\s*89 €$/);
 await g.press('Виж свободните стаи','#stay');
 assert.deepEqual(await g.page.$eval('#stay [name=end]',e=>[e.value,e.validationMessage]),[inDays(4),'Изберете по-късна дата.']);
 assert.equal(await g.page.evaluate(()=>window.__opened.length),1,'nothing opens for dates that cannot be');
 // A later arrival takes the departure with it.
 await g.fill({start:inDays(9)},'#stay');assert.equal(await g.page.$eval('#stay [name=end]',e=>e.value),inDays(10));
 assert.match(await g.text('#rate'),/1 × 89 €/);
 await g.close()
});

test('more people than a room holds: a request for an offer',{skip},async()=>{
 emptyList();
 const g=await browser.guest({speaks:'en-GB'});
 await g.open('/book?room=0&nights=2&lang=en');
 assert.match(await g.text('#rate'),/2 × 89 €\s*178 €/);
 await g.fill({adults:3},'#stay');await g.has('The double room sleeps two','#stay');await g.press('Choose the suite','#stay');
 assert.equal(await g.page.$eval('#stay [name=room]',e=>e.value),'2');
 await g.fill({adults:6},'#stay');assert.match(await g.text('#rate'),/on request/i);
 await g.press('Ask for an offer','#stay');
 await g.fill({name:'John Testov',phone:'+44 7700 900123',email:'john@example.com',wish:'Two rooms next to each other',consent:true});
 const receipt=await send(g,'#groupForm .darkbtn','stay-en');
 assert.match(receipt.text,/Your rooms are not booked yet/);
 const [row]=rows('John Testov'),d=JSON.parse(row.details);
 assert.deepEqual([row.type,row.lang,row.status,row.reference,d.adults,d.to>d.from],['stay','en','new',receipt.reference,6,true]);
 await clean(g);
 // The comparison of the rooms: three nights in the double with a balcony are 297 euro.
 const c=await browser.guest();await c.open('/hotel#compare');
 for(let i=0;i<2;i++)await c.tap('.numStay [data-count="1"]');
 assert.equal(await c.text('[data-cost="1"]'),'297 €');
 assert.equal(await c.page.$eval('[data-cost="1"]~[data-choose]',a=>a.getAttribute('href')),'/book?room=1&nights=3');await c.close()
});

test('a table in the garden: the choice travels with the guest, impossible wishes are refused',{skip},async()=>{
 emptyList();
 await both(async shape=>{
  const name='Мария Тестова '+shape,g=await browser.guest({shape});
  await g.open('/restaurant#garden');
  assert.equal(await g.page.$eval('#select-garden',e=>e.getAttribute('aria-selected')),'true');
  const go=async words=>{await Promise.all([g.page.waitForNavigation({waitUntil:'load'}),g.press(words,'main')]);await g.page.waitForFunction(()=>document.documentElement.dataset.ready==='')};
  await go('Виж менюто');await go('Напитки');await go('Вина');await go('Ястия');
  assert.equal(await g.page.evaluate(()=>location.search),'?venue=garden');
  await g.page.type('#findPlate','лаврак');assert.ok((await g.page.$$eval('#plates li',a=>a.filter(x=>x.checkVisibility()).length))>=1);
  await g.tap('.rgListHero [data-table]');
  assert.equal(await g.page.$eval('#tableForm [name=place]',e=>e.value),'1');
  const error=()=>g.page.evaluate(()=>document.querySelector('#tableForm').querySelector('[aria-invalid=true]')?.name);
  await g.fill({name,phone:'0888 000 111',consent:true,day:inDays(0),hour:'00:00'});await g.tap('#tableForm .darkbtn');
  assert.equal(await error(),'hour','a past hour today');
  await g.fill({day:inDays(5),hour:'23:30'});await g.tap('#tableForm .darkbtn');assert.equal(await error(),'hour','after closing');
  await g.fill({hour:'20:00',guests:121});await g.tap('#tableForm .darkbtn');assert.equal(await error(),'guests','more than the garden holds');
  await g.fill({guests:8,phone:'12'});await g.tap('#tableForm .darkbtn');assert.equal(await error(),'phone');
  assert.equal(g.posts.length,0);
  await g.fill({phone:'0888 000 111',wish:'Сянка & "тишина" <b>моля</b>'});
  const receipt=await send(g,'#tableForm .darkbtn','table-'+shape);
  assert.match(receipt.text,/Масата още не е запазена\. Ще ви се обадим/);
  assert.match(receipt.text,/Лятна градина/);assert.match(receipt.text,/20:00/);assert.match(receipt.text,/<b>моля<\/b>/,'typed text stays text');
  const list=rows(name),d=JSON.parse(list[0].details);
  assert.equal(list.length,1);assert.deepEqual([list[0].type,list[0].status,d.place,d.guests,d.hour,d.day],['table','new','garden',8,'20:00',inDays(5)]);
  const mail=fs.readFileSync(`${data}/outbox/${receipt.reference}.txt`,'utf8');
  assert.match(mail,new RegExp(name));assert.match(mail,/0888 000 111/);
  await clean(g)
 })
});

test('a link from Google Maps or Instagram opens the request at once',{skip},async()=>{
 const g=await browser.guest();
 await g.open('/restaurant?venue=garden&lang=en#table');
 await g.has('Book a table','dialog[open]');
 assert.equal(await g.page.$eval('#tableForm [name=place]',e=>e.value),'1');
 assert.equal(await g.page.evaluate(()=>location.search+location.hash),'?venue=garden&lang=en');
 await g.open('/winery#tasting');await g.has('A visit to Yalovo','dialog[open]');
 await clean(g)
});

test('a celebration from a name-day ad, in three languages',{skip},async()=>{
 emptyList();
 const say={
  bg:{at:'/events?utm_source=facebook&utm_medium=paid&utm_campaign=name-days&utm_content=0107',speaks:'bg-BG',name:'Иван Тестов',state:/Датата още не е запазена/},
  en:{at:'/events?for=corporate&lang=en',speaks:'en-GB',name:'Jane Testova',state:/Your date is not booked yet/},
  ro:{at:'/events?lang=ro#party',speaks:'ro-RO',name:'Ana Testova',state:/Data nu este încă rezervată/}
 };
 await Promise.all(Object.entries(say).map(async([lang,s],i)=>{
  const g=await browser.guest({speaks:s.speaks,shape:i?'computer':'phone'});
  await g.open(s.at);
  assert.equal(await g.page.$eval('.rgVenue',e=>e.dataset.section),lang==='en'?'business':'party');
  await g.tap('.rgPanel:not([hidden]) [data-inquire]');
  await g.fill({name:s.name,phone:'0888 000 111',room:'garden',guests:130,wish:'Торта',consent:true});
  // What is wrong is said in the language of the page, not of the browser.
  await g.tap('#rgRequest .darkbtn');
  assert.deepEqual(await g.page.$eval('#rgRequest [name=guests]',e=>[e.getAttribute('aria-invalid'),e.validationMessage]),['true',{bg:'Най-много 120.',en:'At most 120.',ro:'Cel mult 120.'}[lang]]);
  await g.fill({guests:40,day:inDays(30)});await g.page.evaluate(()=>document.querySelector('#rgRequest [value=music]').click());
  // Closed by mistake and opened again: nothing has to be typed twice.
  await g.page.keyboard.press('Escape');await g.page.waitForFunction(()=>!document.querySelector('dialog[open]'));
  await g.tap('.rgPanel:not([hidden]) [data-inquire]');
  assert.deepEqual(await g.page.$eval('#rgRequest',f=>[f.elements.room.value,f.elements.guests.value,f.elements.wish.value,f.querySelector('[value=music]').checked]),['garden','40','Торта',true]);
  await g.fill({name:s.name,phone:'0888 000 111',consent:true});
  const receipt=await send(g,'#rgRequest .darkbtn','event-'+lang);
  assert.match(receipt.text,s.state);
  const [row]=rows(s.name),d=JSON.parse(row.details);
  assert.deepEqual([row.type,row.lang,d.kind,d.place,d.guests,d.extras],['event',lang,lang==='en'?'corporate':'birthday','garden',40,['music']]);
  assert.match(await g.page.evaluate(()=>location.search),lang==='bg'?/utm_campaign=name-days/:new RegExp('lang='+lang));
  await clean(g)
 }))
});

test('a wedding: the estimate on the page, in the receipt and in the hotel’s list are one sum',{skip},async()=>{
 emptyList();
 await both(async shape=>{
  const name='Двойка Тестови '+shape,g=await browser.guest({shape});
  await g.open('/svatben-konfigurator');
  const f='#wedStudioForm',total=()=>g.text('[data-wed-total]');
  const at=()=>g.page.$eval('.wdStudio',e=>+e.dataset.step),step=async n=>{if(n>await at())return g.onward();await g.tap('[data-wed-back]');assert.equal(await at(),n)};
  // No date and no "we have none yet": it says so and stays.
  await g.tap('[data-wed-next]');await g.has('Изберете дата или отбележете','[data-wed-error]');
  await g.fill({wdDate:inDays(220),standard:59,kids:1},f);
  assert.equal(await total(),'6 230 € – 6 820 €');
  await g.fill({standard:80,kids:0},f);assert.equal(await total(),'8 400 €');
  await step(1);await g.fill({dish:true},f);await g.page.evaluate(()=>document.querySelector('[name=dish][value="1"]').click());
  await step(2);
  await g.fill({ceremony:true},f);await g.tap('[data-wed-next]');await g.has('Изберете точно три хапки','[data-wed-error]');
  await g.fill({bite0:true,bite2:true,bite3:true,overtime:true},f);await g.fill({overtimeHours:2},f);
  const sum=await total();
  await step(3);
  // The press that opens the last step only opens it: the guest lands on the summary, and no field complains yet.
  const landed=()=>g.page.$eval(f,x=>[document.activeElement.tagName,x.querySelectorAll('[aria-invalid=true]').length,x.querySelector('[data-wed-panel="3"]').contains(document.activeElement)]);
  assert.deepEqual(await landed(),['H2',0,true]);
  const review=await g.text('[data-wed-review]');assert.ok(review.includes(sum),review);
  await step(2);await step(1);await step(0);
  assert.deepEqual(await g.page.$eval(f,x=>[x.elements.standard.value,x.elements.dish.value,x.elements.bite2.checked,x.elements.overtimeHours.value]),['80','1',true,'2']);
  await step(1);await step(2);await step(3);assert.equal(await total(),sum);
  await g.fill({name,phone:'0888 000 111',consent:true},f);
  // All filled in, then back for one more look: coming forward again must not send it.
  await step(2);await step(3);
  assert.deepEqual(await landed(),['H2',0,true]);assert.deepEqual(g.posts,[],'sent before the guest pressed the button');
  // A double click or a double tap moves one step, not two, and never sends.
  await step(2);await g.twice('[data-wed-next]');await pause(450);
  assert.deepEqual([await at(),(await landed())[1],g.posts],[3,0,[]],'the second tap tried to send it');
  await step(2);await step(1);await g.twice('[data-wed-next]');
  assert.equal(await at(),2);await pause(450);await step(3);
  const receipt=await send(g,'[data-wed-next]','wedding-'+shape);
  assert.match(receipt.text,/Датата още не е запазена/);assert.ok(receipt.text.replace(/[\u00a0\u2009\u202f]/g,' ').includes(sum),'the server’s sum is '+receipt.text);
  const [row]=rows(name),d=JSON.parse(row.details);
  assert.equal(row.type,'wedding');
  const mail=fs.readFileSync(`${data}/outbox/${receipt.reference}.txt`,'utf8').replace(/[\u00a0\u2009\u202f]/g,' ');
  assert.ok(mail.includes(sum),'the message to the hotel has another sum');
  await clean(g)
 })
});

test('a message, and the wine tasting',{skip},async()=>{
 emptyList();
 const g=await browser.guest({shape:'computer'});await g.open('/contact?topic=events');
 const f='#contactForm',wrong=()=>g.page.$eval(f,x=>x.querySelector('[aria-invalid=true]')?.name);
 assert.equal(await g.page.$eval(f+' [name=topic]',e=>e.value),'events');
 await g.fill({body:'   ',name:'Петър Тестов',consent:true},f);await g.tap(f+' .darkbtn');assert.equal(await wrong(),'body','only spaces');
 await g.fill({body:'Имате ли зала за 20 души?'},f);await g.tap(f+' .darkbtn');assert.equal(await wrong(),'phone','no way to answer');
 await g.fill({email:'petar@example.com'},f);
 const receipt=await send(g,f+' .darkbtn','contact');
 assert.match(receipt.text,/Имате ли зала за 20 души\?/);assert.equal(await g.page.$eval(f+' [name=body]',e=>e.value),'');
 assert.equal(rows('Петър Тестов').length,1);await clean(g);

 const w=await browser.guest();await w.open('/winery');await w.tap('[data-tasting=dinner],[data-tasting=tasting]');
 await w.fill({kind:'dinner',day:inDays(12),guests:6,name:'Ели Тестова',phone:'0888 000 111',consent:true});
 await w.tap('#tastingForm .darkbtn');assert.equal(await w.page.$eval('#tastingForm [name=guests]',e=>e.getAttribute('aria-invalid')),'true','dinner is for 10 to 20');
 await w.fill({guests:12});
 assert.match((await send(w,'#tastingForm .darkbtn','tasting')).text,/Посещението още не е потвърдено/);
 assert.equal(JSON.parse(rows('Ели Тестова')[0].details).kind,'dinner');await clean(w)
});

test('the connection drops, the server answers too late, the button is pressed twice: still one request',{skip},async()=>{
 emptyList();
 let first=true;const name='Анна Тестова';
 const g=await browser.guest({instead:{'/api/enquiry.php':({body})=>{
  if(!first)return null;first=false;
  // The request arrives, but the answer never reaches the phone.
  server.get('/api/enquiry.php',{method:'POST',host:'127.0.0.1:'+server.secure,headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),Origin:server.origin},body});
  return 'cut'
 }}});
 await g.open('/restaurant');await g.tap('.rgPanel:not([hidden]) [data-table]');
 await g.fill({name,phone:'0888 000 111',day:inDays(3),hour:'19:00',guests:3,wish:'До прозореца',consent:true});await pause(2100);
 await g.tap('#tableForm .darkbtn');await g.has('Заявката не стигна до нас. Попълненото не се губи','dialog[open]');
 assert.deepEqual(await g.page.$eval('#tableForm',f=>[f.elements.name.value,f.elements.hour.value,f.elements.wish.value]),[name,'19:00','До прозореца']);
 assert.ok(await g.page.$eval('#tableForm .formError a',a=>a.href.startsWith('tel:')));
 await pause(300);
 await g.page.evaluate(()=>{const b=document.querySelector('#tableForm .darkbtn');b.click();b.click()});
 await g.has('RG-','dialog[open]');
 const list=rows(name);
 assert.equal(list.length,1);assert.ok((await g.text('dialog[open]')).includes(list[0].reference));
 await clean(g);
 // The same again, but this time the guest changes the number of people before
 // trying once more: what the receipt says must be what the hotel has.
 first=true;const other='Борис Тестов';
 const c=await browser.guest({instead:{'/api/enquiry.php':({body})=>{
  if(!first)return null;first=false;
  server.get('/api/enquiry.php',{method:'POST',host:'127.0.0.1:'+server.secure,headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),Origin:server.origin},body});
  return 'cut'
 }}});
 await c.open('/restaurant');await c.tap('.rgPanel:not([hidden]) [data-table]');
 await c.fill({name:other,phone:'0888 000 111',day:inDays(3),hour:'19:00',guests:2,consent:true});await pause(2100);
 await c.tap('#tableForm .darkbtn');await c.has('Заявката не стигна до нас','dialog[open]');
 await c.fill({guests:8});await pause(300);await c.tap('#tableForm .darkbtn');await c.has('RG-','dialog[open]');
 const both=rows(other).map(r=>[JSON.parse(r.details).guests,r.reference]),shown=await c.text('dialog[open]');
 assert.deepEqual(both.map(([n])=>n).sort(),[2,8]);
 assert.ok(shown.includes(both.find(([n])=>n===8)[1]),'the number on the receipt is the one of the changed request');
 await clean(c);
 // No connection at all: it says so, and nothing is lost.
 const o=await browser.guest();await o.open('/restaurant');await o.tap('.rgPanel:not([hidden]) [data-table]');
 await o.fill({name:'Без Мрежа',phone:'0888 000 111',day:inDays(3),consent:true});
 await o.page.setOfflineMode(true);await o.tap('#tableForm .darkbtn');await o.has('Няма връзка с интернет','dialog[open]');
 await o.page.setOfflineMode(false);await pause(2100);await o.tap('#tableForm .darkbtn');await o.has('RG-','dialog[open]');
 assert.equal(rows('Без Мрежа').length,1);await o.close()
});
