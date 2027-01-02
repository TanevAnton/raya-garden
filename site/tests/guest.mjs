// A guest's browser for the tests: an invented phone or computer that reaches
// only the test server. Everybody else's address is refused and written down,
// so a test can say what the page tried to load. Clock is played by a few lines
// that note what it was asked; the ad and statistics services by functions that
// note what they were told.
import fs from 'node:fs';
import {createRequire} from 'node:module';
import puppeteer from 'puppeteer';
const shapes={
 phone:{screen:{width:390,height:844,isMobile:true,hasTouch:true},agent:'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'},
 computer:{screen:{width:1366,height:820},agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'}
};
const clockScript=`window.__clock=[];
window.clockPmsWbeInit=o=>{window.__clock.push(['init',o])};
window.clockPmsWbeShow=o=>{window.__clock.push(['show',o])};
window.clockPmsWbeChangeLanguage=l=>{window.__clock.push(['language',l])};`;
const typesOf={js:'application/javascript',css:'text/css',json:'application/json'};
/** How long to wait for something that has to appear. A limit, not a pause: the
 *  machine that checks a private project on GitHub has two processors and no
 *  graphics card, and a page with 3D can keep it busy for a while. */
export const patience=45000;
const reply=(type,body,status=200)=>({status,contentType:typesOf[type],headers:{'Access-Control-Allow-Origin':'*'},body});

export async function openBrowser(server){
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--ignore-certificate-errors','--disable-gpu']});
 /**
  * shape    phone | computer
  * agree    true, false, or null for a guest who has not answered yet
  * speaks   the browser's languages
  * zone     where the clock of the phone is set
  * slow     a 3G connection, as the browser reports it
  * editor   what the content editor answers; without it the editor is down
  * clock    false: the booking engine does not load
  * server   {'/api/…': (request)=>answer} instead of the real one
  */
 return {browser,close:()=>browser.close(),async guest({shape='phone',agree=false,speaks='bg-BG',zone='Europe/Sofia',slow=false,editor=null,clock=true,instead={},errors=[]}={}){
  const context=await browser.createBrowserContext(),page=await context.newPage(),{screen,agent}=shapes[shape];
  const asked=[],posts=[],counted=[];
  await page.setViewport(screen);
  const cdp=await page.createCDPSession();
  await cdp.send('Emulation.setUserAgentOverride',{userAgent:agent,acceptLanguage:speaks});
  await cdp.send('Emulation.setTimezoneOverride',{timezoneId:zone});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>{errors.push('a browser dialog opened');d.dismiss()});
  await page.setRequestInterception(true);
  page.on('request',q=>{
   const url=q.url();
   if(/^(data|blob):/.test(url)){q.continue();return}
   if(url.startsWith(server.origin)){
    const where=url.slice(server.origin.length);
    // Our own count of visits is not something the guest sends.
    if(q.method()==='POST')(where==='/api/count.php'?counted:posts).push({where,body:q.postData()});
    const other=Object.keys(instead).find(k=>where.startsWith(k));
    if(!other){q.continue();return}
    const a=instead[other]({where,method:q.method(),body:q.postData()});
    a==='cut'?q.abort('connectionreset'):a?q.respond(reply('json',JSON.stringify(a.json??{}),a.status)):q.continue();return
   }
   asked.push(url);
   if(editor&&url.includes('.sanity.io/'))q.respond(reply('json',JSON.stringify({result:editor})));
   else if(clock&&url.endsWith('clock-pms-wbe-integration.js'))q.respond(reply('js',clockScript));
   else if(clock&&/clock-software\.com.*\.css$/.test(url))q.respond(reply('css',''));
   else q.abort()
  });
  await page.evaluateOnNewDocument((agree,slow)=>{
   Object.defineProperty(Navigator.prototype,'connection',{get:()=>({effectiveType:slow?'3g':'4g',saveData:false})});
   if(agree!==null&&!localStorage.getItem('raya.consent'))localStorage.setItem('raya.consent',JSON.stringify({yes:agree,at:Date.now()}));
   const said=window.__said=[];
   for(const who of ['fbq','gtag','oaiq'])window[who]=(...a)=>{said.push([who,...a])};
   // tel:, mailto: and viber: would leave the page for a program this computer does not have.
   addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a&&(window.__stay||!/^(https?:|\/|#)/.test(a.getAttribute('href'))))e.preventDefault()})
  },agree,slow);
  const g={page,context,asked,posts,counted,errors,
   open:async(address,ready=true)=>{await page.goto(server.origin+address,{waitUntil:'load',timeout:patience});if(ready)await page.waitForFunction(()=>document.documentElement.dataset.ready==='',{timeout:patience})},
   /** What the services were told, without their set-up lines. */
   said:(who='fbq')=>page.evaluate(who=>window.__said.filter(x=>x[0]===who&&!['init','js','config'].includes(x[1])).map(x=>x.slice(1)),who),
   forget:()=>page.evaluate(()=>{window.__said.length=0}),
   clock:()=>page.evaluate(()=>window.__clock||[]),
   /** Clicks as a finger would, after bringing it into view. */
   tap:async selector=>{
    const el=typeof selector==='string'?await page.waitForSelector(selector,{visible:true,timeout:patience}):selector;
    await el.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await el.click()
   },
   /** Two quick presses of the same button, as some people do out of habit. */
   twice:async selector=>{const el=await page.waitForSelector(selector,{visible:true,timeout:patience});await el.click();await el.click()},
   /** One step forward in the wedding calculator. A second press within 0.4 s is taken for a double click, so wait as somebody who reads would. */
   onward:async()=>{
    const to=1+Number(await page.$eval('.wdStudio',e=>e.dataset.step));await g.tap('[data-wed-next]');
    await page.waitForFunction(n=>document.querySelector('.wdStudio').dataset.step===String(n),{timeout:patience},to);await new Promise(r=>setTimeout(r,450))
   },
   /** The button or link that says this, among those on show. */
   press:async(words,inside='body')=>{
    const found=await page.waitForFunction((words,inside)=>[...document.querySelectorAll(inside+' button,'+inside+' a')].find(b=>b.checkVisibility()&&!b.closest('[inert]')&&b.innerText.replace(/\s+/g,' ').trim().toLowerCase().startsWith(words.toLowerCase())),{timeout:patience},words,inside).catch(()=>{throw Error('no button "'+words+'" in '+inside)});
    await g.tap(found.asElement())
   },
   /** Fields by name. true ticks a box. */
   fill:async(fields,inside='dialog[open]')=>{for(const [name,value] of Object.entries(fields))await page.evaluate((s,value)=>{
     const el=document.querySelector(s);if(!el)throw Error('no field '+s);
     if(el.type==='checkbox'||el.type==='radio'){if(el.checked!==value&&value!==false||el.checked&&value===false)el.click();return}
     el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))
    },`${inside} [name="${name}"]`,value)},
   text:(selector='body')=>page.$eval(selector,e=>e.innerText.replace(/[\u00a0\u2009\u202f]/g,' ')),
   has:(words,inside='body')=>page.waitForFunction((words,inside)=>document.querySelector(inside)?.innerText.replace(/[\u00a0\u2009\u202f]/g,' ').toLowerCase().includes(words.toLowerCase()),{timeout:patience},words,inside)
    .catch(async()=>{const says=await page.evaluate(s=>document.querySelector(s)?.innerText.replace(/\s+/g,' ').slice(0,400),inside).catch(()=>'');throw Error(`the page never says "${words}"; ${inside} says: ${says}`)}),
   close:()=>context.close()
  };
  return g
 }}
}

const axe=fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'),'utf8');
/** What a blind guest, or one who cannot see well, would stumble over on this
 *  page as it stands: the rules of WCAG 2.2, levels A and AA, checked by axe. */
export async function obstacles(page){
 await page.evaluate(axe);
 const found=await page.evaluate(()=>axe.run(document,{resultTypes:['violations'],runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'],
  rules:{
   // White letters over a photograph: axe sees the paper behind the photograph.
   'color-contrast':{enabled:!document.querySelector('.rgListHero,.cover')},
   // With the menu open the rest of the page is switched off on purpose.
   'landmark-one-main':{enabled:!document.querySelector('.directoryOn')},'page-has-heading-one':{enabled:false}
  }}));
 return found.violations.flatMap(v=>v.nodes.map(n=>v.id+' '+n.target.join(' ')+' '+n.html.slice(0,120)))
}
/** Text that the page squeezes: a paragraph in a column too narrow to read, or
 *  a word of a heading torn in two. */
export const squeezed=page=>page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,p,li')].filter(e=>e.checkVisibility()&&e.innerText.trim()).flatMap(e=>{
 const words=e.innerText.trim().replace(/\s+/g,' '),found=[];
 if(words.length>60&&e.getBoundingClientRect().width<160)found.push('too narrow: '+words.slice(0,50));
 if(/^H/.test(e.tagName)){
  const texts=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),part=document.createRange();
  for(let n;n=texts.nextNode();)for(const m of n.data.matchAll(/[^\s\u00ad-]+/g)){
   part.setStart(n,m.index);part.setEnd(n,m.index+m[0].length);
   if(new Set([...part.getClientRects()].filter(r=>r.width>1).map(r=>Math.round(r.top))).size>1)found.push('torn: '+m[0])
  }
 }
 return found
}));
