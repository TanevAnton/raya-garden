// Every page as guests meet it: on a phone and a computer, in three languages,
// by keyboard, without 3D, with animations switched off, and right after the
// team changed something in the content editor. In a real browser.
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {startApache,missing} from './apache.mjs';
import {openBrowser,obstacles,squeezed,patience} from './guest.mjs';
import {inDays} from './php.mjs';
import {routes} from '../src/routes.js';
import {dishId} from '../src/dish-id.js';
import {privacy,cookies} from '../src/policies.js';
const dist=path.resolve(import.meta.dirname,'../../dist');
const skip=missing()||(!fs.existsSync(dist+'/pages')&&'run `npm run build` first')||false;
let server,browser;
before(async()=>{if(skip)return;server=await startApache(dist,{RAYA_MAIL:'store'});browser=await openBrowser(server)});
after(async()=>{await browser?.close();await server?.stop()});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
/** f for everything in the list, as many at a time as there are processors. */
const all=async(list,f)=>{const left=[...list];await Promise.all(Array.from({length:Math.min(4,Math.max(2,os.availableParallelism()))},async()=>{while(left.length){const one=left.shift();try{await f(one)}catch(e){if(e.code!=='ERR_ASSERTION')e.message=one+': '+e.message;throw e}}}))};
const addresses=Object.keys(routes).map(k=>k==='event'?'/event/nyama-takova':'/'+routes[k][0]);
const speakers={bg:'bg-BG',en:'en-GB',ro:'ro-RO'};
test('every page, on a phone and a computer: whole, nothing sticks out, nobody is shut out',{skip},async()=>{
 await all(['phone','computer'].flatMap(shape=>addresses.map(where=>[shape,where])),async([shape,where])=>{
  const errors=[],g=await browser.guest({shape,errors}),at=shape+' '+where;
  await g.open(where);
  await g.page.evaluate(()=>{document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in'));document.querySelectorAll('img[loading=lazy]').forEach(i=>{i.loading='eager'})});
  // The pictures behind the one on show come last, one after another.
  await g.page.waitForFunction(()=>!document.querySelector('img[data-later]')&&[...document.images].every(i=>i.complete),{timeout:patience});
  const seen=await g.page.evaluate(()=>({
   h1:document.querySelectorAll('h1').length,title:document.title,wide:document.documentElement.scrollWidth-innerWidth,
   broken:[...document.images].filter(i=>i.src&&!i.naturalWidth&&i.checkVisibility()).map(i=>i.src),
   odd:(document.querySelector('#app').innerText.match(/.*(undefined|NaN|\[object|\|).*/g)||[]),
   dead:[...document.querySelectorAll('a')].filter(a=>!a.getAttribute('href')).map(a=>a.outerHTML.slice(0,90))
  }));
  assert.deepEqual({...seen,title:undefined},{h1:1,title:undefined,wide:0,broken:[],odd:[],dead:[]},at);
  assert.match(seen.title,/raya garden/i,at);
  assert.deepEqual(await obstacles(g.page),[],at);
  // The narrowest phone still in use, or a page enlarged four times.
  if(shape==='phone'){await g.page.setViewport({width:320,height:568,isMobile:true,hasTouch:true});await pause(150);assert.equal(await g.page.evaluate(()=>document.documentElement.scrollWidth),320,'320 px wide '+where)}
  // A laptop, the usual big screen and a very big one.
  else for(const [width,height] of [[1440,810],[1920,1080],[2560,1440]]){
   await g.page.setViewport({width,height});await pause(150);
   assert.deepEqual([await g.page.evaluate(()=>document.documentElement.scrollWidth),await squeezed(g.page)],[width,[]],width+' px wide '+where)
  }
  assert.deepEqual(errors,[],at);await g.close()
 })
});

test('what opens on top of a page is just as easy to use',{skip},async()=>{
 const open=s=>g=>g.tap(s),wizard=async g=>{await g.fill({wdDate:inDays(230),standard:80},'#wedStudioForm');for(let i=0;i<3;i++)await g.onward()};
 await all([
  ['/restaurant',open('.rgPanel:not([hidden]) [data-table]')],['/restaurant',async g=>{await open('.rgPanel:not([hidden]) [data-table]')(g);await g.tap('#tableForm .darkbtn')}],
  ['/events?for=party',open('.rgPanel:not([hidden]) [data-inquire]')],['/events?for=corporate',g=>g.page.evaluate(()=>document.querySelectorAll('details').forEach(d=>{d.open=true}))],
  ['/winery',open('[data-tasting=tasting]')],['/winery',open('.wineObject .objectSize')],['/svatben-konfigurator',open('[data-callback]')],['/svatben-konfigurator',wizard],
  ['/hotel',open('#navButton')],['/hotel',open('#langBtn')],['/hotel',open('.viewRoom')],['/hotel',open('[data-look=plan]')],['/hotel',()=>{},null],
  ['/restaurant/menu',g=>g.page.evaluate(()=>document.querySelectorAll('details').forEach(d=>{d.open=true}))]
 ],async([where,act,agree=false])=>{
  for(const shape of ['phone','computer']){
   const errors=[],g=await browser.guest({shape,errors,agree});
   await g.open(where);await act(g);await pause(500);
   assert.deepEqual(await obstacles(g.page),[],shape+' '+where+' '+act);assert.deepEqual(errors,[]);await g.close()
  }
 })
});

test('letter by letter: no field loses the cursor while it is being filled in',{skip},async()=>{
 const tap=s=>g=>g.tap(s),step=n=>async g=>{await g.fill({wdDate:inDays(230),standard:80},'#wedStudioForm');for(let i=0;i<n;i++)await g.onward()};
 const words={tel:'0888 000 111',email:'maria@example.com',search:'сал',textarea:'До прозореца, моля',text:'Мария'};
 let typed=0;
 await all([
  ['/restaurant/menu','body'],['/restaurant/wine-list','body'],['/book','body'],['/contact','body'],
  ['/restaurant?venue=garden','dialog[open]',tap('.rgPanel:not([hidden]) [data-table]')],['/events?for=party','dialog[open]',tap('.rgPanel:not([hidden]) [data-inquire]')],
  ['/winery','dialog[open]',tap('[data-tasting=tasting]')],['/svatben-konfigurator','dialog[open]',tap('[data-callback]')],
  ['/svatben-konfigurator','#wedStudioForm',step(0)],['/svatben-konfigurator','#wedStudioForm',step(1)],['/svatben-konfigurator','#wedStudioForm',step(3)]
 ],async([where,inside,act])=>{
  const errors=[],g=await browser.guest({errors}),still=()=>g.page.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'||a.effect?.getTiming().iterations===Infinity),{timeout:patience});
  await g.open(where);await act?.(g);await still();
  const fields=await g.page.evaluate(inside=>[...document.querySelectorAll(`${inside} :is(input,textarea)`)].filter(e=>/^(text|tel|email|number|search|textarea)$/.test(e.type)&&e.checkVisibility()&&!e.closest('[inert],[aria-hidden=true]')&&!e.readOnly&&e.offsetWidth>20).map((e,i)=>{e.dataset.probe=i;return {name:e.name||e.type,type:e.type,max:+e.max||99}}),inside);
  assert.ok(fields.length,'nothing to fill in on '+where);
  for(const [i,f] of fields.entries()){
   // Two digits where the first one alone would be too few guests.
   const text=f.type==='number'?(f.max>=25?'25':f.max>=12?'12':'2'):f.name==='phone'?words.tel:words[f.type],field=`[data-probe="${i}"]`;
   await g.tap(field);await g.page.$eval(field,e=>e.select());await g.page.keyboard.type(text,{delay:15});
   assert.deepEqual(await g.page.evaluate(s=>[document.activeElement===document.querySelector(s),document.querySelector(s)?.value],field),[true,text],where+' '+f.name);typed++
  }
  assert.deepEqual(errors,[]);await g.close()
 });
 assert.ok(typed>25,typed+' fields')
});

test('a date typed on the keyboard stays as it was typed',{skip},async()=>{
 // Two digits for the day, and the first one alone is a day too, before the first possible one.
 const month=inDays(40).slice(0,7),tap=s=>g=>g.tap(s);
 await all([
  ['/book','#stay',['start','end']],
  ['/book','dialog[open]',['from','to'],async g=>{await g.fill({adults:6},'#stay');await g.press('Поискай предложение','#stay')}],
  ['/restaurant','dialog[open]',['day'],tap('.rgPanel:not([hidden]) [data-table]')],
  ['/events?for=party','dialog[open]',['day'],tap('.rgPanel:not([hidden]) [data-inquire]')],
  ['/winery','dialog[open]',['day'],tap('[data-tasting=tasting]')],['/svatben-konfigurator','#wedStudioForm',['wdDate']]
 ],async([where,inside,names,act])=>{
  const g=await browser.guest({shape:'computer'});
  // Some browsers want the day first and some the month: ask a field of no form.
  await g.page.setContent('<input type="date">');await g.page.focus('input');await g.page.keyboard.type('01022027');
  const monthFirst=await g.page.$eval('input',e=>e.value)==='2027-01-02';
  const typed=async(name,day)=>{
   const field=`${inside} [name="${name}"]`,[y,m,d]=day.split('-');
   await g.page.waitForSelector(field,{visible:true,timeout:patience});await g.page.focus(field);
   await g.page.keyboard.type((monthFirst?m+d:d+m)+y,{delay:15});return g.page.$eval(field,e=>e.value)
  };
  await g.open(where);await act?.(g);
  const days=[month+'-19',month+'-21'];
  for(const [i,name] of names.entries())assert.equal(await typed(name,days[i]),days[i],where+' '+name);
  if(names.length===2){
   // Both are still there, and a later arrival takes the departure with it.
   const both=()=>g.page.evaluate((inside,names)=>names.map(n=>document.querySelector(`${inside} [name="${n}"]`).value),inside,names);
   assert.deepEqual(await both(),days);await typed(names[0],month+'-25');assert.deepEqual(await both(),[month+'-25',month+'-26'])
  }
  assert.deepEqual(g.errors,[]);await g.close()
 })
});

test('every page in English and Romanian speaks only that language',{skip},async()=>{
 // The language menu, the company and an authority keep their own names.
 const own=s=>s.replace(/Български|„?“?Света гора-Велико Търново[“”]? ООД|КЗЛД/g,'');
 await all(['en','ro'].flatMap(lang=>addresses.map(where=>[lang,where])),async([lang,where])=>{
  const errors=[],g=await browser.guest({errors,speaks:speakers[lang]}),at=lang+' '+where;
  await g.open(where+'?lang='+lang);
  const {left,links,htmlLang,names:labels}=await g.page.evaluate(()=>{
   document.querySelectorAll('details').forEach(d=>{d.open=true});
   const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),left=[];
   while(w.nextNode()){const n=w.currentNode;if(/[А-Яа-я]/.test(n.data)&&!n.parentElement.closest('script,style,[lang=bg]'))left.push(n.data.trim())}
   return {left,htmlLang:document.documentElement.lang,
    links:[...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute('href')).filter(h=>!/^\/(media|api)\//.test(h)),
    names:[...document.querySelectorAll('[aria-label],[alt],[placeholder],[title]')].flatMap(e=>['aria-label','alt','placeholder','title'].map(a=>e.getAttribute(a)||'')).filter(s=>/[А-Яа-я]/.test(s))}
  });
  assert.equal(htmlLang,lang,at);
  assert.deepEqual([...left,...labels].filter(s=>/[А-Яа-я]/.test(own(s))),[],at);
  assert.deepEqual(links.filter(h=>!h.includes('lang='+lang)),[],at);
  assert.equal(await g.page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,at);
  assert.deepEqual(errors,[],at);await g.close()
 })
});

test('a first visit opens in the guest’s language, and the choice is kept',{skip},async()=>{
 const first=async(options,at='/hotel?utm_source=x#compare')=>{const g=await browser.guest(options);await g.open(at);const u=new URL(g.page.url());return {g,lang:await g.page.evaluate(()=>document.documentElement.lang),u}};
 const cases=[[{speaks:'bg-BG'},'bg'],[{speaks:'en-GB,en',zone:'Europe/London'},'en'],[{speaks:'de-DE,de',zone:'Europe/Berlin'},'en'],[{speaks:'ro-RO'},'ro'],[{speaks:'en-US',zone:'Europe/Bucharest'},'ro'],
  // Many phones in Bulgaria are set to English.
  [{speaks:'en-US',zone:'Europe/Sofia'},'bg'],[{speaks:'de-DE,bg',zone:'Europe/Berlin'},'bg']];
 for(const [options,want] of cases){
  const {g,lang,u}=await first(options);
  assert.equal(lang,want,JSON.stringify(options));
  assert.deepEqual([u.pathname,u.searchParams.get('utm_source'),u.hash],['/hotel','x','#compare']);
  await g.close()
 }
 // Chosen by hand, it stays: on the next page, after coming back, and in the address.
 const {g}=await first({speaks:'en-GB',zone:'Europe/London'});
 await g.tap('#langBtn');await g.tap('[data-lang="0"]');
 assert.equal(await g.page.evaluate(()=>document.documentElement.lang+new URL(location).searchParams.get('lang')),'bgbg');
 await g.open('/winery');assert.equal(await g.page.evaluate(()=>document.documentElement.lang),'bg');
 await g.close()
});

test('the language can be changed in the middle of everything',{skip},async()=>{
 const errors=[],g=await browser.guest({errors});
 await g.open('/svatben-konfigurator?utm_campaign=svatbi');
 await g.fill({wdDate:inDays(200),standard:72},'#wedStudioForm');const sum=()=>g.text('[data-wed-total]');const before=await sum();
 await g.tap('#langBtn');await g.tap('[data-lang="1"]');
 assert.deepEqual(await g.page.$eval('#wedStudioForm',f=>[f.elements.wdDate.value,f.elements.standard.value]),[inDays(200),'72']);
 assert.equal((await sum()).replace(/\D/g,''),before.replace(/\D/g,''));
 assert.match(await g.page.evaluate(()=>location.search),/utm_campaign=svatbi&lang=en/);
 assert.match(await g.page.title(),/Wedding planner/);
 await g.open('/hotel');
 await g.page.evaluate(()=>{document.querySelectorAll('[data-suite]')[2].click()});
 await g.tap('#langBtn');await g.tap('[data-lang="2"]');
 assert.equal(await g.page.$eval('.suite.picked h3',e=>e.innerText.trim()),'Apartament cu balcon');
 assert.deepEqual(errors,[]);await g.close()
});

test('by keyboard alone: past the header, through the menu, in and out of a form',{skip},async()=>{
 const errors=[],g=await browser.guest({shape:'computer',errors}),key=(k,o)=>g.page.keyboard.press(k,o),on=()=>g.page.evaluate(()=>{const a=document.activeElement;return a.id||a.className||a.textContent.trim()});
 await g.open('/restaurant');
 await key('Tab');assert.equal(await on(),'accessSkip');
 const shown=await g.page.$eval('.accessSkip',e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.width>20});assert.ok(shown,'the skip link can be seen');
 await key('Enter');assert.equal(await on(),'maincontent');
 // Language menu and drawer: Escape closes and gives the place back.
 await g.page.focus('#langBtn');await key('Enter');assert.equal(await g.page.$eval('#langMenu',e=>e.hidden),false);
 await key('Escape');assert.deepEqual([await g.page.$eval('#langMenu',e=>e.hidden),await on()],[true,'langBtn']);
 await g.page.focus('#navButton');await key('Enter');assert.equal(await g.page.$eval('#drawer',e=>e.hidden),false);
 await key('Escape');assert.deepEqual([await g.page.$eval('#drawer',e=>e.hidden),await on()],[true,'navButton']);
 // A form: the focus goes in, stays in, and comes back to the button.
 await g.page.focus('.navright [data-table]');await key('Enter');await g.page.waitForSelector('dialog[open] #tableForm');
 for(let i=0;i<30;i++){await key('Tab');assert.ok(await g.page.evaluate(()=>!document.activeElement||document.activeElement===document.body||!!document.activeElement.closest('dialog')),'the focus left the form')}
 await key('Escape');await g.page.waitForFunction(()=>!document.querySelector('dialog[open]'));
 assert.ok(await g.page.evaluate(()=>document.activeElement.matches('.navright [data-table]')));
 // Every stop on the page can be seen when the focus is on it.
 await g.page.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});
 const unseen=[];
 for(let i=0;i<40;i++){
  await key('Tab');
  const bad=await g.page.evaluate(()=>{const a=document.activeElement;if(!a||a===document.body)return;const s=getComputedStyle(a),r=a.getBoundingClientRect();if(s.outlineStyle==='none'&&s.boxShadow==='none'||!r.width)return a.outerHTML.slice(0,100)});
  if(bad)unseen.push(bad)
 }
 assert.deepEqual([...new Set(unseen)],[]);
 assert.deepEqual(errors,[]);await g.close()
});

test('a phone without 3D graphics gets the same page, and no dead button',{skip},async()=>{
 const without=async(shape='phone')=>{const errors=[],g=await browser.guest({shape,errors});await g.page.evaluateOnNewDocument(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...o){return /webgl|webgpu/.test(kind)?null:get.call(this,kind,...o)}});return {g,errors}};
 const painted=selector=>g=>g.page.waitForFunction(s=>{const c=document.querySelector(s);if(!c?.width)return false;const p=document.createElement('canvas');p.width=p.height=24;const x=p.getContext('2d');x.drawImage(c,0,0,24,24);return x.getImageData(0,0,24,24).data.some((v,i)=>i%4===3&&v>0)},{timeout:patience},selector);
 await all([['/','.orbit canvas'],['/winery','.wineObject canvas'],['/hotel/deluxe','.roomObject canvas'],['/svatben-konfigurator','.ringsObject canvas']],async([where,canvas])=>{
  const {g,errors}=await without();await g.open(where);
  if(where!=='/')await g.page.evaluate(s=>document.querySelector(s).closest('.turntable').scrollIntoView({block:'center'}),canvas);
  await painted(canvas)(g);assert.deepEqual(errors,[],where);await g.close()
 });
 // And if even the program for the models does not arrive: a photograph.
 const errors=[],g=await browser.guest({errors,instead:{'/assets/atelier':()=>'cut'}});
 await g.open('/winery');await g.page.waitForFunction(()=>document.querySelector('.wineCover.photoOnly'),{timeout:patience});
 await g.open('/hotel/deluxe');await g.page.evaluate(()=>document.querySelector('#layout').scrollIntoView());await g.page.waitForFunction(()=>document.querySelector('#layout').hidden,{timeout:patience});
 assert.equal(await g.page.$$eval('a[href="#layout"]',a=>a.filter(x=>x.checkVisibility()).length),0);
 await g.close();assert.deepEqual(errors.filter(e=>!/dynamically imported/.test(e)),[])
});

test('on a slow connection the 4 MB model waits until the guest asks for it',{skip},async()=>{
 const errors=[],g=await browser.guest({errors,slow:true}),loaded=[];
 g.page.on('request',q=>{if(/tour-parts|\.bin|visit-/.test(q.url()))loaded.push(q.url())});
 await g.open('/');await pause(2500);assert.deepEqual(loaded,[]);
 // The page is complete without it, and the tour starts at the first tap.
 assert.equal(await g.page.$eval('#journey',e=>e.classList.contains('tourIdle')),true);
 await g.tap('#begin');await g.page.waitForFunction(()=>!document.querySelector('.tourIdle')&&scrollY>40,{timeout:patience});
 assert.ok(loaded.length);assert.deepEqual(errors,[]);await g.close()
});

test('a guest who switched animations off sees none',{skip},async()=>{
 await all(['/','/hotel','/restaurant','/events','/winery','/gallery'],async where=>{
  const errors=[],g=await browser.guest({errors});
  await g.page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await g.open(where);await pause(700);
  const moving=await g.page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&(a.effect.getComputedTiming().duration>60)).map(a=>(a.animationName||a.transitionProperty)+' '+a.effect.target?.className));
  assert.deepEqual(moving,[],where);
  // What fades in while scrolling is simply there.
  assert.deepEqual(await g.page.$$eval('.reveal',a=>a.filter(e=>{e.scrollIntoView();return false}).length),0);
  await pause(250);
  assert.ok(await g.page.evaluate(()=>[...document.querySelectorAll('.reveal')].filter(e=>{const r=e.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}).every(e=>+getComputedStyle(e).opacity>.98)),where);
  assert.deepEqual(errors,[],where);await g.close()
 })
});

test('the bottle from Yalovo: turn it, look closer, and back',{skip},async()=>{
 const errors=[],g=await browser.guest({errors});
 await g.open('/winery');await g.page.waitForSelector('.wineObject.polished',{timeout:patience});
 await g.tap('.wineObject .objectSize');await g.page.waitForSelector('.studyLightbox[open]');
 const pressed=()=>g.page.$$eval('.closeViews button',b=>b.map(x=>x.getAttribute('aria-pressed')).indexOf('true'));
 assert.deepEqual(await g.page.$$eval('.closeViews button',b=>b.map(x=>x.innerText)),['Общо','Етикет','Печат','Чаша']);
 for(const i of [1,2,3,0]){await g.tap(`.closeViews button:nth-child(${i+1})`);assert.equal(await pressed(),i);assert.equal(await g.page.$eval('.studyLightbox .wineObject',e=>e.dataset.lens),String(i))}
 await g.tap('.studyLightbox .shut');await g.page.waitForFunction(()=>!document.querySelector('.studyLightbox'));
 assert.deepEqual(await g.page.evaluate(()=>[document.activeElement.className,document.querySelectorAll('.wineObject').length,document.documentElement.classList.contains('studyOpen')]),['objectSize',1,false]);
 assert.deepEqual(errors,[]);await g.close()
});

test('what the team changes in the editor shows at once; a slip of the finger does not',{skip},async()=>{
 const editor={rooms:[{slug:'standard',price:97},{slug:'standard-city',price:7},{slug:'deluxe',price:161}],
  offers:[{id:'a',tag:{bg:'Май'},title:{bg:'Три нощувки и вечеря',en:'Three nights and dinner'},text:{bg:'Ред първи\nРед втори'},validFrom:inDays(-3),validTo:inDays(3)},{id:'b',title:{bg:'Минала оферта'},validTo:inDays(-1)}],
  events:[{slug:'dzhaz-vecher',title:{bg:'Джаз <b>вечер</b>',en:'Jazz night'},intro:{bg:'Музика на терасата.'},highlights:{bg:['20:00']},priceText:{bg:'25 €'}}],files:{menu:'https://example.com/otherwise.pdf'}};
 const open=async(where,options={})=>{const errors=[],g=await browser.guest({editor,errors,...options});await g.open(where);return {g,errors}};
 {const {g,errors}=await open('/hotel');
  await g.page.waitForFunction(()=>document.querySelector('[data-rate="0"]').textContent==='97');
  const [prices,pdf]=await g.page.evaluate(()=>[[0,1,2].map(i=>document.querySelector(`[data-rate="${i}"]`).textContent),document.querySelector('[data-file]')?.href||'']);
  assert.equal(prices[2],'161');assert.ok(+prices[1]>=30,'7 € is a typing mistake');assert.doesNotMatch(pdf,/example\.com/);
  assert.deepEqual(errors,[]);await g.close()}
 {const {g,errors}=await open('/offers');
  await g.has('Три нощувки и вечеря','[data-offers]');const text=await g.text('[data-offers]');
  assert.doesNotMatch(text,/Минала оферта/);assert.match(text,/Ред първи\nРед втори/);assert.match(text,/Джаз <b>вечер<\/b>/);
  assert.deepEqual(errors,[]);await g.close()}
 // An event published after the last build has its page right away.
 {const {g,errors}=await open('/event/dzhaz-vecher');
  await g.has('Джаз <b>вечер</b>','h1');await g.has('25 €','main');await g.tap('.coverLinks [data-inquire]');await g.page.waitForSelector('dialog[open] #rgRequest');
  assert.deepEqual(errors,[]);await g.close()}
 {const {g,errors}=await open('/event/nyama-takova');await g.has('Няма такава страница','h1');assert.deepEqual(errors,[]);await g.close()}
 // The editor is down: the page keeps the prices it was built with.
 {const {g,errors}=await open('/hotel',{editor:null});await pause(400);assert.match(await g.text('[data-rate="0"]'),/^\d{2,3}$/);assert.deepEqual(errors,[]);await g.close()}
});

const read=f=>JSON.parse(fs.readFileSync(new URL('../src/'+f,import.meta.url)));
const lists={menu:read('menu-full.json'),drinks:read('drinks-full.json'),wines:read('wine-full.json')};
test('the policies: every part is a heading with its lines, each in three languages',()=>{
 for(const part of [...privacy,...cookies]){
  assert.ok(Array.isArray(part)&&part.length>1,String(part).slice(0,80));
  for(const text of part.filter(Boolean))assert.ok(text.split('|').length===3&&text.split('|').every(x=>x.trim().length>3),text.slice(0,80))
 }
});

test('every dish, drink and wine can be told apart in the editor',()=>{
 const ids=Object.entries(lists).flatMap(([list,courses])=>courses.flatMap(([heading,...items])=>items.map(item=>dishId(list,heading,item))));
 assert.equal(ids.length,223);assert.deepEqual(ids.filter((id,i)=>ids.indexOf(id)!==i),[])
});

test('what ran out tonight comes from the staff screen of the table ordering, for dishes, drinks and wines',{skip},async()=>{
 const state=answer=>({'/api/qr/state.php':()=>answer}),tonight={ok:true,open:false,reason:'paused',soldOut:['caprese','homemade-lemonade','petnat']};
 const gone=g=>g.page.$$eval('#plates li',rows=>rows.filter(r=>/В момента няма/.test(r.textContent)).map(r=>r.querySelector('h3').textContent));
 const open=async(where,answer)=>{const errors=[],g=await browser.guest({errors,instead:state(answer)});await g.open(where);return g};
 for(const [where,names] of [['/restaurant/menu',['Капрезе']],['/restaurant/drinks',['Домашна лимонада','Домашна лимонада']],['/restaurant/wine-list',['Пет Нат „Без грим“']]]){
  const g=await open(where,{json:tonight});
  await g.page.waitForFunction(()=>/В момента няма/.test(document.querySelector('#plates').textContent),{timeout:patience});
  assert.deepEqual(await gone(g),names);assert.equal(await g.page.$('.rgAtTable'),null,'ordering is off, so nobody is sent there');
  assert.deepEqual(g.errors,[]);await g.close()}
 // Ordering is on: the way to it, in the guest's language.
 {const g=await open('/restaurant/menu?lang=ro',{json:{...tonight,open:true}});await g.page.waitForSelector('.rgAtTable',{visible:true,timeout:patience});
  assert.deepEqual(await g.page.$eval('.rgAtTable',e=>[e.getAttribute('href'),e.innerText.trim()]),['/menu?lang=en','Sunteți deja la masă? Comandați de pe telefon']);
  assert.deepEqual(await obstacles(g.page),[]);assert.deepEqual(g.errors,[]);await g.close()}
 // No answer, or something else than an answer: the menu as it is.
 for(const answer of ['cut',{status:503,json:{ok:false}},{json:{ok:true,soldOut:null}}]){const g=await open('/restaurant/menu',answer);await pause(300);assert.deepEqual(await gone(g),[]);assert.deepEqual(g.errors,[]);await g.close()}
});

test('the restaurant these days: a weekly menu, a new price, sold out, days off, the garden, taken dates',{skip},async()=>{
 const [salads]=lists.menu,dish=i=>dishId('menu',salads[0],salads[i]),named=i=>salads[i][0].split('|')[0],listed=i=>salads[i][3];
 const week=(from,to)=>({from:inDays(from),to:inDays(to),dishes:[{name:{bg:'Пилешка супа <b>с фиде</b>',en:'Chicken noodle soup'},note:{bg:'Пиле, фиде, магданоз'},price:4.9},{name:{bg:'Мусака'}}]});
 const now={garden:'closed',busy:[inDays(40)],closed:[{from:inDays(-9),to:inDays(-8)},{from:inDays(6),to:inDays(8)},{from:inDays(20),to:''},{from:inDays(5),to:inDays(1)}],week:week(-1,4),
  changes:[{dish:dish(1),price:11.5},{dish:dish(2),price:.9},{dish:dish(3),outUntil:inDays(0)},{dish:dish(4),outUntil:inDays(-1)},{dish:'Няма / такова / 1',price:5},null]};
 const open=async(where,now,options={})=>{const errors=[],g=await browser.guest({editor:{now},errors,...options});await g.open(where);return g};
 const row=(g,name)=>g.page.evaluate(name=>[...document.querySelectorAll('#plates li')].find(li=>li.querySelector('h3').textContent===name).querySelector('.rgPrice').textContent.replace(/\s+/g,' ').trim(),name);
 const done=async g=>{assert.deepEqual(g.errors,[]);await g.close()};
 {const g=await open('/restaurant/menu',now);
  await g.has('Седмично меню','#plates');
  const first=await g.page.$eval('#plates details',d=>({open:d.open,text:d.innerText.replace(/\u00a0/g,' ')}));
  assert.ok(first.open);assert.match(first.text,/Седмично меню\s+до \d+ \p{L}+/u);assert.match(first.text,/Пилешка супа <b>с фиде<\/b>/);assert.match(first.text,/4,90 €/);assert.match(first.text,/Мусака/);
  assert.match(await row(g,named(1)),/^11,50 €/);assert.match(await row(g,named(2)),new RegExp('^'+listed(2)+' €'),'0.90 € is a slip of the finger');
  assert.equal(await row(g,named(3)),listed(3)+' €В момента няма');assert.doesNotMatch(await row(g,named(4)),/няма/);
  await g.page.type('#findPlate','фиде');assert.equal(await g.page.$$eval('#plates li',a=>a.filter(x=>x.checkVisibility()).length),1);
  await g.page.evaluate(()=>document.querySelector('#clearFilter').click());
  assert.deepEqual(await obstacles(g.page),[]);await done(g)}
 {const g=await open('/restaurant/menu?lang=en',now);await g.has('Weekly menu','#plates');const text=await g.text('#plates');assert.match(text,/until \d+ \w+/);assert.match(text,/Chicken noodle soup/);assert.match(text,/Мусака/);await done(g)}
 {const g=await open('/restaurant/menu',{week:week(-9,-1)});await pause(600);assert.doesNotMatch(await g.text('#plates'),/Седмично/);await done(g)}
 {const g=await open('/restaurant',now);
  await g.has('Ресторантът не работи от','#panel-salon .rgToday');assert.equal(await g.page.$eval('#panel-salon .rgToday a',a=>a.getAttribute('href')),'/restaurant/menu');
  await g.tap('#select-garden');await g.has('В момента градината е затворена','#panel-garden .rgToday');assert.deepEqual(await obstacles(g.page),[]);
  await g.tap('#panel-garden [data-table]');await g.page.waitForSelector('dialog[open] #tableForm');
  await g.has('Ще ви предложим маса в ресторанта','#tableNote');
  await g.fill({name:'Мария Тестова',phone:'0888 000 111',consent:true,day:inDays(7)});await g.has('На тази дата ресторантът не работи','#tableNote');
  await g.tap('#tableForm .darkbtn');assert.equal(await g.page.$eval('#tableForm [aria-invalid=true]',e=>e.name),'day');assert.equal(g.posts.length,0);await done(g)}
 {const g=await open('/events',now);await pause(300);await g.tap('.rgPanel:not([hidden]) [data-inquire],.callBar [data-inquire]');await g.page.waitForSelector('dialog[open] #rgRequest');
  await g.fill({day:inDays(39)});assert.doesNotMatch(await g.text('dialog[open] .bookingNote'),/заета/);await g.fill({day:inDays(40)});await g.has('Тази дата вече е заета','dialog[open] .bookingNote');await done(g)}
 {const g=await open('/svatben-konfigurator',now);await pause(300);await g.fill({wdDate:inDays(40)},'#wedStudioForm');await g.has('Тази дата вече е заета','[data-wed-date]');
  await g.fill({wdDate:inDays(41)},'#wedStudioForm');assert.doesNotMatch(await g.text('[data-wed-date]'),/заета/);await done(g)}
});
