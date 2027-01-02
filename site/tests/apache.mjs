// A web server for the tests that reads the same .htaccess as the hosting:
// Apache with PHP, HTTPS included (a throwaway certificate). On Debian/Ubuntu:
//   apt-get install -y apache2 libapache2-mod-php openssl
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import https from 'node:https';
import http from 'node:http';
import {execFileSync,spawn} from 'node:child_process';
const modules='/usr/lib/apache2/modules',binary='/usr/sbin/apache2';
export function missing(){
 if(!fs.existsSync(binary))return 'apache2 is not installed';
 if(!fs.readdirSync(modules).some(f=>/^libphp/.test(f)))return 'libapache2-mod-php is not installed';
 return ''
}
/** The same get() as below, but to a site that is already up. Reads only. */
export function askSite(address){
 const site=new URL(address);let queue=Promise.resolve();
 const once=(where,{host=site.hostname,headers={},insecure=false}={})=>new Promise((done,fail)=>{
  const plain=insecure||site.protocol==='http:';
  (plain?http:https).get({host:site.hostname,servername:host,port:site.port||undefined,path:where,headers:{Host:site.port?host+':'+site.port:host,'User-Agent':'raya-site-check',...headers},timeout:30000},r=>{
   const parts=[];r.on('data',d=>parts.push(d)).on('end',()=>{const raw=Buffer.concat(parts);done({status:r.statusCode,headers:r.headers,raw,text:raw.toString('utf8')})})
  }).on('error',fail).on('timeout',function(){this.destroy(Error(where+' did not answer in 30 s'))})
 });
 // One at a time: a check must not look like an attack to the hosting.
 return {get:(where,o)=>{const answer=queue.then(()=>once(where,o));queue=answer.catch(()=>{});return answer},stop(){}}
}
const freePort=()=>new Promise(done=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>done(port))})});
export async function startApache(root,env={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'raya-apache-')),[secure,plain]=[await freePort(),await freePort()];
 fs.chmodSync(dir,0o755);
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',dir+'/key.pem','-out',dir+'/cert.pem'],{stdio:'ignore'});
 const php=fs.readdirSync(modules).find(f=>/^libphp/.test(f)),load=['mpm_prefork','authz_core','authz_user','authn_core','authn_file','auth_basic','dir','mime','env','setenvif','headers','expires','filter','deflate','rewrite','ssl'];
 const asRoot=process.getuid?.()===0;
 fs.writeFileSync(dir+'/httpd.conf',`ServerRoot "${dir}"
PidFile ${dir}/pid
ServerName localhost
Listen 127.0.0.1:${secure}
Listen 127.0.0.1:${plain}
${load.filter(m=>fs.existsSync(`${modules}/mod_${m}.so`)).map(m=>`LoadModule ${m}_module ${modules}/mod_${m}.so`).join('\n')}
LoadModule php_module ${modules}/${php}
${asRoot?'User www-data\nGroup www-data':''}
TypesConfig /etc/mime.types
StartServers 4
MaxRequestWorkers 30
KeepAlive Off
# As on the hosting, redirects name the site and not the port of this test.
UseCanonicalName On
ErrorLog ${dir}/error.log
<FilesMatch "\\.php$">
 SetHandler application/x-httpd-php
</FilesMatch>
DocumentRoot "${root}"
<Directory "${root}">
 AllowOverride All
 Options FollowSymLinks
 Require all granted
</Directory>
${Object.keys(env).length?'PassEnv '+Object.keys(env).join(' '):''}
<VirtualHost 127.0.0.1:${secure}>
 ServerName rayagarden.bg:443
 DocumentRoot "${root}"
 SSLEngine on
 SSLCertificateFile ${dir}/cert.pem
 SSLCertificateKeyFile ${dir}/key.pem
</VirtualHost>
<VirtualHost 127.0.0.1:${plain}>
 ServerName rayagarden.bg:80
 DocumentRoot "${root}"
</VirtualHost>
`);
 // In a process group of its own: when Apache stops it signals its whole group.
 const child=spawn(binary,['-f',dir+'/httpd.conf','-DFOREGROUND'],{env:{...process.env,...env},stdio:'ignore',detached:true});
 const server={secure,plain,origin:'https://127.0.0.1:'+secure,log:()=>fs.readFileSync(dir+'/error.log','utf8'),
  /** One request, redirects not followed. `host` is the name the guest typed. */
  get:(address,{host='rayagarden.bg',headers={},method='GET',body,insecure=false}={})=>new Promise((done,fail)=>{
   const q=(insecure?http:https).request({host:'127.0.0.1',port:insecure?plain:secure,path:address,method,headers:{Host:host,...headers},rejectUnauthorized:false},r=>{
    const parts=[];r.on('data',d=>parts.push(d)).on('end',()=>{const raw=Buffer.concat(parts);done({status:r.statusCode,headers:r.headers,raw,text:raw.toString('utf8')})})
   }).on('error',fail);
   q.end(body)
  }),
  stop:()=>new Promise(done=>{child.once('exit',()=>{fs.rmSync(dir,{recursive:true,force:true});done()});child.kill('SIGTERM')})
 };
 for(let i=0;;i++){
  try{await server.get('/robots.txt');return server}
  catch(e){if(i>60){child.kill('SIGKILL');throw Error('Apache did not start: '+(fs.existsSync(dir+'/error.log')?server.log().slice(-600):e.message))}await new Promise(r=>setTimeout(r,100))}
 }
}
