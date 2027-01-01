// The team gave another phone, e-mail or link in the content editor: it takes
// the place of the one in src/config.js in every text, script and page of this
// build, wherever it stands and in whichever of the three ways it is written.
import fs from 'node:fs';
import path from 'node:path';
const ways={phone:[s=>s,s=>s.replaceAll(' ',''),s=>s.replace(/^\+359 ?/,'0')]};
/** was, now: {phone, email, …}. Returns what was replaced by what, and the function that does it. */
export function contacts(was,now){
 const pairs=Object.keys(was).filter(k=>now[k]&&now[k]!==was[k]).flatMap(k=>(ways[k]||[s=>s]).map(as=>[as(was[k]),as(now[k])]));
 const renew=text=>pairs.reduce((all,[a,b])=>all.replaceAll(a,b),text);
 return {pairs,renew,plugin:{name:'contacts',setup(build){
  if(pairs.length)build.onLoad({filter:/[\\/]site[\\/](src|staff)[\\/].*\.js(on)?$/},a=>({contents:renew(fs.readFileSync(a.path,'utf8')),loader:path.extname(a.path).slice(1)}))
 }}}
}
