#!/usr/bin/env node
// Opens every page of a finished build once and saves what it shows into the
// HTML file. Visitors then see the page before any script has run, and so do
// search engines, share previews and the crawlers of the ad networks.
//
//   node site/prerender.mjs [--out=dist]
//
// A page that does not come out right is tried once more and then stops the
// build: the site that is live stays as it is. On the way it notes which texts
// and photographs the pages have, for the content editor (lib/editable.mjs).
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import puppeteer from 'puppeteer';
import {pageList,pageFile} from './lib/pages.mjs';
import {address,langs} from './lib/document.mjs';
import {readPage,editable} from './lib/editable.mjs';
import {digest} from './lib/digest.mjs';
import {sofiaNow} from './src/dates.js';
const option=(name,fallback)=>(process.argv.find(a=>a.startsWith('--'+name+'='))||'').split('=').slice(1).join('=')||fallback;
const out=path.resolve(option('out','dist')),{mode,content,photos,version}=JSON.parse(fs.readFileSync(path.join(out,'site-build.json'),'utf8'));
const demo=mode==='demo',only=option('only',''),found={};
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json'};

// Every address this build answers, and the file behind it.
const jobs=[],files=new Map();
for(const page of pageList(content,mode))for(const lang of page.langs||langs){
 // The empty event page has nothing to save: the browser fills it in.
 if(page.key==='event'&&!page.slug)continue;
 const file=pageFile(page,lang,mode),where=demo?'/'+file:page.key==='missing'?'/404':address(page.key,page.slug)+(lang==='bg'?'':'?lang='+lang);
 files.set(where,file);
 if(!only||file.includes(only))jobs.push({file,where,lang,key:page.key})
}
const server=http.createServer((q,r)=>{
 const file=files.get(q.url)||decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/,'');
 const full=path.join(out,path.normalize(file));
 if(!full.startsWith(out)||!fs.existsSync(full)||fs.statSync(full).isDirectory()){r.writeHead(404).end();return}
 r.writeHead(200,{'Content-Type':types[path.extname(full)]||'application/octet-stream'});
 fs.createReadStream(full).pipe(r)
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-setuid-sandbox']});

async function draw(tab,job){
 const errors=[];
 const note=e=>errors.push(e.message||String(e));
 tab.on('pageerror',note);
 try{
  await tab.goto(origin+job.where,{waitUntil:'domcontentloaded',timeout:30000});
  await tab.waitForFunction('window.__RAYA_READY__===true',{timeout:20000,polling:25});
  const html=await tab.evaluate(()=>document.querySelector('#app').innerHTML);
  if(!demo&&job.lang==='bg')found[job.key]=await tab.evaluate(readPage);
  if(errors.length)throw Error(errors[0]);
  if(html.length<3000||!/<h1[ >]/.test(html))throw Error('the page came out empty');
  return html
 }finally{tab.off('pageerror',note)}
}
const before='<div id="app">',after='</div>\n</body></html>';
function save(file,html){
 const full=path.join(out,file),page=fs.readFileSync(full,'utf8'),a=page.indexOf(before)+before.length,b=page.lastIndexOf(after);
 if(a<before.length||b<a)throw Error(file+': no place for the content');
 fs.writeFileSync(full,page.slice(0,a)+html+page.slice(b))
}
const started=Date.now(),failed=[];let next=0;
await Promise.all(Array.from({length:Math.min(6,jobs.length)},async()=>{
 const tab=await browser.newPage();
 await tab.setViewport({width:1280,height:900});
 await tab.evaluateOnNewDocument(()=>{window.__RAYA_PRERENDER__=true});
 // Only the page and its scripts: no pictures, no fonts, nobody else's servers.
 await tab.setRequestInterception(true);
 tab.on('request',q=>['document','script'].includes(q.resourceType())&&q.url().startsWith(origin)?q.continue():q.abort());
 while(next<jobs.length){
  const job=jobs[next++];
  for(let attempt=1;;attempt++){
   try{save(job.file,await draw(tab,job));break}
   catch(e){if(attempt>1){failed.push(job.file+': '+e.message);break}}
  }
 }
 await tab.close()
}));
await browser.close();server.close();
if(!demo&&!only)fs.copyFileSync(path.join(out,'pages/home.bg.html'),path.join(out,'index.html'));
if(!demo&&!only&&!failed.length){
 const list={digest:digest(content,sofiaNow().date),...editable(found,photos,version)};
 fs.writeFileSync(path.join(out,'editable.json'),JSON.stringify(list));
 console.log(`for the editor: ${new Set(list.pages.flatMap(p=>p.texts.map(x=>x.id))).size} texts, ${new Set(list.pages.flatMap(p=>p.photos.map(x=>x.id))).size} photographs, ${Math.round(JSON.stringify(list).length/1024)} KB`)
}
if(failed.length){console.error('Not saved:\n  '+failed.join('\n  '));process.exit(1)}
console.log(`prerender: ${jobs.length} pages in ${((Date.now()-started)/1000).toFixed(1)} s`);
