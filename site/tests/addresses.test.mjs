// Every address on a real web server with the site's own rules: the pages in
// three languages, old links, files, and what must stay private.
//   node --test site/tests/addresses.test.mjs     (after npm run build)
//
// The same questions to the real site, after a deploy. It only reads pages, and
// it has to run on a computer the hosting lets in (GitHub's are turned away):
//   SITE=https://rayagarden.bg node --test site/tests/addresses.test.mjs
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {startApache,missing,askSite} from './apache.mjs';
import {routes} from '../src/routes.js';
const dist=path.resolve(import.meta.dirname,'../../dist'),real=process.env.SITE,skip=!real&&(missing()||(!fs.existsSync(dist+'/pages')&&'run npm run build first'));
let web;
before(async()=>{if(!skip)web=real?askSite(real):await startApache(dist)});
after(()=>web?.stop());
const pages=Object.entries(routes).filter(([k])=>!['event','missing'].includes(k)).map(([key,[address]])=>({key,address:'/'+address}));
const one=(html,pattern)=>html.match(pattern)?.[1];

test('every page answers in three languages with its own title and links',{skip},async()=>{
 const titles=new Map();
 await Promise.all(pages.flatMap(({key,address})=>['','bg','en','ro'].map(async lang=>{
  const where=address+(lang?'?lang='+lang:''),r=await web.get(where),n=lang||'bg';
  assert.equal(r.status,200,where);
  assert.match(r.headers['content-type'],/text\/html; charset=utf-8/i);
  assert.equal(one(r.text,/<html lang="(\w+)"/),n,where);
  assert.match(r.text,/<h1[ >]/,where+' has no heading');
  assert.doesNotMatch(r.text.replace(/<script[\s\S]*?<\/script>/g,''),/undefined|\[object|NaN/,where);
  const title=one(r.text,/<title[^>]*>([^<]+)</),text=one(r.text,/<meta name="description" content="([^"]+)/);
  assert.ok(title&&text?.length>40,where+' title and description');
  assert.equal(one(r.text,/<link rel="canonical" href="([^"]+)/),'https://rayagarden.bg'+address+'?lang='+n);
  assert.equal(r.text.match(/hreflang=/g).length,4,where);
  if(lang){const k=lang+title;assert.ok(!titles.has(k),where+' shares its title with '+titles.get(k));titles.set(k,where)}
 })))
});

test('a shared link shows its own title, text and picture in its language',{skip},async()=>{
 const locale={bg:'bg_BG',en:'en_US',ro:'ro_RO'},pictures=new Set();
 await Promise.all(pages.filter(p=>p.key!=='missing').flatMap(({key,address})=>['bg','en','ro'].map(async lang=>{
  const where=address+'?lang='+lang,r=await web.get(where,{headers:{'User-Agent':'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'}});
  const og=name=>one(r.text,new RegExp('<meta property="og:'+name+'" content="([^"]*)'));
  assert.equal(og('title'),one(r.text,/<title[^>]*>([^<]+)</),where);
  assert.equal(og('description'),one(r.text,/<meta name="description" content="([^"]+)/),where);
  assert.equal(og('url'),'https://rayagarden.bg'+where.replace('&','&amp;'),where);
  assert.equal(og('locale'),locale[lang],where);
  pictures.add(og('image'))
 })));
 for(const u of pictures){
  assert.match(u,/^https:\/\/rayagarden\.bg\/media\/[\w-]+\.jpg$/);
  const r=await web.get(u.replace('https://rayagarden.bg',''));
  assert.equal(r.status,200,u);assert.equal(r.headers['content-type'],'image/jpeg');assert.ok(r.raw.length<400000,u+' is too heavy for a share card')
 }
});

test('the addresses of the design preview lead to the same pages',{skip},async()=>{
 // All 25, with the slash at the end that the preview used.
 const list=['/','/book/','/contact/','/cookies/','/drinks/','/event/nova-godina-2027/','/events/','/events/conference/','/events/firmena-vecherya/','/explore/','/gallery/','/garden/','/hotel/','/hotel/standard/','/hotel/standard-city/','/hotel/deluxe/','/offers/','/park/','/privacy-policy/','/restaurant/','/svatben-konfigurator/','/visit/','/wine-list/','/winery/'];
 for(const address of list){
  let r=await web.get(address),hops=0;
  while(r.status===301&&hops++<2)r=await web.get(r.headers.location.replace('https://rayagarden.bg','').replace(/#.*/,''));
  assert.equal(r.status,200,address);assert.ok(hops<=1,address+' takes '+hops+' redirects')
 }
 // /menu stays what it is today: the ordering page behind the QR codes.
 const menu=await web.get('/menu/?t=5');
 assert.equal(menu.status,200);assert.match(menu.text,/assets\/menu-/)
});

test('old links redirect once, to a page that exists, and keep the campaign',{skip},async()=>{
 const moved={
  '/restorant-veliko-tarnovo/':'/restaurant','/m-restaurant':'/restaurant','/restorant-za-svatba/':'/events','/vinarna':'/winery','/m-winery':'/winery','/project/winery/':'/winery',
  '/surroundings/':'/park','/m-surroundings':'/park','/project/park':'/park','/lake/':'/park','/m-lake':'/park','/project/lake':'/park','/m-hotel':'/hotel','/hotel-arbanasi/':'/hotel',
  '/project/double-room/':'/hotel/standard','/project/apartment':'/hotel/deluxe','/reservation/':'/book','/mobile-home':'/','/parallaxiiii/':'/','/year-2024':'/','/garden':'/restaurant#garden',
  '/%D0%BE%D1%84%D0%B5%D1%80%D1%82%D0%B8/':'/offers','/%d0%bd%d0%be%d0%b2%d0%b0-%d0%b3%d0%be%d0%b4%d0%b8%d0%bd%d0%b0-2023/':'/offers','/hotel/':'/hotel','/index.html':'/',
  '/team-building/?utm_source=facebook&utm_campaign=x':'/events?for=corporate&utm_source=facebook&utm_campaign=x',
  '/vinarna?utm_source=google':'/winery?utm_source=google','/events/?utm_campaign=name-days':'/events?utm_campaign=name-days'
 };
 await Promise.all(Object.entries(moved).map(async([from,to])=>{
  const r=await web.get(from);
  assert.equal(r.status,301,from);assert.equal(r.headers.location,'https://rayagarden.bg'+to,from);
  assert.equal((await web.get(to.replace(/#.*/,''))).status,200,to)
 }))
});

test('one name and HTTPS for everyone',{skip},async()=>{
 const plain=await web.get('/hotel?lang=en',{insecure:true});
 assert.equal(plain.status,301);assert.equal(plain.headers.location,'https://rayagarden.bg/hotel?lang=en');
 const www=await web.get('/restaurant?utm_source=a',{host:'www.rayagarden.bg'});
 assert.equal(www.status,301);assert.equal(www.headers.location,'https://rayagarden.bg/restaurant?utm_source=a')
});

test('a wrong address answers 404 with a helpful page',{skip},async()=>{
 for(const address of ['/nyama-takava','/hotel/nyama','/restaurant/menu/x','/wp-login.php','/media/nope.webp']){
  const r=await web.get(address);
  assert.equal(r.status,404,address);assert.match(r.text,/Няма такава страница/,address);assert.match(r.text,/noindex/)
 }
 // An event the last build did not know: the page opens and asks the editor.
 assert.equal((await web.get('/event/koncert-v-gradinata')).status,200)
});

test('files for Meta and the ordering system stay as they are',{skip},async()=>{
 const picture=fs.readdirSync(path.resolve(dist,'../public/ad-creatives')).find(f=>/\.png$/.test(f));
 const r=await web.get('/ad-creatives/'+encodeURIComponent(picture));
 assert.equal(r.status,200);assert.equal(r.headers['content-type'],'image/png');
 assert.equal((await web.get('/ad-creatives/missing.png')).status,404);
 const door=await web.get('/menu?t=12');
 assert.equal(door.status,301);assert.match(door.headers.location,/\/menu\/\?t=12$/);
 assert.equal((await web.get('/admin/')).status,200)
});

test('nothing private is served',{skip},async()=>{
 for(const address of ['/pages/home.bg.html','/site-build.json','/.htaccess','/.deploy-manifest.json','/api/_lib/mailer.php','/api/_lib/','/media/','/assets/','/pages/','/ad-creatives/']){
  const r=await web.get(address);assert.ok([403,404].includes(r.status),address+' answers '+r.status)
 }
});

test('pages are always fresh, files are kept, text travels compressed',{skip},async()=>{
 const page=await web.get('/hotel',{headers:{'Accept-Encoding':'gzip'}}),html=gunzipSync(page.raw).toString();
 assert.match(page.headers['cache-control'],/no-cache/);assert.equal(page.headers['content-encoding'],'gzip');
 assert.equal(page.headers['x-content-type-options'],'nosniff');
 const files=[...html.matchAll(/(?:src|href)="(\/(?:assets|media)\/[^"]+)"/g)].map(m=>m[1]);
 assert.ok(files.length>5);
 await Promise.all([...new Set(files)].map(async f=>{
  const r=await web.get(f);assert.equal(r.status,200,f);assert.match(r.headers['cache-control'],/immutable/,f);assert.match(f,/-[\w-]{6,}\.\w+$/,f+' has no fingerprint')
 }));
 const script=await web.get(files.find(f=>f.endsWith('.js')),{headers:{'Accept-Encoding':'gzip'}});
 assert.equal(script.headers['content-encoding'],'gzip')
});

test('the sitemap lists live addresses only, and robots.txt points to it',{skip},async()=>{
 const map=await web.get('/sitemap.xml'),list=[...map.text.matchAll(/<loc>([^<]+)</g)].map(m=>m[1].replaceAll('&amp;','&'));
 assert.ok(list.length>=60);assert.equal(new Set(list).size,list.length);
 await Promise.all(list.map(async u=>{
  const r=await web.get(u.replace('https://rayagarden.bg',''));
  assert.equal(r.status,200,u);assert.equal(one(r.text,/<link rel="canonical" href="([^"]+)/),u);assert.doesNotMatch(r.text,/content="noindex/,u)
 }));
 const robots=await web.get('/robots.txt');
 assert.match(robots.text,/Sitemap: https:\/\/rayagarden\.bg\/sitemap\.xml/);assert.doesNotMatch(robots.text,/^Disallow: \/$/m)
});
