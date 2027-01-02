// Hands a finished form to the server and says what really happened. A guest
// reads "we have it" only when the server has answered so with a number.
import {DEMO} from './env.js';
export const newRequest=()=>window.crypto?.randomUUID?.()||[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
/** state: sent     the server has it, under `reference`
 *         demo     a copy of the site without a server, nothing was sent
 *         check    `fields` need correcting
 *         busy     too many from this connection within an hour
 *         offline, failed    nothing is known to have arrived */
export async function post(path,body,wait=25000){
 if(DEMO){await new Promise(r=>setTimeout(r,450));return {state:'demo'}}
 if(navigator.onLine===false)return {state:'offline'};
 const stop=new AbortController(),clock=setTimeout(()=>stop.abort(),wait);
 try{
  const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:stop.signal,credentials:'same-origin'});
  const answer=await r.json().catch(()=>null);
  if(r.ok&&answer?.ok&&answer.reference)return {...answer,state:'sent'};
  if(r.status===422)return {state:'check',fields:answer?.fields||{}};
  return {state:r.status===429?'busy':'failed'}
 }catch{return {state:navigator.onLine===false?'offline':'failed'}}
 finally{clearTimeout(clock)}
}
