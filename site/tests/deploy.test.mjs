// A rehearsal of the launch, of the next deploy and of the way back, against a
// server on this computer. While each one runs, a visitor keeps opening pages
// and fetching everything they name: nothing may be missing at any moment.
//
//   npm run test:deploy            needs `npm run build`, lftp, pyftpdlib, Apache
//   OLD_DIST=…                     the build of the site that is live now; without
//                                  it a small stand-in is used
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {startApache,missing} from './apache.mjs';
const repo=path.resolve(import.meta.dirname,'../..'),dist=repo+'/dist';
const has=(...c)=>spawnSync(c[0],c.slice(1)).status===0;
const skip=missing()||(!fs.existsSync(dist+'/pages/home.bg.html')&&'run `npm run build` first')||(!has('lftp','--version')&&'lftp is not installed')||(!has('python3','-c','import pyftpdlib')&&'pyftpdlib is not installed')||false;
const work=fs.mkdtempSync(path.join(os.tmpdir(),'raya-deploy-')),account=work+'/account',web=account+'/rayagarden.bg';
const port=()=>new Promise(d=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>d(p))})});
let ftp,ftpPort,server,old;

function standIn(){
 const dir=work+'/old',put=(f,s)=>{fs.mkdirSync(path.dirname(dir+'/'+f),{recursive:true});fs.writeFileSync(dir+'/'+f,s)};
 put('index.html','<!doctype html><title>old</title><link rel="stylesheet" href="/assets/index-old.css"><script type="module" src="/assets/index-old.js"></script>');
 put('assets/index-old.js','console.log(1)');put('assets/index-old.css','a{}');put('img/logo.png','png');put('api/old.php','<?php');
 put('.htaccess','RewriteEngine On\nRewriteBase /\nRewriteCond %{REQUEST_FILENAME} !-f\nRewriteCond %{REQUEST_FILENAME} !-d\nRewriteRule ^ /index.html [L]\n');
 return dir
}
const deploy=src=>new Promise(done=>{
 const p=spawn('node',[repo+'/scripts/deploy-ftp.mjs'],{env:{...process.env,SRC:src,FTP_SERVER:'ftp://127.0.0.1:'+ftpPort,FTP_USERNAME:'test',FTP_PASSWORD:'test',FTP_DIR:'rayagarden.bg/',LFTP_EXTRA:'set ftp:ssl-allow no; set ftp:ssl-force false; set ftp:passive-mode on; set net:timeout 10; set net:max-retries 2'}});
 let out='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);p.on('exit',code=>done({code,out}))
});
/** Opens pages until told to stop; returns what was missing, and what the visitor saw. */
function visitor(){
 const problems=[],seen=new Map();let on=true,rounds=0;
 const pages=['/','/hotel','/hotel?lang=en','/events?utm_campaign=name-days','/events/firmena-vecherya','/svatben-konfigurator','/restaurant/menu'];
 const done=(async()=>{
  while(on){
   for(const p of pages){
    const r=await server.get(p);
    if(r.status!==200){problems.push(p+' answered '+r.status);continue}
    const title=/<title[^>]*>([^<]*)/.exec(r.text)?.[1];
    if(!seen.has(p))seen.set(p,[]);if(seen.get(p).at(-1)!==title)seen.get(p).push(title);
    const named=[...r.text.matchAll(/(?:src|href)="(\/(?:assets|media|img)\/[^"]+)"/g)].map(m=>m[1]);
    for(const f of [...new Set(named)].slice(0,12)){const a=await server.get(f);if(a.status!==200||/text\/html/.test(a.headers['content-type']||''))problems.push(p+' names '+f+', which answered '+a.status)}
   }
   rounds++
  }
  return {problems:[...new Set(problems)],seen,rounds}
 })();
 return ()=>{on=false;return done}
}
const run=async src=>{const stop=visitor(),result=await deploy(src);return {...result,...await stop()}};

before(async()=>{
 if(skip)return;
 fs.chmodSync(work,0o755);fs.mkdirSync(web,{recursive:true});
 old=process.env.OLD_DIST||standIn();
 // What is not the site's own must survive every deploy.
 fs.writeFileSync(account+'/raya-qr-config.php','<?php');
 ftpPort=await port();ftp=spawn('python3',[import.meta.dirname+'/ftp.py',account,String(ftpPort)],{stdio:'ignore'});
 for(let i=0;i<50;i++){if(await new Promise(d=>{const s=net.connect(ftpPort,'127.0.0.1',()=>{s.destroy();d(true)}).on('error',()=>d(false))}))break;await new Promise(r=>setTimeout(r,100))}
 const first=await deploy(old);assert.equal(first.code,0,first.out);
 fs.mkdirSync(web+'/api',{recursive:true});fs.writeFileSync(web+'/api/error_log','kept');
 server=await startApache(web)
});
after(async()=>{await server?.stop();ftp?.kill();fs.rmSync(work,{recursive:true,force:true})});
const files=dir=>fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>path.relative(dir,path.join(e.parentPath,e.name))).sort();
const own=f=>!/^(\.deploy-manifest\.json|assets\/\.deployed|api\/error_log)$/.test(f);

test('the launch: no address is missing anything while the new site goes up',{skip},async()=>{
 const r=await run(dist);
 assert.equal(r.code,0,r.out);assert.deepEqual(r.problems,[]);assert.ok(r.rounds>1);
 const order=['.htaccess'],lines=r.out.split('\n').map(l=>l.trim());
 const at=f=>lines.indexOf('→ '+f);
 assert.ok(at('pages/hotel.bg.html')>at('robots.txt'));assert.ok(at(order[0])>Math.max(...lines.map((l,i)=>l.startsWith('→ pages/')?i:-1)),'.htaccess after every page');
 assert.equal(r.seen.get('/hotel').length,2,'old, then new: '+r.seen.get('/hotel'));
 const there=files(web).filter(own);for(const f of files(dist))assert.ok(there.includes(f),f+' is missing');
 console.log('   '+r.out.split('\n').filter(l=>/changed,|present/.test(l)).join(' |')+' | visitor rounds: '+r.rounds)
});
test('the same build again sends nothing but the home page, and the old files are gone',{skip},async()=>{
 const r=await run(dist);
 assert.equal(r.code,0,r.out);assert.deepEqual(r.problems,[]);assert.doesNotMatch(r.out,/→/);
 assert.deepEqual(files(web).filter(own),files(dist))
});
test('a picture that a release replaces stays for the pages already open, and goes with the next release',{skip},async()=>{
 const next=work+'/next';fs.cpSync(dist,next,{recursive:true});
 const was=files(next).find(f=>/^media\/\w+-[sml]-[0-9a-f]{8}\.webp$/.test(f)),now=was.replace(/[0-9a-f]{8}\.webp$/,'00000000.webp');
 fs.renameSync(next+'/'+was,next+'/'+now);
 const first=await deploy(next);assert.equal(first.code,0,first.out);
 assert.deepEqual(files(web).filter(own),[...files(next),was].sort());
 const second=await deploy(next);assert.equal(second.code,0,second.out);
 assert.deepEqual(files(web).filter(own),files(next))
});
test('the way back: the old site is whole again, and nothing of the new one is left',{skip},async()=>{
 const r=await run(old);
 assert.equal(r.code,0,r.out);assert.deepEqual(r.problems,[]);
 const again=await deploy(old);assert.equal(again.code,0,again.out);
 assert.deepEqual(files(web).filter(own),files(old));
 assert.equal(fs.readFileSync(web+'/api/error_log','utf8'),'kept');assert.ok(fs.existsSync(account+'/raya-qr-config.php'))
});
