// The wedding offer exists in two files: the page's words in three languages
// (site/src/wedding.json) and the offer the server counts with
// (public/api/wedding-offer.json). They must say the same, and the server
// must count what the offer says.
import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {startPhp,mailStandIn,noPhp,inDays,guest,request} from './php.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const page=read('../src/wedding.json'),offer=read('../../public/api/wedding-offer.json');
const bg=s=>s.split('|')[0],extra=id=>offer.extras.find(e=>e.id===id);

test('the page and the server hold the same offer',()=>{
 const p=offer.package;
 assert.deepEqual([page.version,page.threshold,page.max,page.low*100,page.high*100,page.childPrice*100,page.childMaxAge,page.deadline],
  [offer.version,p.thresholdGuests,p.maxGuests,p.atOrAboveThresholdCents,p.belowThresholdCents,p.childMenuCents,p.childMenuMaxAge,offer.reservationDeadline]);
 assert.deepEqual(page.menus.map(m=>[m.id,bg(m.salad),bg(m.main)]),offer.menus.map(m=>[m.id,...m.courses.map(c=>c.title)]));
 assert.deepEqual(page.extras.map(e=>[e.id,e.unit,e.price*100,e.label]),offer.extras.map(e=>[e.id,e.unit,e.priceCents,[e.label,e.labelEn,e.labelRo].join('|')]));
 assert.deepEqual(page.locations.map(l=>[l.id,l.requires]),extra('ceremony').locations.map(l=>[l.id,l.requires]));
 assert.deepEqual(page.biteIds.map((id,i)=>[id,bg(page.bites[i])]),extra('ceremony').catering.map(c=>[c.id,c.name]));
 assert.deepEqual(page.champagne.map(c=>[c.id,c.price*100]),extra('ceremony').upgrades.map(c=>[c.id,c.priceCents]));
 assert.deepEqual(page.childIds,offer.childMenus.map(c=>c.id));
 assert.deepEqual(page.requests.map(r=>[r.id,r.price&&r.price*100,r.fromPrice&&r.fromPrice*100]),offer.quotationRequests.map(r=>[r.id,r.priceCents??null,r.fromPriceCents??null]));
 assert.deepEqual(page.includes.map(bg),offer.inclusions.map(i=>i.label));
 assert.deepEqual(page.conditions.map(bg),offer.conditions)
});

const skip=noPhp||false;let mail,php;
const plan=(more={})=>({request:request(),lang:'bg',page:'/svatben-konfigurator',elapsed:120,website:'',consent:true,contact:guest,type:'wedding',offerVersion:page.version,
 date:{mode:'date',date:inDays(200)},guests:{standard:80,children:0},menus:{primary:'menu-1'},childMenus:{},dietary:'',extras:{},requests:{},otherWishes:'',...more});
const send=body=>php.call('/api/wedding-enquiry.php',{body});
before(async()=>{if(skip)return;mail=await mailStandIn();php=await startPhp({RAYA_MAIL:'live',RAYA_FORMSPREE_ENDPOINT:mail.url})});
after(async()=>{await php?.stop();await mail?.stop()});
beforeEach(()=>{if(skip)return;mail.taken.length=0;if(fs.existsSync(php.data+'/requests/requests.sqlite'))php.rows('DELETE FROM hits')});

test('the server counts what the offer says',{skip},async()=>{
 const terrace={selected:true,covers:60,location:'terrace',catering:['cat-1','cat-4','cat-7']},two=n=>({'child-1':n-1,'child-2':1});
 for(const [what,more,min,max=min] of [
  ['80 guests',{},8400],['60 guests',{guests:{standard:60,children:0}},6300],['59 guests',{guests:{standard:59,children:0}},6785],
  ['59 and a child: two prices are possible',{guests:{standard:59,children:1},childMenus:{'child-2':1}},59*105+35,59*115+35],
  ['70 and 10 children',{guests:{standard:70,children:10},childMenus:two(10)},7350+350],
  ['a ritual on the terrace',{extras:{ceremony:{...terrace,upgrades:[],upgradeCovers:60}}},8400+60*12+250],
  ['the same with champagne for 40',{extras:{ceremony:{...terrace,upgrades:['moet'],upgradeCovers:40}}},8400+60*12+250+400],
  ['in the garden for two hours',{extras:{ceremony:{...terrace,location:'garden',upgrades:[]},tent:{selected:true,hours:2}}},8400+60*12+400+300],
  ['three more hours',{extras:{overtime:{selected:true,hours:3}}},8400+570],
  ['a cake, flowers and five rooms',{requests:{cake:{selected:true},decoration:{selected:true},accommodation:{selected:true,rooms:5}}},8400+800]
 ]){
  const r=await send(plan(more));
  assert.equal(r.status,200,what+' '+r.text);
  assert.deepEqual(r.json.estimate,{minCents:min*100,maxCents:max*100},what);
  assert.match(r.json.reference,/^RG-WD-\d{8}-[2-9A-HJKMNP-Z]{4}$/)
 }
});

test('the hotel reads the whole plan, the sum is the server’s',{skip},async()=>{
 const r=await send({...plan({guests:{standard:70,children:10},childMenus:{'child-1':9,'child-2':1},dietary:'Двама вегетарианци',otherWishes:'Жива музика до 23 ч.',
  extras:{ceremony:{selected:true,covers:80,location:'terrace',catering:['cat-1','cat-2','cat-3'],upgrades:['moet'],upgradeCovers:70}},requests:{accommodation:{selected:true,rooms:12}}}),total:1,estimate:{minCents:1,maxCents:1}});
 const [m]=mail.taken,[row]=php.rows('SELECT * FROM requests ORDER BY id DESC LIMIT 1');
 const sum='9 610';
 for(const part of ['Мария Тестова','0888 000 111',r.json.reference,'Пиле „Моцарела“','Двама вегетарианци','Жива музика','Moët','Панорамна тераса','стаи: 12',sum])assert.ok(m.summary.replaceAll('\u00a0',' ').includes(part),part+'\n'+m.summary);
 assert.ok(row.title.replaceAll('\u00a0',' ').includes('80 гости, '+sum),row.title);assert.equal(row.type,'wedding');
 assert.ok(m._subject.endsWith(' | Мария Тестова | '+r.json.reference),m._subject);
 assert.match(m.summary,/Имейл: не е оставен\. Обадете се на госта/);
 assert.doesNotMatch(m.summary,/гости: 0|нощувки: 0/)
});

test('without a date, a month will do; a page from before the redesign still works',{skip},async()=>{
 assert.equal((await send(plan({date:{mode:'period',period:'юни 2027'}}))).status,200);
 assert.equal((await send(plan({date:{mode:'period',period:''}}))).status,200);
 const old=plan({contact:{...guest,email:'maria@example.com',message:'Здравейте!'}});delete old.request;delete old.elapsed;delete old.type;delete old.page;
 const r=await send(old);assert.equal(r.status,200,r.text);assert.match(mail.taken.at(-1).summary,/Здравейте!/)
});

test('what the offer does not allow is refused',{skip},async()=>{
 const ritual={selected:true,covers:60,location:'terrace',catering:['cat-1','cat-4','cat-7']};
 for(const [what,more] of [
  ['yesterday',{date:{mode:'date',date:inDays(-1)}}],['no date',{date:{mode:'date',date:''}}],['151 guests',{guests:{standard:150,children:1},childMenus:{'child-1':1}}],
  ['only children',{guests:{standard:0,children:20},childMenus:{'child-1':20}}],['a menu that is not ours',{menus:{primary:'menu-9'}}],
  ['children without a menu',{guests:{standard:70,children:3},childMenus:{'child-1':2}}],['two bites',{extras:{ceremony:{...ritual,catering:['cat-1','cat-2']}}}],
  ['the same bite three times',{extras:{ceremony:{...ritual,catering:['cat-1','cat-1','cat-1']}}}],['more covers than guests',{extras:{ceremony:{...ritual,covers:81}}}],
  ['more glasses than covers',{extras:{ceremony:{...ritual,upgrades:['moet'],upgradeCovers:61}}}],['two champagnes',{extras:{ceremony:{...ritual,upgrades:['moet','cristal'],upgradeCovers:10}}}],
  ['the garden without hours',{extras:{ceremony:{...ritual,location:'garden'}}}],['25 more hours',{extras:{overtime:{selected:true,hours:25}}}],['an extra that is not ours',{extras:{fireworks:{selected:true}}}],
  ['no consent',{consent:false}],['no phone',{contact:{...guest,phone:''}}]
 ]){
  const r=await send(plan(more));
  assert.equal(r.status,422,what+' '+r.text);assert.ok(Object.keys(r.json.fields).length,what)
 }
 assert.equal(mail.taken.length,0)
});
