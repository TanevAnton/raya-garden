import * as T from 'three';
import {file} from './env.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {vintage} from './vintage.js';
import {counter,wineView} from './counter.js';
import {suites} from './suites.js';
import {soft} from './soft.js';
import {wedding} from './jewellery.js';
export function show(host){
 const main=host.querySelector('.figurine'),kind=host.dataset.object;
 const wine=kind==='wine', room=kind==='room';
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=new T.Scene(),camera=wine?new T.PerspectiveCamera(29,1,.05,300):new T.OrthographicCamera(-1,1,1,-1,.05,300);
 let canvas=host.querySelector('canvas'),renderer,render,usingGPU=false,frame=0,last=0,visible=false;
 let w=0,h=0,turn=0,angle=0,start=null,changed=true,drift=0;
 const look=new T.Vector3(),part=new T.Group();scene.add(part);
 const gallery=new Map();
 let object=null,lens=0,baseTurn=0,table=null;
 const wood=wine?new T.TextureLoader().load(file('cellar-light.webp'),wake,undefined,()=>{wood.userData.failed=true;wake()}):null;
 const aim=new T.Vector3();
 const overview=()=>room?.31:wine?wineView.yaw:0;
 const viewAngle=()=>!lens?overview():room?(lens===1?.26:-.14):wine?(lens===3?.2:0):(lens===1?.44:.87);
 function reframe(){
   const next=Number(host.dataset.lens||0);
   if(lens===next)return;
   if(!lens)baseTurn=turn;
   lens=next;
   angle=turn=lens?viewAngle():baseTurn;drift=0;
   changed=true;
   if(!calm.matches&&host.closest('dialog'))main.animate([{opacity:.55},{opacity:1}],{duration:320,easing:'ease-out'});
   wake()
 }
 new MutationObserver(reframe).observe(host,{attributes:true,attributeFilter:['data-lens']});
 function mount(){
  const k=+host.dataset.room;
  if(!gallery.has(k))gallery.set(k,wine?vintage(T):room?suites(T,k):wedding(T));
  if(object)part.remove(object);
  object=gallery.get(k);
  // Center the new geometry in local space, independent of the last room's offset.
  object.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(object);
  bounds.getCenter(look);part.add(object);
  part.position.set(-look.x,-look.y,-look.z);
  if(wine&&!table)table=counter(T,object,wood);
  if(room){
    object.traverse(m=>{if(m.isMesh){m.receiveShadow=!m.material.isMeshBasicMaterial;m.castShadow=m.receiveShadow&&!m.material.transparent}});
    lightMode();
    if(usingGPU)renderer.shadowMap.needsUpdate=true;
  }
  turn=angle=overview();
  changed=true;wake()
 }
 const lamp=(val,x,y,z,intensity)=>{
  const l=new T.DirectionalLight(val,intensity);l.position.set(x,y,z);scene.add(l);return l
 };
 const hemi=new T.HemisphereLight(0xfff5e8,0xe2ccb9,1.05);scene.add(hemi);
 const key=lamp(0xffecc9,-5,6,3,2.08);
 const fill=lamp(0xfffefe,5,4,0,1.25);
 const rim=lamp(0xffcb96,-2,3,-4,wine?1.65:1.2);
 if(wine){
   hemi.intensity=.68;hemi.groundColor.set(0xa36954);
   key.intensity=2.1;key.color.set(0xffeed9);fill.intensity=.74;
 }
 const spots=[];
 if(room){
   key.castShadow=true;
   Object.assign(key.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.18,far:24});
   key.shadow.camera.updateProjectionMatrix();
   key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00042;key.shadow.normalBias=.018;
   for(let i=0;i<4;i++){const p=new T.PointLight(0xffbf79,0,4.5,2);spots.push(p);scene.add(p)}
   new MutationObserver(lightMode).observe(host,{attributes:true,attributeFilter:['data-night']})
 }
 function lightMode(){
    const night=host.dataset.night==='1';
    const {lighting,gauze}=object.userData;
    scene.userData.roomLighting={...lighting,night,offset:part.position};
    hemi.color.set(night?0xbbd8ff:0xfff5ed);
    hemi.groundColor.set(night?0x967064:0xe9d2bc);hemi.intensity=night?.53:1.63;
    key.color.set(night?0x9ac4ff:0xffe6c6);key.intensity=night?.62:2.08;
    fill.color.set(night?0xe9b28a:0xf9fcff);fill.intensity=night?.32:.58;
    rim.color.set(night?0xffab5b:0xffe6c1);rim.intensity=night?.42:.6;
    gauze.emissive.set(night?0x7197c4:0xffedd7);
    gauze.emissiveIntensity=night?.17:.39;
    lighting.lamps.forEach(([x,y,z,p],i)=>{
      spots[i].position.set(x,y,z).add(part.position);
      spots[i].intensity=p*(night?2.65:.36);
    });
    wake()
 }
 function software(){
   usingGPU=false;
   const node=canvas.cloneNode();canvas.replaceWith(node);canvas=node;
   render=soft(T,canvas);
   changed=true;wake()
 }
 try{
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true}))throw Error();
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setClearColor(0,0);
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=room?1.03:wine?1.09:1.17;
    if(room){
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate=false;
    }else{
      const pm=new T.PMREMGenerator(renderer),environment=wine?new T.Scene():new RoomEnvironment();
      // Black flags between softboxes preserve the dark glass. The rear card
      // sits off-axis, avoiding a bright rectangle across the surface of the wine.
      const cards=wine?[
        [-2.7,.45,.47,0xffebce,3.8],[-2.8,-.25,.078,0xffe6c1,6.3],
        [2.4,-1.2,.25,0xe3edff,3.9],[1.68,-2.5,.51,0xffc48f,3.45],
        [-1.4,2.6,1.14,0xfff0df,.86]
      ]:[[-2.6,.7,.42,0xffeee0,5.3],[2.45,-1,.21,0xd4e7ff,6.1],[.6,-2.5,1.3,0xffdaae,2.3]];
      for(const [x,z,width,color,gain] of cards){
        const m=new T.MeshBasicMaterial({color,toneMapped:false});m.color.multiplyScalar(gain);
        const card=new T.Mesh(new T.PlaneGeometry(width,4.8),m);
        card.position.set(x,.22,z);card.lookAt(0,0,0);environment.add(card)
      }
      scene.environment=pm.fromScene(environment,.015).texture;
      if(wine)environment.children.forEach(mesh=>{mesh.geometry.dispose();mesh.material.dispose()});
      else environment.dispose();
      pm.dispose()
    }
    usingGPU=true;
    render=(s,c)=>renderer.render(s,c);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();software()},{once:true});
 }catch{software()}
 let moving=false;
 // A phone too old to draw the slow sway smoothly shows the object at rest: the
 // battery and the scrolling matter more. Turning it by hand works as before.
 // Five very late frames are enough to tell, or some twenty slightly late ones.
 let heavy=0;
 function resize(){
  changed=false;
  const W=main.clientWidth,H=main.clientHeight;if(!W||!H)return;
  // Draw at a lower resolution during CPU drags, then resolve fine detail at rest.
  const limit=usingGPU?2048:moving?720:1800;
  const ratio=Math.min(Math.max(devicePixelRatio||1,kind==='rings'?2.45:usingGPU?1.45:1.75),2.6,limit/Math.max(W,H));
  w=Math.round(W*ratio);h=Math.round(H*ratio);
  usingGPU?renderer.setSize(w,h,false):(canvas.width=w,canvas.height=h);
  const a=w/h;
  if(wine){
    camera.aspect=a;camera.fov=29;
  }else{
    const b=new T.Box3().setFromObject(part),v=new T.Vector3();
    b.getSize(v);
    const diagonal=Math.hypot(v.x,v.z);
    const detailWidth=room?(lens===1?3.48:+host.dataset.room===2?3.87:2.33):lens===1?.99:1.04;
    const span=lens?Math.max(detailWidth/a,detailWidth*.87):
      room?Math.max(diagonal/a,v.y*Math.cos(.51)+diagonal*Math.sin(.51))*1.015:Math.max(3.43/a,2.65);
    camera.top=span/2;camera.bottom=-span/2;camera.left=-a*span/2;camera.right=a*span/2;
  }
  camera.updateProjectionMatrix()
 }
 const cover=wine&&host.closest('.cover');
 if(cover)new MutationObserver(wake).observe(cover,{attributes:true,attributeFilter:['data-frame-no']});
 function paint(now){
   frame=0;
   if(!visible||document.hidden||cover&&cover.dataset.frameNo!=='0')return;
   if(wood&&!wood.image&&!wood.userData.failed)return;
   const inMotion=!usingGPU&&!!(start||!calm.matches&&Math.abs(turn-angle)>.001);
   if(moving!==inMotion){moving=inMotion;changed=true}
   if(changed)resize();if(!w||!h)return;
   const late=now-last,dt=Math.max(9,Math.min(late,100));last=now;
   angle+=calm.matches?turn-angle:(turn-angle)*(1-Math.exp(-dt/86));
   const idle=heavy<25&&!room&&!lens&&!start&&!calm.matches&&usingGPU&&Math.abs(turn-angle)<.002;
   if(idle)heavy=late>30?heavy+Math.min(5,late/30):Math.max(0,heavy-1);
   drift+=((idle?Math.sin(now*.00052)*(wine?.098:.28):0)-drift)*Math.min(1,dt/145);
   const yaw=angle+drift;
   const elev=room?(lens===1?.54:.51):wine?([wineView.elevation,.037,.54,.238][lens]):[.16,.83,.31][lens];
   const dist=wine&&lens?[0,Math.max(23.2,15.2*h/w),Math.max(10.3,9.5*h/w),Math.max(29,20.15*h/w)][lens]:Math.max(wineView.distance,42.6*h/w);
   const radius=wine?dist:40;
   if(lens)aim.copy(object.userData.detail[lens-1]).add(part.position);
   else aim.set(0,wine?wineView.target:0,0);
   camera.position.set(Math.sin(yaw)*Math.cos(elev),Math.sin(elev),Math.cos(yaw)*Math.cos(elev)).multiplyScalar(radius).add(aim);
   camera.lookAt(aim);
   camera.updateMatrixWorld();scene.updateMatrixWorld();
   if(table)table(camera,!lens&&!!wood.image);
   try{render(scene,camera)}catch(e){if(usingGPU){software();return}throw e}
   host.classList.add('polished');
   if(Math.abs(turn-angle)>.001||idle||Math.abs(drift)>.0005||(moving&&!start))wake();
 }
 function wake(){if(visible&&!frame)frame=requestAnimationFrame(paint)}
 function shift(d){
   turn+=d;
   if(room)turn=T.MathUtils.clamp(turn,lens?-.56:-1.23,lens?.81:1.31);
   if(wine&&lens&&lens!==3)turn=T.MathUtils.clamp(turn,-.91,.91);
   wake()
 }
 main.onpointerdown=e=>{
    if(e.button)return;
    main.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,turn];main.classList.add('holding')
 };
 main.onpointermove=e=>{
   if(!start||!main.hasPointerCapture(e.pointerId))return;
   turn=start[2];shift(-(e.clientX-start[0])*Math.PI*1.6/main.clientWidth);
 };
 main.onpointerup=main.onpointercancel=main.onlostpointercapture=e=>{
   const tap=start&&e.type==='pointerup'&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<6;
   start=null;main.classList.remove('holding');wake();
   if(tap&&kind==='rings')host.dispatchEvent(new Event('inspect'))
 };
 main.onkeydown=e=>{
  if(e.key==='Home'){turn=viewAngle();wake();e.preventDefault()}
  if(['ArrowLeft','ArrowRight'].includes(e.key)){shift(e.key==='ArrowRight'?.2:-.2);e.preventDefault()}
 };
 host.querySelector('.turnObject').onclick=()=>{
    if(lens&&(room||wine&&lens!==3)){turn=turn>.3?-.46:turn+.4;wake()}
    else if(room){turn=turn>.92?-.82:turn+.62;wake()}else shift(Math.PI/2)
 };
 new MutationObserver(mount).observe(host,{attributes:true,attributeFilter:['data-room']});
 mount();
 new ResizeObserver(()=>{changed=true;wake()}).observe(main);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(host);
 document.addEventListener('visibilitychange',wake);calm.addEventListener?.('change',wake)
}
