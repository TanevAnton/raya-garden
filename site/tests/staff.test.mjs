// The team's page /requests in a real browser, on a real Apache: signing in,
// reading, answering, changing the status, erasing. All the guests are made up.
//   SHOTS=/some/folder  also saves pictures of it
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import puppeteer from 'puppeteer';
import {obstacles,patience} from './guest.mjs';
import {startApache,missing} from './apache.mjs';
import {inDays,form,request} from './php.mjs';
import {replies,firstName,international} from '../staff/replies.js';
const dist=path.resolve(import.meta.dirname,'../../dist'),shots=process.env.SHOTS;
const skip=missing()||(!fs.existsSync(dist+'/requests/index.html')&&'run `npm run build` first')||false;

test('a ready answer fits the request and the guest’s language',()=>{
 assert.equal(firstName('Мария Тестова'),'Мария');assert.equal(firstName('г-н Петров'),'г-н Петров');assert.equal(firstName('В. Петрова'),'В. Петрова');assert.equal(firstName('Ана'),'Ана');
 assert.equal(international('0888 000 111'),'+359888000111');assert.equal(international('00 40 722 000 111'),'+40722000111');assert.equal(international('+44 (20) 0000'),'+44200000');
 const table={type:'table',lang:'bg',name:'Мария Тестова',details:{place:'garden',day:'2027-07-10',hour:'20:00',guests:4}};
 const [[name,yes],[,no]]=replies(table);
 assert.equal(name,'Потвърждение');
 assert.equal(yes,'Здравейте, Мария!\n\nМасата ви в градината е запазена: събота, 10 юли, 20:00 ч., 4 гости. Ако нещо се промени, обадете ни се. Очакваме ви!\n\nRAYA Garden\n0896 100 100');
 assert.match(no,/нямаме свободна маса за събота, 10 юли, 20:00 ч\./);
 assert.match(replies({...table,lang:'ro',details:{...table.details,guests:20}})[0][1],/Masa dvs\. în grădină este rezervată: sâmbătă, 10 iulie, ora 20:00, 20 de persoane/);
 assert.match(replies({...table,lang:'en'})[0][1],/^Hello Мария,\n\nYour table in the garden is booked: Saturday,? 10 July, 20:00, 4 guests/);
 assert.match(replies({type:'wedding',lang:'bg',name:'Мария Тестова',details:{date:'2027-07-10',guests:80}})[0][1],/запитването за сватбата ви на 10 юли 2027/);
 for(const lang of ['bg','en','ro'])for(const [type,details] of [['event',{kind:'corporate'}],['tasting',{kind:'dinner',day:'2027-07-10',guests:12}],['stay',{from:'2027-07-10',to:'2027-07-12',adults:6,children:1}],['contact',{}],['callback',{}]])
  for(const [,text] of replies({type,lang,name:'Мария',details}))assert.doesNotMatch(text,/undefined|null|NaN|Invalid/,type+lang)
});

const password='synthetic-password-1';let server,browser,data;
before(async()=>{
 if(skip)return;
 data=fs.mkdtempSync(path.join(os.tmpdir(),'raya-staff-'));fs.chmodSync(data,0o777);
 const hash=spawnSync('php',['-r','echo password_hash($argv[1],PASSWORD_DEFAULT,["cost"=>4]);',password]).stdout.toString();
 fs.writeFileSync(data+'/qr-config.php',`<?php return ['admin_password_hash'=>'${hash}'];`);
 fs.mkdirSync(data+'/requests');fs.chmodSync(data+'/requests',0o777);
 server=await startApache(dist,{RAYA_ENQUIRY_DATA:data+'/requests',RAYA_QR_CONFIG:data+'/qr-config.php'});
 browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--ignore-certificate-errors']})
});
after(async()=>{await browser?.close();await server?.stop();if(data)fs.rmSync(data,{recursive:true,force:true})});

test('the team signs in, answers a request and closes it',{skip},async()=>{
 const host='127.0.0.1:'+server.secure,put=async(address,body)=>{
  const r=await server.get(address,{method:'POST',host,headers:{'Content-Type':'application/json',Origin:server.origin},body:JSON.stringify(body)});
  assert.equal(r.status,200,r.text);return JSON.parse(r.text)
 };
 const first=await put('/api/enquiry.php',form('table',{place:'restaurant',day:inDays(3),hour:'20:00',guests:4,wish:'До прозореца <img src=x onerror=alert(1)>'}));
 await put('/api/enquiry.php',form('stay',{from:inDays(20),to:inDays(22),adults:6,children:1,room:1,wish:''},{lang:'ro',contact:{name:'Ana Popescu Test',phone:'+40 722 000 111',email:'ana@example.com'}}));
 const doubtful=await put('/api/enquiry.php',form('contact',{topic:'hotel',message:'http://a.example www.b.example http://c.example'}));
 await put('/api/wedding-enquiry.php',{...form('wedding',{}),request:request(),date:{mode:'date',date:inDays(200)},guests:{standard:80,children:0},menus:{primary:'menu-1'},childMenus:{},dietary:'',extras:{},requests:{},otherWishes:''});

 const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[];
 await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{errors.push('a dialog opened');d.dismiss()});
 await page.goto(server.origin+'/requests/',{waitUntil:'networkidle0'}).catch(e=>{throw e});
 const shot=async name=>{if(shots)await page.screenshot({path:`${shots}/staff-${name}.png`,fullPage:true})};
 const text=()=>page.evaluate(()=>document.body.innerText),has=s=>page.waitForFunction(x=>document.body.innerText.includes(x),{timeout:patience},s);
 const press=(label,inside='body')=>page.evaluate((label,inside)=>{const b=[...document.querySelector(inside).querySelectorAll('button')].find(b=>b.innerText.trim().startsWith(label));if(!b)throw Error('no button '+label);b.click()},label,inside);
 await shot('door');assert.deepEqual(await obstacles(page),[]);
 await page.type('input[type=password]','wrong');await press('Влез');await has('Паролата не е вярна.');
 await page.evaluate(()=>{document.querySelector('input[type=password]').value=''});
 await page.type('input[type=password]',password);await press('Влез');await has(first.reference);
 await shot('list');assert.deepEqual(await obstacles(page),[]);
 assert.equal(await page.title(),'(3) Заявки | RAYA Garden');
 assert.equal(await page.$$eval('.request',a=>a.length),3);
 assert.match(await text(),/До прозореца <img src=x onerror=alert\(1\)>/,'typed text stays text');
 const mine=`.request[data-id="${await page.$$eval('.request',(a,r)=>a.find(x=>x.innerText.includes(r)).dataset.id,first.reference)}"]`;
 assert.equal(await page.$eval(mine+' a[href^="tel:"]',a=>a.getAttribute('href')),'tel:+359888000111');
 await press('Готов отговор',mine);
 assert.match(await page.$eval(mine+' .reply textarea',a=>a.value),/Масата ви в ресторанта е запазена/);
 await shot('reply');assert.deepEqual(await obstacles(page),[]);
 await page.type(mine+' > textarea','маса 12');await has('Бележката е записана.');
 await page.select(mine+' select','confirmed');
 await page.waitForFunction(()=>document.title.startsWith('(2)'),{timeout:patience});
 // A guest calls and says the number. It is typed letter by letter, and the list
 // arrives in between: the cursor must stay where it is.
 const [letter,...others]=first.reference.slice(-4);
 await page.type('input[type=search]',letter);
 await page.waitForFunction(()=>![...document.querySelectorAll('nav button')].some(b=>b.ariaPressed==='true'),{timeout:patience});
 await page.keyboard.type(others.join(''));
 await page.waitForFunction(()=>document.querySelectorAll('.request').length===1,{timeout:patience});
 assert.equal(await page.$eval('.request select',s=>s.value),'confirmed');
 assert.equal(await page.$eval('.request > textarea',s=>s.value),'маса 12');
 await press('Изтрий','.request');await has('Да изтрием ли заявката завинаги?');await press('Да, изтрий','.request');await has('Няма такава заявка.');
 // Typed faster than the server answers, a number from another tab is found too.
 await page.evaluate(()=>{const f=document.querySelector('input[type=search]');f.value='';f.dispatchEvent(new Event('input'));const ask=window.fetch;window.fetch=async(...a)=>{await new Promise(r=>setTimeout(r,700));return ask(...a)}});
 await page.type('input[type=search]',doubtful.reference.slice(-4));
 await page.waitForFunction(()=>document.querySelectorAll('.request.spam').length===1,{timeout:patience});
 await page.evaluate(()=>{const f=document.querySelector('input[type=search]');f.value='';f.dispatchEvent(new Event('input'))});
 await press('Съмнителни');await has('www.b.example');
 // The doors are closed after leaving.
 await press('Изход');await page.waitForSelector('input[type=password]');
 assert.equal((await page.evaluate(async()=>(await fetch('/api/requests.php')).status)),401);
 assert.deepEqual(errors,[]);
 assert.doesNotMatch(server.log(),/PHP (Warning|Notice|Deprecated|Fatal)/);
 await page.setViewport({width:1280,height:900});await page.reload({waitUntil:'networkidle0'});await page.type('input[type=password]',password);await press('Влез');await page.waitForSelector('.request');await shot('wide');
 await context.close()
});

test('the page is not for search engines and its files are kept with care',{skip},async()=>{
 const r=await server.get('/requests/');
 assert.equal(r.status,200);assert.match(r.text,/noindex/);assert.match(r.headers['cache-control'],/no-cache/);
 assert.equal((await server.get('/requests')).headers.location,'https://rayagarden.bg/requests/');
 assert.doesNotMatch((await server.get('/sitemap.xml')).text,/requests/)
});
