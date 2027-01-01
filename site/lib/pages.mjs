// Which pages exist, where each one is saved and which address shows it.
import {routes} from '../src/routes.js';
import {meta} from '../src/seo.js';
import {archived} from '../src/cms.js';
export function pageList(content,mode){
 const list=Object.keys(routes).filter(k=>!['event','missing'].includes(k)).map(key=>({key}));
 // One page per event published in the content editor, and an empty one that
 // can show an event published after this build.
 for(const event of content.events.filter(e=>!archived(e.slug)))list.push({key:'event',slug:event.slug,event});
 if(mode!=='demo')list.push({key:'event'},{key:'missing',langs:['bg']});
 return list
}
/** Title, description and share picture of an event page, from its own text. */
export function eventHead(event,n){
 if(!event)return {};
 const t=s=>(s||'').split('|')[n]||(s||'').split('|')[0];
 const photo=event.image?.url;
 return {titles:event.title.split('|'),text:(t(event.lead)||t(event.text)).replace(/\s+/g,' ').slice(0,170),image:photo?photo+'?w=1200&h=630&fit=crop&fm=jpg&q=80':''}
}
export const pageFile=({key,slug=''},lang,mode)=>{
 if(mode==='demo')return (key==='home'?'index':key==='event'?'event-'+slug:routes[key][0].replaceAll('/','-'))+(lang==='bg'?'':'.'+lang)+'.html';
 if(key==='missing')return '404.html';
 return 'pages/'+(key==='home'?'home':key==='event'?(slug?'event/'+slug:'event'):routes[key][0])+'.'+lang+'.html'
};
export const inSitemap=page=>meta[page.key].index!==false&&!(page.key==='event'&&!page.slug);
