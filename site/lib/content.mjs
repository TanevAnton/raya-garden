// The content editor's answers at build time.
//
// A build for the live site must not go out with old prices: if the editor
// cannot be reached it stops, and the site that is up stays up. Anywhere else
// (staging, a preview, a computer without network) the copy below is used.
import fs from 'node:fs';
import {shape,builtIn,contentUrl} from '../src/cms.js';
const copy=new URL('../content/snapshot.json',import.meta.url);
export async function loadContent({mode}){
 const kept=fs.existsSync(copy)?shape(JSON.parse(fs.readFileSync(copy,'utf8')),builtIn):builtIn;
 if(mode==='demo'||process.env.RAYA_OFFLINE==='1'){console.log('content: the copy in the repository');return kept}
 try{
  const r=await fetch(contentUrl,{signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('answered '+r.status);
  const {result}=await r.json(),content=shape(result,kept);
  if(!result?.rooms?.length||!result?.files)throw Error('the answer has no rooms or files');
  console.log(`content: rooms ${content.rooms.map(r=>r.price).join(' / ')} €, ${content.offers.length} offers, ${content.events.length} event pages`);
  return content
 }catch(e){
  if(mode==='live')throw Error('The content editor (Sanity) could not be read: '+e.message+'. Nothing is published with old prices. For a local build set RAYA_OFFLINE=1.');
  console.warn('content: the editor is not reachable ('+e.message+'), using the copy in the repository');
  return kept
 }
}
