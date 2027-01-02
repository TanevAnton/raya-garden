import {href,titleOf,navKeys,parentKey} from './routes.js';
import {site} from './config.js';
import {ico as I} from './icons.js';
export const navigation='Навигация|Navigation|Navigare';
const groupNames={restaurant:'Ресторант и градина|Dining & garden|Restaurant și grădină',events:'Сватби и събития|Weddings & events|Nunți și evenimente'};
const pictures=['A64','N18','E28','V29','B02'];
export function directory({L,pic},key){
 const active=navKeys.indexOf(parentKey(key));
 const current=Math.max(0,active);
 return `<div class="rgDrawer">
   <div class="rgDoor" aria-hidden="true">${pictures.map((src,i)=>pic(src,'',i===current?'lit':'')).join('')}</div>
   <div class="rgIndex">
    <div class="rgMainLinks">${navKeys.map((k,i)=>`<a href="${href(k)}" ${active===i?'aria-current="page"':''}>${L(groupNames[k]||titleOf(k))}</a>`).join('')}</div>
    <div class="rgSideLinks">
     <a href="${href('menu')}">${I('fork',18)}${L('Меню|Menu|Meniu')}</a>
     <a href="${href('gallery')}">${I('photo',18)}${L(titleOf('gallery'))}</a>
     <a href="${href('home','#tour')}">${I('cube',18)}${L('3D тур|3D tour|Tur 3D')}</a>
    </div>
    <a class="rgPhone" href="tel:${site.phone}">${I('call',17)}${site.phoneWorld}</a>
   </div>
 </div>`
}
export function activateDirectory(){
 const list=document.querySelectorAll('.rgMainLinks a');
 const door=document.querySelectorAll('.rgDoor img');
 for(const [i,item] of Array.from(list).entries()){
   const change=()=>door.forEach((pic,k)=>pic.classList.toggle('lit',k===i));
   item.addEventListener('focus',change);
   item.addEventListener('pointerenter',change)
 }
}
export function indexPage({L,pic}){
 const items=[
 ['hotel','H12',['book','visit']],
 ['restaurant','F03',['menu','garden']],
 ['events','N46',['wedding','offers']],
 ['winery','V31',[[href('winery','#tastings'),'Дегустации|Wine tastings|Degustări'],'wines']],
 ['contact','B02',['park','gallery']]
 ];
 return `<section class="rgAtlas"><h1>${L(titleOf('explore'))}</h1>
   ${items.map(([page,id,more])=>`<div><a href="${href(page)}">${pic(id)}${L(titleOf(page))}</a>
   <div>${more.map(m=>`<a href="${Array.isArray(m)?m[0]:href(m)}">${L(Array.isArray(m)?m[1]:titleOf(m))}</a>`).join('')}</div></div>`).join('')}
 </section>`
}
