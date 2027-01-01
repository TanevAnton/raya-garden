// What Google, Meta and OpenAI Ads are told, and when: the names and figures
// the campaigns are steered by (README-tracking.md). Nobody is really told
// anything here; site/tests/guest.mjs writes it down instead.
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {startApache,missing} from './apache.mjs';
import {openBrowser} from './guest.mjs';
import {inDays,hasPhone} from './php.mjs';
const dist=path.resolve(import.meta.dirname,'../../dist');
const skip=missing()||(!fs.existsSync(dist+'/pages')&&'run `npm run build` first')||false;
let server,browser,data;
before(async()=>{
 if(skip)return;
 data=fs.mkdtempSync(path.join(os.tmpdir(),'raya-track-'));fs.chmodSync(data,0o777);
 server=await startApache(dist,{RAYA_MAIL:'store',RAYA_ENQUIRY_DATA:data});browser=await openBrowser(server)
});
after(async()=>{await browser?.close();await server?.stop();if(data)fs.rmSync(data,{recursive:true,force:true})});
// The server takes ten requests an hour from one connection; each test starts anew.
const emptyList=()=>{for(const f of fs.readdirSync(data))if(f.startsWith('requests.sqlite'))fs.rmSync(path.join(data,f))};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const names=list=>list.map(x=>x[1]),only=(list,name)=>list.filter(x=>x[1]===name);
// By host: the question to the content editor names fields such as facebookUrl.
const services=/^https?:\/\/[^/]*(facebook|google-analytics|googletagmanager|doubleclick|openai)/;
const person={name:'Мария Тестова',phone:'0888 000 111'};
/** Opens, does, returns what Meta was told since. */
async function visit(address,act,options={}){
 const errors=[],g=await browser.guest({agree:true,errors,...options});
 try{await g.open(address);await g.forget();await act(g);await pause(60);const said=await g.said();assert.deepEqual(errors,[],address);return said}
 finally{await g.close()}
}

test('nothing is measured before the guest agrees, or after a no',{skip},async()=>{
 const errors=[],g=await browser.guest({agree:null,errors});
 await g.open('/events');
 const tapAll=async()=>{await g.page.evaluate(()=>{window.__stay=true});await g.tap('.callBar a[href^="tel:"]');await g.tap('.callBar a[href^="viber:"]');await g.page.evaluate(()=>document.querySelector('a[href^="/book"]').click())};
 await g.has('Бисквитки за статистика и реклама');await tapAll();
 assert.deepEqual(await g.said(),[]);assert.deepEqual(await g.said('gtag'),[]);assert.deepEqual(await g.said('oaiq'),[]);
 assert.ok(!g.asked.some(u=>services.test(u)),'loaded before consent: '+g.asked.filter(u=>services.test(u)));
 // No: still nothing, and the question does not come back.
 await g.press('Отказвам');await tapAll();await pause(120);
 assert.deepEqual(await g.said(),[]);
 await g.open('/hotel');assert.ok(!await g.page.$('.consentBar'));await pause(150);
 assert.deepEqual(await g.said(),[]);assert.ok(!g.asked.some(u=>services.test(u)));
 // A change of mind, from the foot of the page: measured from that moment on.
 await g.tap('footer [data-cookies]');await g.press('Приемам');await pause(150);
 assert.deepEqual(names(await g.said()),['PageView','ViewContent']);
 assert.ok(g.asked.some(u=>/connect\.facebook\.net/.test(u)));
 // Google hears the yes in so many words, and before anything else.
 const toGoogle=await g.page.evaluate(()=>window.__said.filter(x=>x[0]==='gtag').map(x=>x.slice(1))),all=say=>({ad_storage:say,ad_user_data:say,ad_personalization:say,analytics_storage:say});
 assert.deepEqual(toGoogle.slice(0,2),[['consent','default',all('denied')],['consent','update',all('granted')]]);assert.equal(toGoogle[2][0],'js');
 await g.open('/restaurant');await pause(150);
 assert.deepEqual(names(await g.said()),['PageView','ViewContent']);
 // And back again: the page starts over without any of it.
 await g.page.evaluate(()=>{document.cookie='_fbp=fb.1.2.3; path=/';document.cookie='_ga=GA1; path=/'});
 await g.tap('footer [data-cookies]');
 await Promise.all([g.page.waitForNavigation({waitUntil:'load'}),g.press('Отказвам')]);await pause(200);
 assert.deepEqual(await g.said(),[]);assert.equal(await g.page.evaluate(()=>document.cookie),'');
 assert.deepEqual(errors,[]);await g.close()
});

test('the map on the contact page: Google hears of a guest only when they ask for it, or have accepted cookies',{skip},async()=>{
 const maps=g=>g.asked.filter(u=>/google\.[a-z]+\/maps/.test(u)),errors=[],near=g=>g.page.evaluate(()=>document.querySelector('#map').scrollIntoView({block:'center',behavior:'instant'}));
 const frame=g=>g.page.evaluate(()=>{const f=document.querySelector('#map iframe');return f&&[f.src,f.title,document.querySelector('.rgMapAsk').hidden,document.activeElement===f]});
 // No cookies: a picture and a button, whatever the guest scrolls past.
 {const g=await browser.guest({agree:false,errors});await g.open('/contact');await near(g);await pause(300);
  assert.deepEqual(maps(g),[]);assert.equal(await frame(g),null);await g.has('Картата е на Google и може да използва бисквитки.');
  await g.press('Покажи картата');const [src,title,hidden,focused]=await frame(g);
  assert.match(src,/^https:\/\/www\.google\.com\/maps\/embed\?pb=.*!1sbg!2sbg/);assert.equal(title,'Карта: Park Hotel RAYA Garden, Велико Търново');assert.ok(hidden&&focused);
  await pause(200);assert.equal(maps(g).length,1);
  await g.tap('#langBtn');await g.press('English');await g.page.waitForFunction(()=>document.querySelector('#map iframe').src.includes('!1sen!2sbg'),{timeout:10000});
  assert.match((await frame(g))[1],/Veliko Tarnovo$/);assert.deepEqual(g.asked.filter(u=>services.test(u)),[]);await g.close()}
 // Accepted: it comes by itself, but not before it is nearly in view, and not on a slow connection.
 {const g=await browser.guest({agree:true,errors});await g.open('/contact');await pause(200);assert.deepEqual(maps(g),[]);
  await near(g);await g.page.waitForSelector('#map iframe',{timeout:10000});await pause(200);assert.equal(maps(g).length,1);assert.equal((await frame(g))[3],false);await g.close()}
 {const g=await browser.guest({agree:true,slow:true,errors});await g.open('/contact');await near(g);await pause(300);assert.deepEqual(maps(g),[]);await g.close()}
 assert.deepEqual(errors,[])
});

test('each page is reported once, with what it is about',{skip},async()=>{
 const expected={
  '/':null,'/events':null,'/winery':null,'/contact':null,'/book':null,'/svatben-konfigurator':null,
  '/hotel':['hotel_room','hotel'],'/hotel/deluxe':['hotel_room','deluxe'],'/restaurant':['restaurant','restaurant'],
  '/events/firmena-vecherya':['event','firmena-vecherya'],'/event/nova-godina-2027':['event','nova-godina-2027']
 };
 await Promise.all(Object.entries(expected).map(async([address,content])=>{
  const g=await browser.guest({agree:true});
  await g.open(address+'?utm_source=facebook');await pause(120);
  const meta=await g.said(),google=await g.said('gtag'),chat=await g.said('oaiq');
  assert.equal(only(meta,'PageView').length,1,address);
  const seen=only(meta,'ViewContent');
  assert.equal(seen.length,content?1:0,address+' ViewContent');
  if(content){const p=seen[0][2];assert.equal(p.content_type,content[0]);assert.deepEqual(p.content_ids,[content[1]]);assert.ok(p.content_name);assert.equal(p.lang,'bg')}
  const view=only(google,'page_view');
  assert.equal(view.length,1,address);assert.equal(view[0][2].page_path,address);assert.match(view[0][2].page_title,/RAYA Garden/i);
  assert.equal(chat.length,1);assert.equal(chat[0][1],'page_viewed');assert.equal(chat[0][2].contents[0].id,address);
  await g.close()
 }))
});

test('a tap on a phone number, Viber, e-mail or “book”',{skip},async()=>{
 const tel='a[href^="tel:"]',mail='a[href^="mailto:"]',viber='a[href^="viber:"]';
 const click=s=>g=>g.page.evaluate(s=>{const a=[...document.querySelectorAll(s)].find(e=>e.checkVisibility())||document.querySelector(s);a.click()},s);
 const cases=[
  // address, what is tapped, how, category, EventEnquiry (undefined = none, {} = without a type)
  ['/contact',tel,'phone',undefined],['/contact',mail,'email',undefined],['/',tel,'phone',undefined],['/winery',tel,'phone',undefined],['/park',tel,'phone',undefined],
  ['/hotel',tel,'phone','hotel'],['/hotel/standard',tel,'phone','hotel'],['/restaurant',tel,'phone','restaurant'],['/restaurant/menu',tel,'phone','restaurant'],
  ['/event/nova-godina-2027',tel,'phone','nye'],
  ['/events','.callBar '+tel,'phone','events',{}],['/events','.callBar '+viber,'viber','events',{}],['/events',mail,'email','events',{}],
  ['/events?for=corporate',tel,'phone','events',{event_type:'corporate'}],['/events/firmena-vecherya','.callBar '+tel,'phone','events',{event_type:'corporate'}],
  ['/svatben-konfigurator',tel,'phone','events',{event_type:'wedding'}],['/svatben-konfigurator',mail,'email','events',{event_type:'wedding'}]
 ];
 await Promise.all(cases.map(async([address,what,method,category,enquiry])=>{
  const said=await visit(address,click(what)),where=address+' '+method;
  const contact=only(said,'Contact');
  assert.equal(contact.length,1,where);assert.deepEqual(contact[0][2],{...(category?{content_category:category}:{}),method,lang:'bg'},where);
  assert.match(contact[0][3].eventID,/^[\w-]{10,}$/);
  const own=only(said,'EventEnquiry');
  assert.equal(own.length,enquiry?1:0,where);if(enquiry){assert.equal(own[0][0],'trackCustom');assert.deepEqual(own[0][2],{method,...enquiry},where)}
  const call=only(said,'PhoneClick');
  assert.equal(call.length,method==='phone'?1:0,where);if(call.length)assert.deepEqual(call[0][2],{page:address.split('?')[0]});
  assert.equal(only(said,'Lead').length,0,'a tap is not a Lead')
 }));
 // Three taps are three contacts, but one enquiry and one call.
 const often=await visit('/events',async g=>{for(let i=0;i<3;i++)await click('.callBar '+tel)(g);await click('.callBar '+viber)(g)});
 assert.deepEqual([only(often,'Contact').length,only(often,'EventEnquiry').length,only(often,'PhoneClick').length],[4,1,1])
});

test('the way to a room: “book” and the search',{skip},async()=>{
 const stay=f=>async g=>{await g.page.evaluate(()=>{window.__stay=true});await f(g)};
 for(const [address,selector] of [['/','header a.book'],['/hotel','.roomAction [data-reserve]'],['/events/firmena-vecherya','header a.book']]){
  const said=await visit(address,stay(g=>g.page.evaluate(s=>document.querySelector(s).click(),selector)),{shape:'computer'});
  assert.deepEqual(said.map(x=>x.slice(0,3)),[['trackCustom','BookingIntent',{page:address,source:'button'}]],address+' '+selector)
 }
 // The button under the dates opens Clock: the stronger of the two signals.
 const said=await visit('/book',async g=>{
  await g.page.waitForFunction(()=>window.__clock?.some(x=>x[0]==='init'));
  await g.fill({start:inDays(20),end:inDays(22)},'#stay');await g.tap('#stay .darkbtn');
  assert.deepEqual((await g.clock()).at(-1),['show',{submit:true,arrival:inDays(20),departure:inDays(22),adults:2,bonusCode:null}]);
  assert.equal(only(await g.said('oaiq'),'checkout_started').length,1)
 });
 assert.deepEqual(said.map(x=>x.slice(1,3)),[['BookingIntent',{page:'/book',source:'search'}]]);
 // A direct link to the engine, should an offer carry one.
 const direct=await visit('/offers',stay(g=>g.page.evaluate(()=>{const a=document.createElement('a');a.href='https://sky-eu1.clock-software.com/spa/pms-wbe/#/hotel/15003';document.querySelector('main').append(a);a.click()})));
 assert.deepEqual(direct.map(x=>x.slice(1,3)),[['BookingIntent',{page:'/offers',source:'button'}]])
});

// Every form, filled in and sent. `expect` is what Meta hears after the server
// has confirmed it, in order.
const wish='Моля за тиха маса, тайната дума е чинар';
const forms={
 table:{at:'/restaurant',go:async g=>{await g.tap('.rgPanel:not([hidden]) [data-table]');await g.fill({...person,day:inDays(4),hour:'20:00',guests:4,wish,consent:true})},send:'#tableForm .darkbtn',
  expect:[['Lead',{content_name:'Table request',content_category:'restaurant',lang:'bg'}],['EnquirySubmitted',{source:'table_form'}]]},
 celebration:{at:'/events#party',go:async g=>{await g.tap('.rgPanel:not([hidden]) [data-inquire]');await g.fill({...person,wish,consent:true})},send:'#rgRequest .darkbtn',
  expect:[['Lead',{content_name:'Events enquiry form',content_category:'events',event_type:'birthday',lang:'bg'}],['EventEnquiry',{method:'form',event_type:'birthday'}],['EnquirySubmitted',{source:'events_form',event_type:'private'}]]},
 company:{at:'/events/firmena-vecherya',go:async g=>{await g.tap('.rgPanel:not([hidden]) [data-inquire]');await g.fill({...person,guests:40,wish,consent:true})},send:'#rgRequest .darkbtn',
  expect:[['Lead',{content_name:'Events enquiry form',content_category:'events',event_type:'corporate',lang:'bg'}],['EventEnquiry',{method:'form',event_type:'corporate'}],['EnquirySubmitted',{source:'events_form',event_type:'corporate'}]]},
 wedding:{at:'/svatben-konfigurator',go:async g=>{
   await g.fill({wdDate:inDays(200)},'#wedStudioForm');for(let i=0;i<3;i++){await g.tap('[data-wed-next]');await g.page.waitForFunction(i=>document.querySelector('.wdStudio').dataset.step===String(i),{},i+1)}
   await g.fill({...person,consent:true},'#wedStudioForm')},send:'[data-wed-next]',
  expect:[['Lead',{content_name:'Wedding configurator',content_category:'events',lang:'bg'}],['EventEnquiry',{method:'form',event_type:'wedding'}],['EnquirySubmitted',{source:'configurator_form',event_type:'wedding'}]]},
 callback:{at:'/svatben-konfigurator',go:async g=>{await g.tap('[data-callback]');await g.fill({...person,consent:true})},send:'#callbackForm .darkbtn',
  expect:[['EventEnquiry',{source:'configurator_callback'}],['EnquirySubmitted',{source:'configurator_callback',event_type:'wedding'}]]},
 contact:{at:'/contact',go:async g=>{await g.fill({topic:'hotel',body:wish,...person,consent:true},'#contactForm')},send:'#contactForm .darkbtn',
  expect:[['Lead',{content_name:'Contact form',content_category:'hotel',lang:'bg'}],['EnquirySubmitted',{source:'contact_form'}]]},
 tasting:{at:'/winery',go:async g=>{await g.tap('[data-tasting=tasting]');await g.fill({...person,day:inDays(9),wish,consent:true})},send:'#tastingForm .darkbtn',
  expect:[['Lead',{content_name:'Wine tasting request',lang:'bg'}],['EnquirySubmitted',{source:'tasting_form'}]]},
 group:{at:'/book',go:async g=>{await g.fill({adults:6},'#stay');await g.tap('#stay .darkbtn');await g.fill({...person,wish,consent:true})},send:'#groupForm .darkbtn',
  expect:[['Lead',{content_name:'Group stay request',content_category:'hotel',lang:'bg'}],['EnquirySubmitted',{source:'group_form'}]]}
};
test('a form counts when the server has confirmed it, once, and without a word about the guest',{skip},async()=>{
 emptyList();
 await Promise.all(Object.entries(forms).map(async([name,f],i)=>{
  const g=await browser.guest({agree:true,shape:i%2?'computer':'phone'});
  await g.open(f.at);await g.forget();await f.go(g);
  assert.deepEqual(await g.said(),[],name+': filling in is not sending');
  // Twice in one go, as a hurried thumb does.
  await g.page.evaluate(s=>{const b=document.querySelector(s);b.click();b.click()},f.send);
  await g.has('RG-','dialog[open]');
  const said=await g.said();
  assert.deepEqual(said.map(x=>[x[1],x[2]]),f.expect,name);
  assert.equal(new Set(said.map(x=>x[3].eventID)).size,said.length);
  assert.deepEqual(only(await g.said('gtag'),'generate_lead').map(x=>x[2]),[{form:{celebration:'event',company:'event',group:'stay'}[name]||name}]);
  assert.equal(g.posts.length,1,name+' was sent '+g.posts.length+' times');
  const told=JSON.stringify(await g.page.evaluate(()=>window.__said))+g.asked.join()+await g.page.evaluate(()=>location.href);
  for(const secret of ['Мария','Тестова','чинар',encodeURIComponent('Мария')])assert.ok(!told.includes(secret),name+' tells others '+secret);
  assert.ok(!hasPhone(told),name+' tells others the phone number');
  await g.close()
 }))
});
test('a form that was refused, lost, incomplete or filled in by a robot does not count',{skip},async()=>{
 emptyList();
 const wrong={
  refused:{instead:{'/api/enquiry.php':()=>({status:500,json:{ok:false}})},says:'Заявката не стигна до нас'},
  lost:{instead:{'/api/enquiry.php':()=>'cut'},says:'Заявката не стигна до нас'},
  busy:{instead:{'/api/enquiry.php':()=>({status:429,json:{ok:false}})},says:'Получихме няколко заявки от вас'},
  incomplete:{change:{phone:''}},
  robot:{change:{website:'http://spam.example'},says:'RG-'}
 };
 await Promise.all(Object.entries(wrong).map(async([name,{instead,change={},says}])=>{
  const g=await browser.guest({agree:true,instead});
  await g.open(forms.table.at);await g.forget();await forms.table.go(g);await g.fill(change);
  await g.page.evaluate(s=>document.querySelector(s).click(),forms.table.send);
  says?await g.has(says,'dialog[open]'):await pause(200);
  assert.deepEqual(await g.said(),[],name);await g.close()
 }));
 // Sent again in the same visit: a second Lead, but the enquiry is counted once.
 const g=await browser.guest({agree:true});await g.open('/restaurant');
 for(let i=0;i<2;i++){await forms.table.go(g);await g.tap(forms.table.send);await g.has('RG-','dialog[open]');await g.press('Готово','dialog[open]')}
 const said=await g.said();
 assert.deepEqual([only(said,'Lead').length,only(said,'EnquirySubmitted').length],[2,1]);await g.close()
});

// ── the booking window ──
const inClock={arrival:'2027-02-05',departure:'2027-02-07',roomTypeName:'Double Deluxe',roomCount:2,totalPriceCents:9900,totalPriceCurrency:'EUR',hotelName:'RAYA Garden',stay:'2 nights'};
const callback=(g,...steps)=>g.page.evaluate(steps=>{for(const s of steps)window.clockPmsWbePageViewCallback(s)},steps);
const message=(g,list,origin='https://sky-eu1.clock-software.com')=>g.page.evaluate((list,origin)=>{for(const data of list)window.dispatchEvent(new MessageEvent('message',{data,origin}))},list,origin);
async function atClock(act,{address='/book',...more}={}){
 const copies=[],g=await browser.guest({agree:true,instead:{'/api/meta-capi.php':({body})=>{copies.push(JSON.parse(body));return {json:{ok:true}}}},...more});
 try{await g.open(address);if(!more.keep)await g.forget();await act(g);await pause(150);return {said:await g.said(),google:await g.said('gtag'),copies}}finally{await g.close()}
}
test('every step in the booking window is reported, a booking exactly once',{skip},async()=>{
 const {said,google,copies}=await atClock(async g=>{
  await callback(g,{pageName:'rooms',...inClock},{pageName:'rates',...inClock},{pageName:'extras',...inClock},{pageName:'checkout',...inClock});
  // The same booking by all three ways, and again after a reload of the last step.
  await callback(g,{pageName:'completed',...inClock,bookingNumbers:['77001']});
  await message(g,[{type:'track',id:1,payload:{pageName:'completed',...inClock,bookingNumbers:['77001']}},{type:'windowLocationReplace',id:2,payload:'https://rayagarden.bg/book?clock-pms-wbe=%2Fbooking%2Fcompleted%3FbookingNumber%3D77001'}]);
  await callback(g,{pageName:'completed',...inClock,bookingNumbers:['77001']})
 });
 assert.deepEqual(names(said),['Search','ViewContent','AddToCart','InitiateCheckout','Purchase']);
 assert.equal(said[1][2].content_name,'Double Deluxe');
 assert.deepEqual([said[3][2].value,said[3][2].currency,said[3][2].num_items],[99,'EUR',2],'9900 cents are 99 euro');
 assert.deepEqual([said[4][2].value,said[4][2].currency,said[4][2].content_ids,said[4][3].eventID],[99,'EUR',['77001'],'clock-77001']);
 assert.deepEqual(copies.map(c=>[c.event_name,c.event_id,c.value,c.currency]),[['Purchase','clock-77001',99,'EUR']]);
 const bought=only(google,'purchase');
 assert.ok(bought.length>=1);assert.deepEqual([bought[0][2].transaction_id,bought[0][2].value,bought[0][2].currency],['77001','99','EUR'])
});
test('a booking is noticed even when Clock only sends a message or an address',{skip},async()=>{
 const only_=async(list,more)=>{const r=await atClock(g=>message(g,list),more);return [...only(r.said,'Purchase').map(x=>[x[2].value,x[2].order_id,x[3]?.eventID]),r.copies.length]};
 const checkout={type:'track',id:1,payload:{pageName:'checkout',...inClock}};
 assert.deepEqual(await only_([checkout,{type:'track',id:2,payload:{pageName:'completed',...inClock,bookingNumbers:['77002','77003']}}]),[[99,'77002-77003','clock-77002-77003'],1]);
 assert.deepEqual(await only_([{type:'bookingConfirmed',id:3,payload:{reservation:{reservationNumber:'R5501',status:'confirmed',total:180,currency:'EUR'}}}]),[[180,'R5501','clock-R5501'],1]);
 assert.deepEqual(await only_([checkout,...[2,3].map(id=>({type:'windowLocationReplace',id,payload:'https://rayagarden.bg/book?clock-pms-wbe=%2Fbooking%2Fcompleted%3FbookingNumber%3D55501'}))]),[[99,'55501','clock-55501'],1]);
 // Not a booking: a thank-you without a number, a pending one, the other steps, somebody else's message.
 assert.deepEqual(await only_([{type:'windowLocationReplace',id:1,payload:'https://rayagarden.bg/book?clock-pms-wbe=%2Fthank-you'},{type:'bookingUpdate',id:2,payload:{reservationNumber:'R1',status:'pending',total:99}},{type:'track',id:3,payload:{pageName:'rates'}},{id:5,payload:'a reply',success:true}]),[0]);
 const foreign=await atClock(g=>message(g,[{type:'track',id:2,payload:{pageName:'completed',...inClock,bookingNumbers:['99999']}}],'https://evil.example'));
 assert.equal(foreign.said.length,0);
 // The page was opened on the confirmation itself.
 const opened=await atClock(async()=>{},{address:'/book?lang=bg&clock-pms-wbe=%2Fconfirmation%2F66601',keep:true});
 assert.deepEqual(only(opened.said,'Purchase').map(x=>x[3].eventID),['clock-66601'])
});
test('a checkout left unfinished is reported, a finished or unstarted one is not',{skip},async()=>{
 const left=async steps=>only((await atClock(g=>message(g,steps))).said,'BookingCheckoutAbandon'),end={type:'integrationClose',id:9};
 const at=(pageName,more)=>({type:'track',id:1,payload:{pageName,...inClock,...more}});
 const once=await left([at('checkout'),end,end]);
 assert.equal(once.length,1);assert.deepEqual([once[0][0],once[0][2].value,once[0][2].num_items],['trackCustom',99,2]);assert.match(once[0][3].eventID,/^clock-abandon-/);
 assert.equal((await left([at('rooms'),end])).length,0);
 const offer=await atClock(g=>callback(g,{pageName:'offer',...inClock,offerNumber:55123}));
 assert.deepEqual(offer.said.map(x=>[x[1],x[2].content_ids,x[2].content_category]),[['Lead',['55123'],'hotel']]);
 // A fault in Meta's report must not stop Google's.
 const broken=await atClock(async g=>{await g.page.evaluate(()=>{window.fbq=()=>{throw Error('pixel')}});await callback(g,{pageName:'completed',...inClock,bookingNumbers:['77009']})});
 assert.equal(only(broken.google,'purchase').length,1)
});
