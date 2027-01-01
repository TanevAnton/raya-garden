import {gallery,pins,roomNames} from './content.js';
import {suiteKeys} from './routes.js';
import {ico} from './icons.js';

// These are themed sets, separate from the cover photograph on each page.
// Each inset opens at its matching frame in the full-size viewer.
const albums={
 hotel:['Сутрин в хотела|A morning at the hotel|Dimineața la hotel','N18','A58','A59','H05'],
 visit:['Престой в RAYA Garden|A stay at RAYA Garden|Sejur la RAYA Garden','A58','H01','H12','N18','R19','V55'],
 contact:['Вход и фоайе|Entrance and lobby|Intrare și hol','A58','H01','B00','B02'],
 seasonal:['Нова година|New Year|Anul Nou','H42','A55','A34','N46'],
 park:['Разходка из Търново|A walk around Tarnovo|Plimbare prin Târnovo','N23','N15','N31','N05'],
 standard:[roomNames[0],'A59','N08','N67','N24'],
 balcony:[roomNames[1],'N52','H12','H13'],
 suite:[roomNames[2],'H14','A34','A38','H15']
};
export function stills(key,{pic,L,label}){
 const set=albums[key];if(!set)return;
 const room=suiteKeys.includes(key);
 const section=document.querySelector(room?'.editorial .ruleRows':'.editorial:not(.dinnerChoice)>div:first-child');
 if(!section)return;
 const [name,...ids]=set, index=gallery.length;
 gallery.push(ids);pins.push(name);
 const host=document.createElement('figure');
 host.className='editorShot';
 host.innerHTML=`<button type="button" class="viewStill" data-gallery="${index}" data-match="${ids[0]}" ${label('Разгледай снимките|View photos|Vezi fotografiile')}>
    ${ids.map((id,i)=>pic(id,name,i?'':'here')).join('')}
    <span>${ico('expand',17)}</span>
 </button>`;
 section.append(host);
 const images=[...host.querySelectorAll('img')];
 function choose(i){
   images.forEach((im,j)=>im.classList.toggle('here',i===j));
   host.querySelector('button').dataset.match=ids[i];
 }
 if(key==='visit'){
   const qs=[...document.querySelectorAll('.arrival .folds details')];
   qs.forEach((d,i)=>d.addEventListener('toggle',()=>{if(d.open)choose(i%ids.length)}))
 }
}
