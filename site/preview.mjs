#!/usr/bin/env node
// Shows a finished build on this computer the way the hosting shows it: the
// same addresses, languages, old links, compression and caching.
//
//   npm run build      (no access to the content editor? RAYA_OFFLINE=1 npm run build)
//   npm run preview    → http://127.0.0.1:4300/
//
//   node site/preview.mjs [--root=dist] [--port=4300]
//
// With PHP on the computer the forms work to the end: what they send is stored
// in a throwaway folder, the message for the hotel is written there as a file,
// and /requests/ opens with the password printed below. Nothing leaves this
// computer. Without PHP a form says, as it would on a broken server, that the
// request did not arrive. The table ordering (/api/qr) is not run here; it has
// a test server of its own in tests/qr.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {spawn,spawnSync} from 'node:child_process';
import {pages,moved} from './lib/htaccess.mjs';
const option=(name,fallback)=>(process.argv.find(a=>a.startsWith('--'+name+'='))||'').split('=').slice(1).join('=')||fallback;
const root=path.resolve(option('root','dist')),port=Number(option('port',4300));
if(!fs.existsSync(path.join(root,'site-build.json'))){console.error('No finished build in '+root+'. Run "npm run build" first.');process.exit(1)}
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.pdf':'application/pdf'};
const packed=/^(text|application\/(javascript|json|xml)|image\/svg)/;
const isFile=f=>f.startsWith(root+path.sep)&&fs.statSync(f,{throwIfNoEntry:false})?.isFile();

/** What the rules in .htaccess answer: {to} a redirect, {file,status} a page or a file. */
function find(address){
 const url=new URL(address,'http://localhost');let p;
 try{p=decodeURIComponent(url.pathname).replace(/^\/+/,'')}catch{p='-'}
 const missing={file:path.join(root,'404.html'),status:404};
 if(/^(оферти|нова-година(-2|-2023)?)\/?$/.test(p))return {to:'/offers'+url.search};
 const old=moved.find(([from])=>p===from||p===from+'/');
 if(old){
  const [to,hash]=old[1].split('#'),query=url.search.slice(1);
  return {to:to+(query?(to.includes('?')?'&':'?')+query:'')+(hash?'#'+hash:'')}
 }
 if(/^(pages\/|site-build\.json|\.ht|\.deploy|api\/_lib\/)/.test(p))return missing;
 const full=path.normalize(path.join(root,p));
 if(isFile(path.join(full,'index.html'))&&p)return p.endsWith('/')?{file:path.join(full,'index.html')}:{to:encodeURI('/'+p+'/')+url.search};
 if(p.endsWith('/'))return {to:encodeURI('/'+p.slice(0,-1))+url.search};
 const asked=url.searchParams.get('lang'),lang=['en','ro'].includes(asked)?asked:'bg';
 const page=!p?'home':pages.includes(p)?p:/^event\/[A-Za-z0-9-]+$/.test(p)?(isFile(path.join(root,'pages',p+'.'+lang+'.html'))?p:'event'):'';
 if(page)return {file:path.join(root,'pages',page+'.'+lang+'.html')};
 return isFile(full)?{file:full}:missing
}

// ── the forms, when there is PHP ──
let php=null;
const canRun=spawnSync('php',['-r','exit(in_array("sqlite",PDO::getAvailableDrivers())?0:1);']).status===0;
if(canRun){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'raya-preview-')),password=randomBytes(5).toString('hex');
 const hash=spawnSync('php',['-r','echo password_hash($argv[1],PASSWORD_DEFAULT);',password]).stdout.toString();
 const at=await new Promise(done=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>done(port))})});
 const child=spawn('php',['-d','display_errors=0','-S','127.0.0.1:'+at,'-t',root],{stdio:'ignore',
  env:{PATH:process.env.PATH,PHP_CLI_SERVER_WORKERS:'4',RAYA_MAIL:'store',RAYA_PHP_MAIL:'off',RAYA_ENQUIRY_DATA:data,RAYA_REQUESTS_PASSWORD_HASH:hash}});
 php={at,data,password};
 const end=()=>{child.kill();fs.rmSync(data,{recursive:true,force:true})};
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{end();process.exit(0)})
}
function toPhp(q,r){
 if(!php||q.url.startsWith('/api/qr/')){r.writeHead(503,{'Content-Type':'application/json'}).end('{"ok":false}');return}
 const ask=http.request({host:'127.0.0.1',port:php.at,path:q.url,method:q.method,headers:q.headers},a=>{r.writeHead(a.statusCode,a.headers);a.pipe(r)});
 ask.on('error',()=>r.writeHead(502).end());q.pipe(ask)
}

http.createServer((q,r)=>{
 if(/^\/api\/[\w/-]+\.php(\?|$)/.test(q.url)&&!q.url.startsWith('/api/_lib/')){toPhp(q,r);return}
 const {to,file,status=200}=find(q.url);
 if(to){r.writeHead(301,{Location:to}).end();return}
 const type=types[path.extname(file).toLowerCase()]||'application/octet-stream';
 const headers={'Content-Type':type,'Cache-Control':type.startsWith('text/html')||/\.(txt|xml)$|editable\.json$/.test(file)?'no-cache, must-revalidate':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff',...(file.endsWith('editable.json')?{'Access-Control-Allow-Origin':'*'}:{}),'Referrer-Policy':'strict-origin-when-cross-origin'};
 let body=fs.readFileSync(file);
 if(packed.test(type)&&/\bgzip\b/.test(q.headers['accept-encoding']||'')){body=gzipSync(body);headers['Content-Encoding']='gzip';headers.Vary='Accept-Encoding'}
 r.writeHead(status,{...headers,'Content-Length':body.length}).end(q.method==='HEAD'?undefined:body)
}).listen(port,'127.0.0.1',()=>{
 console.log(`The website:        http://127.0.0.1:${port}/`);
 console.log(php?`What guests sent:   http://127.0.0.1:${port}/requests/   password for this run: ${php.password}\nMessages to the hotel are written here instead of being sent: ${php.data}/outbox`:'No PHP with SQLite on this computer: the forms will say that the request did not arrive.')
});
