import {ico as icon} from './icons.js';
import {roomNames} from './content.js';
import {stills} from './stills.js';
import {file} from './env.js';
import {suiteKeys} from './routes.js';
import {t,each} from './i18n.js';
const traits={
 wine:'Вино от Ялово|Yalovo wine|Vin din Yalovo',
 rings:'Брачни халки|Wedding bands|Verighete',
 room:'Примерно разпределение|Illustrative layout|Schiță orientativă'
};
const detailViews={
  wine:['Етикет|Label|Etichetă','Печат|Seal|Sigiliu','Чаша|Glass|Pahar'],
  rings:['Камък|Stone|Piatră','Обков|Setting|Montură'],
  room:['Легло|Bed|Pat','Бюро|Desk|Birou'],
  suite:['Легло|Bed|Pat','Хол|Lounge|Salon']
};
const gesture='Завъртете|Drag to rotate|Trage pentru rotire';
export function sculpture(kind,h,room=0){
 const {L,label}=h;
 const name=traits[kind];
 return `<figure class="turntable ${kind}Object" data-object="${kind}" data-room="${room}">
 <div class="figurine" tabindex="0" role="group" ${label(name)}><img class="studyFirst" draggable="false" alt="" aria-hidden="true" src="${file('study-'+(kind==='room'?'room'+room:kind)+'.webp')}"><canvas aria-hidden="true"></canvas></div>
 <figcaption><button type="button" class="turnObject" ${label(each(t=>'3D '+t(gesture)))}>${icon('spin',21)}<span>3D</span> <span class="turnHint">${L(gesture)}</span></button></figcaption>
 </figure>`
}
export function attachArt(key,helpers){
 const {L,pic}=helpers;
 const el=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 stills(key,helpers);
 const scene=el('.cover');
 const ix=suiteKeys.indexOf(key);
 if(ix>=0){
    const block=el('section.editorial>div');
    block.insertAdjacentHTML('beforeend',`<aside class="roomStudy" id="layout">${sculpture('room',helpers,ix)}<small>${L(traits.room)}</small></aside>`);
 }
 if(key==='hotel'){
   const media=el('.suiteImage');
   media.insertAdjacentHTML('beforeend',`<div class="roomTurn" hidden>${sculpture('room',helpers)}<small>${L(traits.room)}</small></div>
    <div class="photoMode"><button aria-pressed="true" data-look="photo">${icon('photo',17)}${L('Снимки|Photos|Fotografii')}</button><button aria-pressed="false" data-look="plan">${icon('cube',17)}${L('3D план|3D layout|Plan 3D')}</button></div>`);
   const change=on=>{
    media.classList.toggle('hasTurn',on);
    el('.roomTurn').hidden=!on;
    el('.viewRoom').inert=el('.pictureNav').inert=on;
    all('[data-look]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===+on)));
   }
   all('[data-look]').forEach(btn=>btn.onclick=()=>change(btn.dataset.look==='plan'));
   el('.roomObject').addEventListener('unavailable',()=>{change(false);el('.photoMode').hidden=true});
   new MutationObserver(()=>{
      const i=el('.suite.picked button[data-suite]')?.dataset.suite;
      if(i!=null){
        const host=el('.roomObject[data-object]');
        if(!host||host.dataset.room===String(i))return;
        host.dataset.room=i;
        if(!host.classList.contains('polished'))host.querySelector('.studyFirst').src=file('study-room'+i+'.webp')
      }
   }).observe(el('.roomList'),{attributes:true,subtree:true,attributeFilter:['aria-expanded']});
 }
 if(el('.wdVista')){
   el('.wdVista .deskPhoto>div').insertAdjacentHTML('afterbegin',sculpture('rings',helpers));
 }
 const art=all('.turntable');
 if(art.length){
    for(const host of art){
      const rings=host.dataset.object==='rings';
      if(host.dataset.object==='room'){
        const switcher=document.createElement('div');
        switcher.className='sunHours';
        switcher.innerHTML=['Ден|Day|Zi','Вечер|Evening|Seară'].map((name,i)=>`<button type="button" data-light="${i}" aria-pressed="${i===0}">${icon(i?'moon':'sun',17)}${L(name)}</button>`).join('');
        host.append(switcher);
        host.dataset.night='0';
        switcher.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
         host.dataset.night=btn.dataset.light;
         switcher.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
        });
      }
      const expand=document.createElement('button');
      expand.type='button';expand.className='objectSize';
      expand.innerHTML=icon('expand',18);
      expand.dataset.label='Увеличи модела|Enlarge model|Mărește modelul';
      expand.title=t(expand.dataset.label);expand.setAttribute('aria-label',expand.title);
      host.append(expand);
      if(rings)host.addEventListener('inspect',()=>{if(!host.closest('dialog'))expand.click()});
      expand.addEventListener('click',()=>{
        const wine=host.dataset.object==='wine';
        const dialog=document.createElement('dialog');
        dialog.className='studyLightbox '+(wine?'bottleStage':rings?'jewelStage':'roomStage');
        dialog.setAttribute('aria-labelledby','objectName');
        const placeholder=document.createElement('div');
        placeholder.className=host.className;
        placeholder.style.height=host.offsetHeight+'px';
        placeholder.style.pointerEvents='none';
        host.before(placeholder);
        dialog.innerHTML=`<h2 id="objectName">${L(wine?'Old School Wines · Rubin':rings?traits.rings:roomNames[+host.dataset.room])}</h2>
         <button type="button" class="shut" ${helpers.label('Затвори|Close|Închide')}>${icon('close',23)}</button>
         <small>${L(wine?'Ялово|Yalovo|Yalovo':rings?'RAYA Garden':traits.room)}</small>`;
        // Each selection reframes the 3D geometry. Rotation and the room
        // lighting continue to work in the close-up.
        const views=detailViews[host.dataset.object==='room'&&host.dataset.room==='2'?'suite':host.dataset.object];
        const lens=document.createElement('div');
        lens.className='closeViews';
        lens.innerHTML=['Общо|Full view|Ansamblu',...views].map((s,i)=>`<button type="button" aria-pressed="${i===0}">${L(s)}</button>`).join('');
        dialog.append(lens);
        [...lens.children].forEach((btn,i)=>btn.onclick=()=>{
          [...lens.children].forEach(v=>v.setAttribute('aria-pressed',String(btn===v)));
          host.dataset.lens=String(i)
        });
        dialog.querySelector('.shut').onclick=()=>dialog.close();
        dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
        dialog.addEventListener('close',()=>{
          delete host.dataset.lens;
          placeholder.replaceWith(host);
          document.documentElement.classList.remove('studyOpen');
          dialog.remove();expand.focus({preventScroll:true});
        },{once:true});
        dialog.append(host);document.body.append(dialog);
        document.documentElement.classList.add('studyOpen');
        dialog.showModal();
        host.querySelector('.figurine').focus({preventScroll:true});
      });
    }
    let loading;
    const load=()=>loading??=import('./atelier.js');
    const seen=new IntersectionObserver((es)=>{
       for(const entry of es)if(entry.isIntersecting){
          const host=entry.target;
          seen.unobserve(host);
          load().then(({show})=>show(host)).catch(()=>{
             host.classList.add('noWebGL');
             if(host.classList.contains('wineObject'))el('.wineCover').classList.add('photoOnly');
             const study=host.closest('.roomStudy');
             if(study){study.hidden=true;el('a[href="#layout"]').hidden=true}
             host.dispatchEvent(new Event('unavailable'));
          });
       }
    },{rootMargin:'220px 0px'});
    art.forEach(a=>seen.observe(a))
 }
 // Depth comes from the media plane moving more slowly than the paper and type.
 if(!reduced.matches){
    let pending=false;
    const layers=all('.coverImages,.portraitArt,.nextStop,.deskPhoto,.chapterScene,.folioArt,.miniBanner,.eventRange,.duo,.galleryOpening,.arrivalCard');
    const active=new Set();
    function paint(){
      pending=false;
      for(const node of active){
       const r=node.getBoundingClientRect();
       const f=Math.max(-1,Math.min(1,(innerHeight/2-r.top-r.height/2)/innerHeight));
       node.style.setProperty('--pass',f.toFixed(4));
      }
    }
    function wake(){if(!pending){pending=true;requestAnimationFrame(paint)}}
    const io=new IntersectionObserver(es=>{for(const e of es)e.isIntersecting?active.add(e.target):active.delete(e.target);wake()});
    layers.forEach(l=>io.observe(l));
    window.addEventListener('scroll',wake,{passive:true});
    if(scene)scene.addEventListener('pointermove',e=>{
       if(e.pointerType!=='mouse')return;
       scene.style.setProperty('--glance',(e.clientX/innerWidth-.5).toFixed(3));
    })
 }
 all('.programmes, .paths').forEach(list=>{
    const over=a=>{for(const p of list.children)p.classList.toggle('current',a===p)};
    for(const a of list.children){a.onpointerenter=()=>over(a);a.onfocus=()=>over(a)}
    list.onpointerleave=()=>over(null);
    list.onfocusout=()=>over(null);
 });
}
