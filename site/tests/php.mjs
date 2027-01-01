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
/** A mailbox as at the host: takes a letter from whoever knows the password. */
export async function mailboxStandIn(password){
 const letters=[];let calls=0;
 const server=net.createServer(s=>{
  calls++;let step='',letter=null,rest='';const say=line=>s.write(line+'\r\n'),secret=text=>Buffer.from(text,'base64').toString();
  s.on('error',()=>{}).on('data',d=>{
   rest+=d;
   for(let i;(i=rest.indexOf('\r\n'))>=0;){
    const line=rest.slice(0,i);rest=rest.slice(i+2);
    if(letter){if(line==='.'){letters.push({...letter,text:letter.text.join('\r\n')});letter=null;say('250 OK')}else letter.text.push(line.replace(/^\.\./,'.'));continue}
    if(step==='user'){step='password:'+secret(line);say('334 UGFzc3dvcmQ6');continue}
    if(step.startsWith('password:')){const ok=secret(line)===password;step=ok?'in:'+step.slice(9):'';say(ok?'235 Accepted':'535 Incorrect authentication data');continue}
    if(/^EHLO /.test(line)){say('250-pretend.example');say('250 AUTH LOGIN PLAIN')}
    else if(line==='AUTH LOGIN'){step='user';say('334 VXNlcm5hbWU6')}
    else if(/^(MAIL FROM|RCPT TO):/.test(line)){if(!step.startsWith('in:'))say('550 Sign in first');else{s.envelope=[...s.envelope||[],line];say('250 OK')}}
    else if(line==='DATA'){letter={as:step.slice(3),envelope:s.envelope,text:[]};say('354 Go on')}
    else if(line==='QUIT'){say('221 Bye');s.end()}
    else say('500 Unknown')
   }
  });
  say('220 pretend.example ESMTP')
 });
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 return {letters,calls:()=>calls,door:'127.0.0.1:'+server.address().port+':none',stop:()=>new Promise(d=>server.close(d))}
}
export const closedDoor=async()=>'127.0.0.1:'+await freePort()+':none';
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
/** Does the guest's phone number stand in a text, however it is written there?
    The whole number: three of its digits also turn up in times and random codes. */
export const hasPhone=text=>text.replace(/%2[0B]/gi,'').replace(/\D/g,'').includes('888000111');
let count=0;
export const request=()=>'00000000-0000-4000-8000-'+String(Date.now()%1e8).padStart(8,'0')+String(++count).padStart(4,'0');
export const form=(type,details,more={})=>({request:request(),lang:'bg',page:'/restaurant',elapsed:42,website:'',consent:true,contact:guest,type,details,...more});
