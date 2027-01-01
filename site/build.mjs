#!/usr/bin/env node
// Builds the public website into a folder.
//
//   node site/build.mjs [--mode=live|staging|demo] [--out=dist]
//
// live     the public website. The QR ordering pages (/menu, /admin) and the
//          rest of public/ come from `vite build`, which runs first; this adds
//          the website next to them.
// staging  a copy behind a password, to try things in. It stores requests in a
//          folder of its own, mails nobody, measures nothing, and has neither
//          the table ordering nor the pictures of the ads in it.
// demo     a clickable copy without a server, for showing around.
//
// What lands in the folder:
//
//   assets/           JavaScript and CSS, a fingerprint in every name
//   media/            photographs, drawings, fonts and the 3D model, likewise
//   pages/            one HTML file per page and language (.htaccess picks it)
//   index.html        the Bulgarian home page
//   requests/         the team's list of what guests sent
//   404.html, sitemap.xml, robots.txt, licenses.txt
//
// prerender.mjs then opens every page once and saves its content into the HTML.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build,transform} from 'esbuild';
import {documentHtml,langs} from './lib/document.mjs';
import {pageList,pageFile,eventHead} from './lib/pages.mjs';
import {loadContent} from './lib/content.mjs';
import {tableMenu} from './lib/table-menu.mjs';
import {htaccess} from './lib/htaccess.mjs';
import {sitemap,robots} from './lib/sitemap.mjs';
import {contacts} from './lib/contacts.mjs';
import {site,reach} from './src/config.js';

const here=path.dirname(fileURLToPath(import.meta.url));
const option=(name,fallback)=>(process.argv.find(a=>a.startsWith('--'+name+'='))||'').split('=').slice(1).join('=')||fallback;
const mode=option('mode',process.env.RAYA_MODE||'live'),out=path.resolve(option('out','dist'));
if(!['live','staging','demo'].includes(mode))throw Error('Unknown mode '+mode);
const at=(...p)=>path.join(here,...p),to=(...p)=>path.join(out,...p);
const read=p=>fs.readFileSync(at(p),'utf8');
const hash=data=>createHash('sha256').update(data).digest('hex').slice(0,8);
const put=(p,data)=>{fs.mkdirSync(path.dirname(to(p)),{recursive:true});fs.writeFileSync(to(p),data)};
const base=mode==='demo'?'./':'/';

// ── a staging copy takes from public/ only what the website itself uses ──
if(mode==='staging'){
 const from=path.resolve(here,'../public'),realOnly=['ad-creatives','api/qr','api/qr-menu.json','api/meta-capi.php','api/php-check.php'].map(f=>path.join(from,f));
 fs.cpSync(from,out,{recursive:true,filter:f=>!realOnly.includes(f)});
 put('api/_lib/site-mode.php',`<?php
// Written by site/build.mjs into a staging copy. It wins over the settings above the web root.
if (!defined('RAYA_ENQUIRY')) { http_response_code(404); exit; }
return ['mail' => 'store', 'enquiry_data' => raya_above() . '/raya-enquiries-staging'];
`)
}

// ── files that are copied, each under a name with its fingerprint ──
fs.rmSync(to('media'),{recursive:true,force:true});
fs.rmSync(to('pages'),{recursive:true,force:true});
const files={},photos={};
// A clickable copy is published whole, as a new version each time: plain names do.
const named=(folder,f,data)=>{const e=path.extname(f);return 'media/'+(mode==='demo'?f:f.slice(0,-e.length)+'-'+hash(data)+e)};
for(const folder of ['media','fonts','model'])for(const f of fs.readdirSync(at('static',folder))){
 const data=fs.readFileSync(at('static',folder,f)),name=named(folder,f,data);
 // The host of the clickable copy refuses binary files it does not know: see `binary` in src/env.js.
 if(mode==='demo'&&f.endsWith('.bin')){put(name+'.txt',data.toString('base64'));files[f]=base+name+'.txt';continue}
 put(name,data);files[f]=base+name;
}
// WebP keeps the width in its header: 14 bits in a lossy frame, in VP8X 24 bits.
const webpWidth=b=>{const t=b.toString('latin1',12,16);return t==='VP8 '?b.readUInt16LE(26)&0x3fff:t==='VP8X'?1+b.readUIntLE(24,3):1+(b.readUInt16LE(21)&0x3fff)};
for(const f of fs.readdirSync(at('static/photos')).sort()){
 // … and with fewer files: the smallest size only where there is no other.
 if(mode==='demo'&&f.includes('-s.')&&fs.existsSync(at('static/photos',f.replace('-s.','-m.'))))continue;
 const data=fs.readFileSync(at('static/photos',f)),name=named('photos',f,data),id=f.slice(0,3);
 put(name,data);(photos[id]??=[]).push([webpWidth(data),base+name]);
}
for(const set of Object.values(photos))set.sort((a,b)=>a[0]-b[0]);
const cards={};
if(mode!=='demo')for(const f of fs.readdirSync(at('static/share'))){
 const data=fs.readFileSync(at('static/share',f)),name=named('share',f,data);
 put(name,data);cards[f.replace(/\.jpg$/,'')]=site.origin+'/'+name;
}

// ── styles, in the order the design was written ──
const fontFace=Object.keys(files).filter(f=>f.endsWith('.woff2')).map(f=>`@font-face{font-family:${f.split('_')[0].replace('Garamond','')};font-weight:${f.includes('700')?700:400};font-style:${f.includes('Italic')?'italic':'normal'};font-display:swap;src:url('/media/${f}') format('woff2')}`);
const sheets=['base','responsive','cinema','stay','pages','expanded','planner','collection','edition','experience','desks','tasting','finish','home','listing','guest','launch'];
let css=fontFace.join('\n')+'\n:root{--logo:url("/media/logo.png")}\n'+sheets.map(n=>read('src/'+n+'.css')).join('\n');
css=css.replace(/url\((['"]?)(?:\.)?\/media\/([^'")]+)\1\)/g,(m,q,f)=>{if(!files[f])throw Error('CSS names a missing file: '+f);return `url("${mode==='demo'?'.'+files[f]:files[f]}")`});
css=(await transform(css,{loader:'css',minify:true,target:['chrome87','safari14','firefox85']})).code;
fs.mkdirSync(to('assets'),{recursive:true});
// Only what an earlier run of this script left: /menu and /admin keep their files here too.
const before=fs.existsSync(to('site-build.json'))?JSON.parse(fs.readFileSync(to('site-build.json'),'utf8')).assets||[]:[];
for(const f of before)fs.rmSync(to(f),{force:true});
const cssName='assets/site-'+hash(css)+'.css';put(cssName,css);

// ── scripts: one small file for every page; the 3D tour and the 3D objects load when needed ──
const content=await loadContent({mode}),atTable=tableMenu();
if(atTable.differ.length)throw Error('The menu on the site and the menu of the table ordering say different things:\n  '+atTable.differ.join('\n  '));
const moved=contacts(reach,content.reach);
if(moved.pairs.length)console.log('contacts from the editor: '+moved.pairs.map(([,now])=>now).join(', '));
const result=await build({
 plugins:[moved.plugin],
 entryPoints:{site:at('src/main.js')},bundle:true,splitting:true,format:'esm',target:['es2020','safari14'],minify:true,legalComments:'inline',
 outdir:to('assets'),entryNames:'[name]-[hash]',chunkNames:'[name]-[hash]',metafile:true,
 define:{__MODE__:JSON.stringify(mode),__FILES__:JSON.stringify(files),__PHOTOS__:JSON.stringify(photos),__CONTENT__:JSON.stringify(content),__ALLERGENS__:JSON.stringify(atTable.allergens),__AT_TABLE__:JSON.stringify(atTable.ids)}
});
const outputs=Object.entries(result.metafile.outputs).map(([f,o])=>({...o,file:'assets/'+path.basename(f)}));
const entry=outputs.find(o=>o.entryPoint?.endsWith('src/main.js'));
const named_=o=>'assets/'+path.basename(o.path);
const preload=entry.imports.filter(i=>i.kind==='import-statement').map(named_);
// The part a page is made of is fetched together with the main script.
const parts={menu:'dining',drinks:'dining',wines:'dining',privacy:'legal',cookies:'legal',wedding:'planner',events:'business',corporate:'business'};
const partOf=key=>{
 const own=outputs.find(o=>o.entryPoint?.endsWith('src/'+parts[key]+'.js'));
 return own?[own.file,...own.imports.filter(i=>i.kind==='import-statement').map(named_)]:[]
};
const preloadFor=key=>[...new Set([...preload,...partOf(key)])].filter(f=>f!==entry.file).map(f=>base+f);
const size=f=>Math.round(fs.statSync(to(f)).size/1024)+' KB';

// ── /requests, the team's list of what guests sent; not in a demo: it has no server ──
const staffFiles=[];
if(mode!=='demo'){
 const styles=(await transform(fontFace.filter(f=>f.includes('Manrope')).join('').replace(/\/media\/([^')]+)/g,(m,f)=>files[f])+read('staff/list.css'),{loader:'css',minify:true})).code;
 const made=await build({plugins:[moved.plugin],entryPoints:[at('staff/list.js')],bundle:true,format:'esm',target:['es2022','safari15'],minify:true,write:false});
 const script=made.outputFiles[0].contents,names={STYLE:'assets/staff-'+hash(styles)+'.css',SCRIPT:'assets/staff-'+hash(script)+'.js'};
 put(names.STYLE,styles);put(names.SCRIPT,script);staffFiles.push(names.STYLE,names.SCRIPT);
 put('requests/index.html',read('staff/page.html').replace('%LOGO%',files['logo.png']).replace(/%(STYLE|SCRIPT)%/g,(m,k)=>base+names[k]))
}

// ── pages ──
const info={mode,version:hash(css+outputs.map(o=>o.file).join()),css:base+cssName,script:base+entry.file,assets:[cssName,...outputs.map(o=>o.file),...staffFiles],files,cards,prices:content.rooms.map(r=>r.price),builtAt:new Date().toISOString()};
const forPages={...info,share:n=>cards[n]||cards.home};
for(const page of pageList(content,mode))for(const lang of page.langs||langs)put(pageFile(page,lang,mode),moved.renew(documentHtml({...page,...eventHead(page.event,langs.indexOf(lang)),lang,build:{...forPages,preload:preloadFor(page.key)}})));
if(mode!=='demo'){
 put('index.html',fs.readFileSync(to('pages/home.bg.html')));
 put('.htaccess',htaccess({mode,authFile:process.env.RAYA_STAGING_AUTH_FILE}));
 put('robots.txt',robots(mode));
 if(mode==='live')put('sitemap.xml',sitemap(content))
}
else put('ordering.html',await (await import('./lib/demo-ordering.mjs')).demoOrdering(out));
put('licenses.txt',fs.readdirSync(at('licenses')).map(f=>read('licenses/'+f)).join('\n\n'));
put('site-build.json',JSON.stringify({...info,photos,content},null,1));
console.log(`site ${info.version} (${mode}): ${Object.keys(photos).length} photographs, styles ${size(cssName)}, script ${size(entry.file)}, ${outputs.filter(o=>o!==entry).map(o=>path.basename(o.file).replace(/-.*/,'')+' '+size(o.file)).join(', ')}`);
