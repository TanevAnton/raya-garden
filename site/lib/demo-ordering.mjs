// The table menu (/menu) for the clickable copy: the same page as on the site,
// with a stand-in for its server (site/demo/ordering.js).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const note='Преглед: поръчките не стигат до ресторанта. · Preview: orders do not reach the restaurant.';
export async function demoOrdering(out){
 const made=path.join(out,'.ordering');
 await build({
  root,base:'./',configFile:false,publicDir:false,logLevel:'warn',
  plugins:[react(),{name:'stand-in',enforce:'pre',transform:(code,id)=>!id.includes('/src/qr/menu/')?null:(id.endsWith('/main.jsx')?"import '/site/demo/ordering.js';\n":'')+code.replaceAll('/img/logo.png','./media/logo.png')}],
  build:{outDir:made,emptyOutDir:true,modulePreload:{polyfill:false},rollupOptions:{input:{ordering:path.join(root,'menu/index.html')},output:{entryFileNames:'assets/ordering.js',chunkFileNames:'assets/ordering-[name].js',assetFileNames:'assets/ordering-[name][extname]'}}}
 });
 for(const f of fs.readdirSync(path.join(made,'assets')))fs.copyFileSync(path.join(made,'assets',f),path.join(out,'assets',f));
 const page=fs.readFileSync(path.join(made,'menu/index.html'),'utf8')
  .replaceAll('../assets/','./assets/').replaceAll(' crossorigin','').replace(', viewport-fit=cover','').replace('"/img/logo.png"','"./media/logo.png"')
  .replace(/href="\/([\w-]+)(\?lang=en)?"/g,(m,name,en)=>`href="./${name}${en?'.en':''}.html"`)
  .replace('<div id="root">',`<p style="margin:0;padding:9px 16px;background:#153b30;color:#fff9ed;font:14px/1.45 Manrope,sans-serif;text-align:center">${note}</p>\n    <div id="root">`);
 fs.rmSync(made,{recursive:true});
 return page
}
