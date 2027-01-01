import {gunzipSync} from 'three/examples/jsm/libs/fflate.module.js';
import {PerspectiveCamera,Vector3} from 'three';
import {home,targets,views,angles,cameraView,clamp} from './scene.js';
import {unpack,gpu,cpu,lighting} from './render.js';
import {file} from './env.js';

const tau=2*Math.PI;
const ease=t=>t*t*t*(t*(t*6-15)+10);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const nearest=(from,to)=>to+tau*Math.round((from-to)/tau);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tint=m=>[0,1,2].map(n=>Number(m===n));

export function initTour(container,choose){
 const camera=new PerspectiveCamera(38,1,.48,650),orbit=container.querySelector('.orbit'),
  pins=[...container.querySelectorAll('.pin')],hot=targets.map(p=>new Vector3(...p)),sky=container.querySelector('.horizon'),
  tools=[...container.querySelectorAll('[data-cam]')],spinTool=container.querySelector('[data-cam=spin]');
 let canvas=orbit.querySelector('canvas'),draw,ready=false,visible=false,running=false,gl=false,showAll=false;
 let w=0,h=0,last=0,dirty=true,still=[...home],movement=null,light=tint(1),glide=null,auto=false,period=1,selected=-1;
 let path=null,free=false;
 const clouds=[...sky.querySelectorAll('img')];

 const touches=new Map();

 function wake(){
   dirty=true;
   if(ready&&visible&&!running&&!document.hidden){running=true;requestAnimationFrame(step)}
 }
 function setSpin(on){auto=on;spinTool.setAttribute('aria-pressed',String(on));if(on)manual();wake()}
 function resize(){
  w=orbit.clientWidth;h=orbit.clientHeight;
  if(path&&ready&&visible)paint(false);else wake()
 }
 function animate(pose,ms=1550,lift=0){
  const to=pose.slice();to[0]=nearest(still[0],to[0]);
  if(reduced.matches){still=to;movement=null}
  else movement={start:performance.now(),from:still.slice(),to,duration:ms,lift};
  wake();
 }
 function atmosphere(n){
  period=n;
  if(reduced.matches){light=tint(n);glide=null}
  else glide={start:performance.now(),from:light.slice(),to:tint(n)};
  container.dataset.mode=String(n);
  wake();
 }
 function focus(n,bearing=0){
  setSpin(false);selected=n;free=false;
  const pose=n<0?angles[bearing]:views[n];
  const turn=Math.abs(nearest(still[0],pose[0])-still[0]);
  animate(pose,turn>1.5?2780:1780,turn>1.5 ? .47 : (n>0||still[6]<20 ? .33 : .09));
  pins.forEach((p,i)=>p.setAttribute('aria-pressed',String(i===n)));
 }
 function inspectLogo(on,instant){
  setSpin(false);free=false;
  const close=orbit.clientWidth/orbit.clientHeight<.94?[-.16,-.02,6.03,-4.40,7.10,8.7,6.65,.9]:[-.285,-.029,6.99,-4.40,7.225,8.7,6.38,1.14];
  animate(on?close:views[0],instant?1:1550,0);
 }
 function manual(){

  free=true;movement=null;
  container.querySelectorAll('[data-bearing]').forEach(b=>b.setAttribute('aria-pressed','false'));
 }
 function zoom(k){
   const next=(movement?.to||still).slice();manual();next[2]=clamp(next[2]/k,selected===0?3.5:selected>0?4.8:17,185);
   animate(next,330)
 }
 function showPins(){
  const used=[];
  const compact=w/h<.94;
  hot.forEach((p,i)=>{
    const pv=p.clone().project(camera),a=(.5+pv.x*.5)*w,b=(.5-pv.y*.5)*h;
    let hide=selected>=0||path!==null||pv.z>1||pv.z<0||a<31||a>w-31||b<94||b>h-91||(!compact&&a<w*.295&&b<h*.79&&!showAll&&!container.querySelector('#intro').hidden);
    const below=i===2;
    const labelX=clamp(a,compact?48:64,w-(compact?48:64)),labelY=b+(below?1:-1)*(compact?39:55);
    if(used.some(([x,y])=>Math.abs(labelX-x)<(compact?84:120)&&Math.abs(labelY-y)<37))hide=true;
    pins[i].hidden=hide;
    if(hide)return;
    used.push([labelX,labelY]);
    pins[i].style.transform='translate3d('+a+'px,'+b+'px,0)';
    pins[i].style.setProperty('--shift',(labelX-a)+'px');
  })
 }
 function paint(drift){
   if(w<2||h<2)return;
   const look=cameraView(camera,still,w,h,showAll,path?.fit,path?.anchor);
   const sh=Math.max(w*.59,h*.78),sw=sh*2;
   const sy=clamp(look.horizon+.042,look.aspect<.94?.252:.203,.411);
   const frameX=look.aspect<.94 ? w*.826-sw*.735 : (w-sw)*.5;
   const sx=clamp(frameX+Math.sin(still[0]-home[0])*Math.min(w*.07,(sw-w)*.30),w-sw,0);
   sky.style.width=sw+'px';sky.style.height=sh+'px';
   sky.style.transform='translate3d('+sx+'px,'+Math.min(0,sy*h-.44*sh)+'px,0)';
   const fine=!drift&&((!path&&selected>=0&&still[2]<42)||(path&&path.fit>.8));
   const density=fine?Math.min(3,(gl?(selected===0?3536:2880):(selected===0?3024:2250))/Math.max(w,h)):selected===0&&drift&&!path&&still[2]<12?Math.min(gl?1.7:1.13,(gl?2050:1270)/Math.max(w,h)):gl?Math.min(Math.max(drift?1:1.55,window.devicePixelRatio||1.25),2.4,(drift?1850:2560)/Math.max(w,h)):
    (drift?Math.min(.78,760/Math.max(w,h)):Math.min(2,1780/Math.max(w,h)));
   const W=Math.round(w*density),H=Math.round(h*density);
   if(!path?.covered)draw(camera,W,H,lighting(still,light,look));
   if(!path)showPins();
   if(!container.classList.contains('loaded'))container.classList.add('loaded');
 }
 function enter(){
   const opening=still.slice();
   opening[0]=nearest(home[0],opening[0]);
   const origin={pose:opening,light:light.slice()};
   movement=glide=null;auto=false;free=false;
   spinTool.setAttribute('aria-pressed','false');
   pins.forEach(pin=>pin.hidden=true);
   orbit.inert=true;
   return origin;
 }
 function seek(frame,moving){
   path=frame;
   still=frame.pose;light=frame.light;
   // Back-to-front compositing gives a normalized mix with no dark gaps.
   clouds[0].style.opacity='1';
   clouds[1].style.opacity=String(light[1]/Math.max(.00001,light[0]+light[1]));
   clouds[2].style.opacity=String(light[2]);
   if(ready&&visible&&!document.hidden)paint(moving);
 }
 function exit(origin){
   still=origin.pose;light=origin.light;
   path=null;orbit.inert=false;
   clouds.forEach(el=>el.style.removeProperty('opacity'));
   atmosphere(period);
   wake()
 }
 function step(now){
   if(!visible||document.hidden||path){running=false;return}
   const dt=clamp(now-last,0,700);last=now;

   if(movement){
     const {from,to,duration,start,lift}=movement;
     const raw=clamp((now-start)/duration,0,1),t=ease(raw);
     still=mix(from,to,t);
     if(lift){
       const arch=4*t*(1-t)*lift;
       still[1]=Math.min(1.569,still[1]+arch*.8);
       still[2]+=arch*70;
       still[6]+=arch*36;
     }
     if(raw===1)movement=null;
   }else if(auto)still[0]+=dt*.00017;
   if(glide){
     const a=clamp((now-glide.start)/1100,0,1);light=mix(glide.from,glide.to,ease(a));if(a===1)glide=null;
   }
   const drift=!!(movement||glide||auto||touches.size);
   if(dirty||drift)paint(drift);
   dirty=drift;
   if(drift)requestAnimationFrame(step);else running=false
 }
 function distance(){const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 orbit.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   setSpin(false);
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   orbit.setPointerCapture(e.pointerId);orbit.classList.add('dragging')
 });
 orbit.addEventListener('pointermove',e=>{
   const f=touches.get(e.pointerId);if(!f)return;
   const d=touches.size===2?distance():0;
   const dx=e.clientX-f.x,dy=e.clientY-f.y;
   if(!dx&&!dy)return;
   f.x=e.clientX;f.y=e.clientY;manual();
   if(d>0)still[2]=clamp(still[2]*d/Math.max(1,distance()),selected===0?3.5:selected>0?4.8:17,185);
   else if(touches.size===1){still[0]-=dx*4.05/w;still[1]=clamp(still[1]+dy*1.94/h,selected>=0?-.09:.16,1.569)}
   wake();
 });
 function up(e){touches.delete(e.pointerId);if(!touches.size)orbit.classList.remove('dragging');wake()}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])orbit.addEventListener(name,up);
 orbit.addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!showAll)return;
  e.preventDefault();zoom(Math.exp(-e.deltaY*.004));
 },{passive:false});
 orbit.addEventListener('keydown',e=>{
   if(e.target!==orbit)return;
   switch(e.key){
    case 'ArrowLeft':manual();still[0]-=.2;break;
    case 'ArrowRight':manual();still[0]+=.2;break;
    case 'ArrowUp':manual();still[1]=Math.min(1.568,still[1]+.14);break;
    case 'ArrowDown':manual();still[1]=Math.max(selected>=0?-.09:.16,still[1]-.14);break;
    case '+':case '=':zoom(1.2);break;case '-':zoom(1/1.2);break;
    case 'Home':choose(-1);break;
    default:return
   }
   e.preventDefault();setSpin(false);wake()
 });
 tools.forEach(b=>b.onclick=()=>{
  switch(b.dataset.cam){
    case 'out':zoom(1/1.24);break;case 'in':zoom(1.24);break;
    case 'spin':setSpin(!auto);break;
    case 'reset':choose(-1);break;
  }
 });
 const ro=new ResizeObserver(resize);ro.observe(orbit);
 const io=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   if(visible){last=performance.now();resize()}

 },{threshold:0});io.observe(container);
 document.addEventListener('visibilitychange',()=>{last=performance.now();wake()});
 async function init(){
   const [r,fixtures,mask,shadow]=await Promise.all([fetch(file('estate.bin')),fetch(file('fixtures.json')).then(r=>r.json()),fetch(file('relief.bin')).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null),fetch(file('ground.bin')).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]);
   if(!r.ok)throw Error('Asset not available');
   const raw=await r.arrayBuffer();
   let store=raw;
   if(new Uint8Array(raw)[0]===31&&new Uint8Array(raw)[1]===139){
      if(window.DecompressionStream){
        const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
        store=await new Response(stream).arrayBuffer()
      }else {
         const bytes=gunzipSync(new Uint8Array(raw));
         store=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
      }
   }
   const model=unpack(store);
   if(mask){
     const u=new Uint8Array(mask),pixels=u[0]===31&&u[1]===139?gunzipSync(u):u;
     if(pixels.length===2097152)model.occlusion=pixels;
   }
   if(shadow){
     const u=new Uint8Array(shadow),pixels=u[0]===31&&u[1]===139?gunzipSync(u):u;
     if(pixels.length===2097152)model.ground=pixels;
   }
   function fallback(){
    const alt=canvas.cloneNode();canvas.replaceWith(alt);canvas=alt;gl=false;
    draw=cpu(canvas,model,fixtures);wake();
   }
   try{
    draw=gpu(canvas,model,fixtures);gl=true;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
   }catch{fallback()}
   ready=true;resize();last=performance.now();
   if(!reduced.matches&&!movement&&!path&&selected<0&&!free){
     still=[2.825,.366,149,-8.6,4.19,-10.65,137,1];
     animate(home,gl?4050:3060,0)
   }
   wake();
 }
 const settled=init().catch(()=>{container.classList.add('no-scene')});
 return {ready:settled,inspectLogo,focus,resize,enter,seek,exit,atmosphere,expand(on){showAll=on;resize()}};
}
