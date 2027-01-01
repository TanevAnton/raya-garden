// The site's PHP on a small local server, with a stand-in for the mail
// service. Nothing in these tests can reach the hotel: the address the code
// writes to is the stand-in's, and every name and number is made up.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import {spawn,spawnSync} from 'node:child_process';
export const noPhp=spawnSync('php',['-r','exit(in_array("sqlite",PDO::getAvailableDrivers())?0:1);']).status===0?'':'php with pdo_sqlite is not installed';
const freePort=()=>new Promise(done=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>done(port))})});

/** Takes what the mail service would take. `mood` = ok | refuse | down */
export async function mailStandIn(){
 const taken=[],state={mood:'ok'};
 const server=http.createServer((q,r)=>{
  let body='';
  q.on('data',d=>body+=d).on('end',()=>{
   if(state.mood==='down'){q.socket.destroy();return}
   if(state.mood==='refuse'){r.writeHead(422,{'Content-Type':'application/json'}).end('{"ok":false,"errors":[{"code":"TYPE_EMAIL","field":"email"}]}');return}
   taken.push({to:q.url,...JSON.parse(body)});
   r.writeHead(200,{'Content-Type':'application/json'}).end('{"ok":true,"next":"/thanks"}')
  })
 });
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 return {taken,state,url:'http://127.0.0.1:'+server.address().port+'/f',stop:()=>new Promise(d=>{server.closeAllConnections();server.close(d)})}
}
export async function startPhp(env={}){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'raya-php-')),port=await freePort(),root=path.resolve(import.meta.dirname,'../../public');
 const errors=path.join(data,'php.log');
 const child=spawn('php',['-d','error_log='+errors,'-d','log_errors=1','-d','display_errors=0','-S','127.0.0.1:'+port,'-t',root],
  {env:{PATH:process.env.PATH,PHP_CLI_SERVER_WORKERS:'4',RAYA_ENQUIRY_DATA:data+'/requests',RAYA_PHP_MAIL:'off',...env},stdio:'ignore'});
 const origin='http://127.0.0.1:'+port;
 const call=async(address,{method='POST',body,headers={},raw}={})=>{
  const r=await fetch(origin+address,{method,headers:{'Content-Type':'application/json',Origin:origin,...headers},body:method==='GET'?undefined:raw??JSON.stringify(body)});
  const text=await r.text();let json=null;try{json=JSON.parse(text)}catch{}
  return {status:r.status,json,text,headers:r.headers}
 };
 for(let i=0;;i++){try{await fetch(origin+'/robots.txt');break}catch(e){if(i>50)throw e;await new Promise(r=>setTimeout(r,60))}}
 return {origin,data,call,log:()=>fs.existsSync(errors)?fs.readFileSync(errors,'utf8'):'',
  rows:(sql,file='requests')=>look(data+'/requests/'+file+'.sqlite',sql),
  stop:()=>new Promise(d=>{child.once('exit',()=>{fs.rmSync(data,{recursive:true,force:true});d()});child.kill()})}
}
/** Straight to a database of the site: [{…}] */
export const look=(file,sql)=>JSON.parse(spawnSync('php',['-r','$d=new PDO("sqlite:".$argv[1]);$q=$d->query($argv[2]);echo json_encode($q?$q->fetchAll(PDO::FETCH_ASSOC):[]);',file,sql]).stdout.toString()||'[]');
/** A day in Bulgaria, n days from now. */
export const inDays=n=>new Date(Date.now()+n*864e5).toLocaleDateString('sv-SE',{timeZone:'Europe/Sofia'});
export const guest={name:'Мария Тестова',phone:'0888 000 111',email:''};
let count=0;
export const request=()=>'00000000-0000-4000-8000-'+String(Date.now()%1e8).padStart(8,'0')+String(++count).padStart(4,'0');
export const form=(type,details,more={})=>({request:request(),lang:'bg',page:'/restaurant',elapsed:42,website:'',consent:true,contact:guest,type,details,...more});
