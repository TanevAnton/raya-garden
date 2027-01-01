import {shot,smooth} from './flight.js';
import {clamp} from './scene.js';

// Native page position is the only timeline. Autoplay and chapter links move
// the same scroll offset, so grabbing the page always continues from this frame.
export function createJourney(scene,viewer,onPlay){
 const track=scene.parentElement;
 const $=s=>scene.querySelector(s),all=s=>[...scene.querySelectorAll(s)];
 const intro=$('#intro'),panel=$('.sceneInfo'),controls=$('.screenBar'),bar=$('.filmBar'),cue=$('.scrollCue');
 const photos=all('.visit'),headings=all('.stop'),buttons=all('[data-jump]'),bars=all('[data-jump] i');
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const compare=$('.compare'),alternates=all('[data-layer]');
 const fades=[intro,panel,controls,cue];
 let modelOnly=false,comparing=false;
 function setLayer(mesh){
   modelOnly=mesh;
   for(const b of alternates)b.setAttribute('aria-pressed',String((b.dataset.layer==='mesh')===mesh));
 }
 alternates.forEach(b=>b.onclick=()=>{
   pause();setLayer(b.dataset.layer==='mesh');comparing=true;
   // Match the exact lens position for this photograph. Both images occupy
   // the same viewport, so a change of layer doesn't move the visitor.
   render(progress,false);comparing=false;
 });
 const loaded=[false,false,false];
 let origin=null,total=0,target=0,progress=0,raf=0,prior=0;
 let playing=false,leg=null,snap=false;
 const native=p=>window.scrollTo({top:Math.round(p*total/3),behavior:'instant'});
 const position=()=>clamp(scrollY*3/Math.max(1,total),0,3);
 function wake(){
   if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);
 }
 function autoplay(on){
   if(on===playing)return;
   playing=on;onPlay(on);
 }
 function pause(){
   leg=null;autoplay(false)
 }
 function interrupt(){
   if(playing||leg){pause();read()}
 }
 function play(){
   if(playing){pause();return}
   leg=null;
   if(position()>=2.999||scrollY>total){returnHome()}
   autoplay(true);prior=performance.now();wake()
 }
 function go(p){
   pause();p=clamp(p,0,3);
   if(quiet.matches){native(p);snap=true;read();return}
   leg={from:position(),to:p,start:performance.now(),ms:clamp(Math.abs(p-position())*1570,480,2500)};
   wake()
 }
 function returnHome(){
   pause();native(0);snap=true;target=0;progress=0;
   render(0,false);wake()
 }
 function size(){
   const old=total;total=Math.max(1,track.offsetHeight-scene.offsetHeight);
   if(old>1&&scrollY>0&&scrollY<=old&&Math.abs(total-old)>2)native(target);
   snap=true;read();
 }
 function read(){
   if(scene.classList.contains('big'))return;
   const next=position();
   if(Math.abs(next-progress)>1.30||scrollY>total+10)snap=true;
   if(target!==next||snap){target=next;wake()}
 }
 function restore(){
   if(!origin)return;
   compare.hidden=true;setLayer(false);
   scene.classList.remove('travelling');
   viewer.exit(origin);origin=null;
   fades.forEach(el=>{el.inert=false;el.style.removeProperty('opacity')});
   bar.hidden=true;bar.inert=true;
   photos.forEach(x=>{x.style.transition='none';x.style.opacity=0});
   headings.forEach(x=>{x.inert=true;x.style.opacity=0});
   scene.style.removeProperty('--cinema');
   scene.style.removeProperty('--spark');
 }
 function render(p,drift){
   if(p<.005&&!playing){restore();return}
   if(!origin){
      origin=viewer.enter();
      scene.classList.add('travelling');
      bar.hidden=false;
   }
   const frame=shot(p,origin.pose,origin.light);
   const canCompare=loaded[frame.n]&&frame.photos[frame.n]>.975&&scene.classList.contains('loaded');
   compare.hidden=!canCompare;
   if(modelOnly&&(!canCompare||drift))setLayer(false);
   const reveal=smooth(0,.094,p);
   fades.forEach(el=>{el.style.opacity=1-reveal;el.inert=el!==intro&&el!==cue||reveal>.46});
   bar.style.opacity=smooth(.03,.121,p);bar.inert=p<.046&&!playing;
   scene.style.setProperty('--cinema',reveal);
   let coverage=0;
   for(let i=0;i<3;i++){
     const local=p-i;
     const alpha=!modelOnly&&loaded[i]?frame.photos[i]:0;
     const advance=smooth(.55,1.08,local);
     const z=quiet.matches?1:1+.05*advance*(1-smooth(1,1.123,local));
     // Let a paused dissolve finish on its nearer source. This only
     // changes the layers, never the reader's scroll position.
     const resting=!drift&&alpha>0&&alpha<1;
     photos[i].style.transition=quiet.matches?'none':comparing?'opacity .56s ease':resting?'opacity .34s ease':playing?'none':'opacity .12s linear';
     photos[i].style.opacity=resting?Math.round(alpha):alpha;
     if(alpha>0)photos[i].style.transform='scale('+Math.max(1,z)+')';
     coverage+=alpha;
     const title=smooth(i===0?.285:.32,.5,local)*(i===2?1:1-smooth(1.015,1.183,local));
     const opacity=quiet.matches?Number(title>.5):title;
     headings[i].style.opacity=opacity;
     headings[i].style.transform='translate3d(0,'+((1-opacity)*18)+'px,0)';
     headings[i].inert=opacity<.55;
     buttons[i].setAttribute('aria-current',frame.n===i?'step':'false');
     bars[i].style.transform='scaleX('+clamp(local/.875,0,1)+')';
   }
   scene.style.setProperty('--spark',(1-coverage)*(frame.light[1]+frame.light[2]));
   frame.covered=coverage>=.99999;
   if(quiet.matches&&!canCompare){
     const key=shot(p<.32?0:frame.n+.56);
     frame.pose=key.pose;frame.fit=0;
   }
   viewer.seek(frame,drift);
 }
 function tick(now){
   raf=0;
   const dt=clamp(now-prior,0,250);prior=now;
   if(playing){
     target=Math.min(3,target+dt/10000);native(target);snap=true;
     if(target>=3)autoplay(false);
   }else if(leg){
     const t=clamp((now-leg.start)/leg.ms,0,1);
     target=leg.from+(leg.to-leg.from)*smooth(0,1,t);native(target);snap=true;
     if(t>=1)leg=null;
   }
   if(snap||quiet.matches||Math.abs(progress-target)<.00065)progress=target;
   else progress+=(target-progress)*(1-Math.exp(-clamp(dt,9,65)/84));
   snap=false;
   const moving=!!(playing||leg||progress!==target);
   render(progress,moving);
   if(moving)wake();
 }
 photos.forEach((img,i)=>{
    const ready=()=>{loaded[i]=img.naturalWidth>0;wake()};
    if(img.complete)ready();else img.addEventListener('load',ready,{once:true});
 });
 window.addEventListener('scroll',()=>{if(!playing&&!leg)read()},{passive:true});
 for(const type of ['wheel','touchstart','pointerdown']){
   window.addEventListener(type,e=>{
     if(type!=='wheel'&&e.target.closest('#pauseScene'))return;
     interrupt()
   },{passive:true,capture:true})
 }
 window.addEventListener('keydown',e=>{
    if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)&&!e.target.closest('button,a'))interrupt()
 });
 document.addEventListener('visibilitychange',()=>{prior=performance.now();if(!document.hidden)wake()});
 new ResizeObserver(size).observe(track);
 window.addEventListener('resize',size,{passive:true});
 window.addEventListener('pageshow',size);
 size();
 return {play,pause,go,returnHome,get active(){return !!origin},get index(){return progress<1.21?0:progress<2.21?1:2}};
}
