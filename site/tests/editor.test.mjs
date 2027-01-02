// The content editor and the pages: the list of texts and photographs it is
// given, and what happens on the website when the team changes one of them.
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {startApache,missing} from './apache.mjs';
import {openBrowser,obstacles,patience} from './guest.mjs';
import {contacts} from '../lib/contacts.mjs';
import {digest} from '../lib/digest.mjs';
import {shape,builtIn} from '../src/cms.js';
import {textId} from '../src/text-id.js';
import {reach} from '../src/config.js';
const dist=path.resolve(import.meta.dirname,'../../dist');
const skip=missing()||(!fs.existsSync(dist+'/editable.json')&&'run `npm run build` first')||false;
const list=skip?null:JSON.parse(fs.readFileSync(dist+'/editable.json','utf8'));
const page=key=>list.pages.find(p=>p.key===key);
let server,browser;
before(async()=>{if(skip)return;server=await startApache(dist,{RAYA_MAIL:'store'});browser=await openBrowser(server)});
after(async()=>{await browser?.close();await server?.stop()});
const picture=(name,more={})=>({url:`https://cdn.sanity.io/images/q2yxl7gs/production/${name}-2000x1000.jpg`,w:2000,h:1000,...more});
const spaces=s=>s.replace(/\s+/g,' ').trim();

test('the list for the editor: every text and photograph once, by the name the page knows it by',{skip},async()=>{
 const sent=await server.get('/editable.json');
 assert.equal(sent.status,200);assert.equal(sent.headers['access-control-allow-origin'],'*');assert.match(sent.headers['cache-control'],/no-cache/);assert.match(sent.headers['x-robots-tag']||'',/noindex/);
 assert.ok(list.pages.length>=18);assert.match(list.digest,/^[0-9a-f]{16}$/);
 for(const p of list.pages){
  const ids=p.texts.map(x=>x.id);assert.equal(new Set(ids).size,ids.length,p.name);
  const shots=p.photos.map(x=>x.id);assert.equal(new Set(shots).size,shots.length,p.name);
  for(const x of p.texts){assert.equal(textId([x.bg,x.en,x.ro].join('|')),x.id,x.bg);assert.ok(x.bg&&x.en&&x.ro&&x.kind,x.bg)}
  for(const x of p.photos)for(const size of ['small','large'])assert.ok(fs.existsSync(dist+x[size]),p.name+' '+x[size]);
  assert.match(p.path,/^\//);assert.match(p.name,/\p{Script=Cyrillic}/u)
 }
 // What is changed elsewhere in the editor, or not by the team at all, is not in it.
 const all=list.pages.flatMap(p=>p.texts.map(x=>x.bg));
 for(const not of ['Капрезе','Шопска','Моля, въведете','Изпрати'])assert.ok(!all.some(x=>x.includes(not)),not)
});

test('a text written anew in the editor shows in its language, also after a switch, and in every place',{skip},async()=>{
 const [one]=page('restaurant').texts.filter(x=>x.kind==='Заглавие'),composed=list.pages.flatMap(p=>p.texts.map(x=>({...x,at:p}))).find(x=>x.inside&&x.at.key!=='frame');
 const everywhere=page('frame').texts.find(x=>x.kind==='Бутон или връзка'&&!x.inside);
 const editor={texts:[{id:one.id,bg:'Нашите <b>маси</b> до прозореца',en:'Our tables by the window'},{id:composed.id,bg:'ново начало'},{id:everywhere.id,bg:'Нов бутон',en:'New button',ro:'Buton nou'},{id:'nyama',bg:'Вече го няма'},{id:'prazno',bg:'  '},null]};
 const open=async(where,lang='bg-BG')=>{const errors=[],g=await browser.guest({editor,errors,speaks:lang});await g.open(where);return g};
 const shown=(g,x)=>g.page.evaluate(raw=>[...document.querySelectorAll('#app [data-langtext]')].filter(e=>e.dataset.langtext===raw).map(e=>e.textContent),[x.bg,x.en,x.ro].join('|'));
 {const g=await open('/restaurant');
  await g.has('Нашите <b>маси</b> до прозореца');assert.deepEqual([...new Set(await shown(g,everywhere))],['Нов бутон']);
  await g.tap('#langBtn');await g.press('English');await g.has('Our tables by the window');assert.deepEqual([...new Set(await shown(g,everywhere))],['New button']);
  // Nothing was written in Romanian: the old text stays.
  await g.tap('#langBtn');await g.press('Română');await g.page.waitForFunction(ro=>document.querySelector('#app').textContent.includes(ro),{timeout:patience},one.ro);
  assert.deepEqual(await obstacles(g.page),[]);assert.deepEqual(g.errors,[]);await g.close()}
 {const g=await open(composed.at.path);
  await g.page.waitForFunction((was,now)=>[...document.querySelectorAll('#app [data-langtext]')].some(e=>e.textContent.replace(/\s+/g,' ')===was.replace(/\s+/g,' ').replace(now[0],now[1])),{timeout:patience},composed.inside,[composed.bg,'ново начало']);
  assert.deepEqual(g.errors,[]);await g.close()}
});

test('another photograph from the editor: in its frame, with the chosen spot in view; and more in the gallery',{skip},async()=>{
 const place=page('restaurant').photos[0].id;
 const editor={photos:[{id:place,alt:{bg:'Вечеря на терасата',en:'Dinner on the terrace'},image:picture('nova',{crop:{left:.1,right:.1,top:0,bottom:.2},hotspot:{x:.9,y:.4}})},{id:'N05',image:{url:'https://example.com/otkradnata.jpg',w:10,h:10}}],
  album:[{group:'garden',alt:{bg:'Беседката вечер',en:'The gazebo at night'},image:picture('besedka')},{group:'izmislena',image:picture('nikade')}]};
 {const errors=[],g=await browser.guest({editor,errors,shape:'computer'});await g.open('/restaurant');
  const seen=await (await g.page.waitForFunction(id=>{const i=[...document.querySelectorAll(`img[data-img="${id}"]`)].find(i=>i.dataset.alt);return i?.src.includes('nova-')&&{src:i.src,set:i.srcset.split(',').length,spot:i.style.objectPosition,alt:i.alt}},{timeout:patience},place)).jsonValue();
  assert.match(seen.src,/^https:\/\/cdn\.sanity\.io\/.*rect=200,0,1600,800&w=800&/);assert.equal(seen.spot,'100% 50%');assert.equal(seen.alt,'Вечеря на терасата');assert.ok(seen.set>=3);
  await g.open('/park');assert.ok(!(await g.page.content()).includes('example.com'));assert.deepEqual(errors,[]);await g.close()}
 {const errors=[],g=await browser.guest({editor,errors});await g.open('/gallery');
  await g.page.waitForFunction(()=>document.querySelector('.collage img[src*="besedka-"]'),{timeout:patience});
  assert.ok(!(await g.page.$eval('.collage',e=>e.innerHTML)).includes('nikade'));
  const set=await g.page.$eval('.collage img[src*="besedka-"]',e=>e.closest('button').dataset.set);
  await g.tap(`[data-albumset="${set}"]`);
  const shown=await g.page.$$eval('.collage button',a=>a.filter(b=>b.checkVisibility()).map(b=>b.querySelector('img').src));
  assert.match(shown[0],/besedka-/,'the added one comes first in its group');
  await g.tap(`.collage button[data-set="${set}"]`);await g.has('Беседката вечер','dialog[open]');
  assert.deepEqual(errors,[]);await g.close()}
});

test('a new phone, e-mail or link takes the place of the old one in every form it is written in',()=>{
 const now={...reach,phone:'+359 877 123 456',email:'zdravei@rayagarden.bg'},{pairs,renew}=contacts(reach,now);
 assert.equal(renew('0896 100 100, tel:+359896100100, +359 896 100 100, hotel@svetagora.bg, '+reach.facebook),'0877 123 456, tel:+359877123456, +359 877 123 456, zdravei@rayagarden.bg, '+reach.facebook);
 assert.equal(pairs.length,4);assert.equal(contacts(reach,reach).pairs.length,0);
 // With a slip in it, the old one stays.
 const shaped=x=>shape({reach:x},builtIn).reach;
 assert.deepEqual(shaped({phone:'0896 100 100',email:'hotel@svetagora',instagram:'instagram.com/raya',map:'javascript:alert(1)'}),reach);
 assert.equal(shaped({phone:' +359 877 123 456 '}).phone,'+359 877 123 456')
});

test('the nightly build: only when the editor says something new, or the date does',()=>{
 const content=more=>shape({offers:[{id:'a',title:{bg:'Великден'},validFrom:'2027-04-20',validTo:'2027-05-03'}],...more},builtIn),usual=digest(content(),'2027-03-01');
 assert.equal(digest(content(),'2027-03-02'),usual);
 assert.notEqual(digest(content({texts:[{id:'x',bg:'Ново'}]}),'2027-03-01'),usual);
 assert.notEqual(digest(content(),'2027-04-20'),digest(content(),'2027-04-19'),'an offer starts');
 assert.notEqual(digest(content(),'2027-05-04'),digest(content(),'2027-05-03'),'and ends')
});
