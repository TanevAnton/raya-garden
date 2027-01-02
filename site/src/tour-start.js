// Starts the 3D tour on the home page.
//
// The model is about 4 MB, so the page never waits for it: the first picture
// is a photograph of the same view. The tour loads once the page is up and the
// guest is still at the top; on a slow or metered connection only when they
// ask for it. Until it is ready the page scrolls straight to what follows.
import {file,PRERENDER} from './env.js';
import {saving} from './photos.js';
export function prepareTour(scene,{choose,onPlay}){
 const track=scene.parentElement;
 const parts={viewer:null,journey:null};
 const still={pause(){},play(){},go(){},returnHome(){},active:false,index:0};
 let loading=null,wanted=null;
 track.classList.add('tourIdle');
 function load(){
  return loading??=(async()=>{
   scene.classList.add('fetching');
   scene.querySelectorAll('img[data-src]').forEach(i=>{i.src=file(i.dataset.src)});
   const {initTour,createJourney}=await import('./tour-parts.js');
   parts.viewer=initTour(scene,choose);
   await parts.viewer.ready;
   if(scene.classList.contains('no-scene'))throw Error('the model did not load');
   await unfold();
   parts.journey=createJourney(scene,parts.viewer,onPlay);
   scene.classList.remove('fetching');
   dispatchEvent(new Event('raya:tour'));
   wanted?.();wanted=null;
   return true
  })().catch(e=>{
   console.warn('[tour]',e);scene.classList.remove('fetching');
   // Only someone who asked for the tour needs to hear that it did not load.
   scene.classList.toggle('no-scene',!!wanted);loading=null;return false
  })
 }
 // The tour is six screens of scrolling. Making room for it while the guest
 // reads further down would throw them off, so wait until they are back up.
 let open=()=>{};
 const unfold=()=>new Promise(done=>{
  open=()=>{
   if(scrollY>innerHeight*.35&&!wanted)return;
   removeEventListener('scroll',open);open=()=>{};
   if(wanted)scrollTo({top:0,behavior:'instant'});
   track.classList.remove('tourIdle');done()
  };
  addEventListener('scroll',open,{passive:true});open()
 });
 if(!PRERENDER&&!saving()){
  // Someone who scrolls on at once is not waiting for a model: load it only
  // if they are still at the top, or when they come back to it.
  const near=()=>scrollY<innerHeight*.5&&!document.hidden;
  const soon=()=>setTimeout(()=>{
   if(near()){load();return}
   const back=()=>{if(near()){removeEventListener('scroll',back);document.removeEventListener('visibilitychange',back);load()}};
   addEventListener('scroll',back,{passive:true});document.addEventListener('visibilitychange',back)
  },matchMedia('(pointer: coarse)').matches?1400:250);
  document.readyState==='complete'?soon():addEventListener('load',soon,{once:true})
 }
 return {
  /** Runs f when the tour is ready, and starts loading it if nothing has. */
  when(f){if(parts.journey){f();return}wanted=f;scene.classList.add('asked');load();open()},
  get journey(){return parts.journey||still},
  get viewer(){return parts.viewer},
  get ready(){return !!parts.journey}
 }
}
