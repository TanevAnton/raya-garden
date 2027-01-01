// Content the team edits themselves in the content editor (Sanity Studio):
// room prices, offers, event pages, the PDF files, and what is different in the
// restaurant these days (studio/schemas/restaurantNow.js).
//
// The build asks for it once and puts the answers into the pages. The browser
// asks again after the page is up, so an edit shows without a new build. If
// the editor cannot be reached, the page simply keeps what it was built with.
import {site,pdf} from './config.js';

// Event pages that are still switched on in the editor although the event is
// over. They keep their address but are not advertised anywhere.
export const archived=slug=>slug==='nova-godina-2027';

const picture='{"url":asset->url,"w":asset->metadata.dimensions.width,"h":asset->metadata.dimensions.height}';
export const question=`{
"rooms":*[_type=="room"]{"slug":slug.current,price},
"offers":*[_type=="specialOffer"&&active==true]|order(order asc){"id":_id,tag,title,text,validFrom,validTo,ctaLink,"image":image${picture}},
"events":*[_type=="eventPage"&&active==true&&defined(slug.current)]|order(order asc){"slug":slug.current,menuTitle,eyebrow,title,subtitle,intro,highlights,priceText,"image":heroImage${picture},"photos":gallery[]{title,text,"main":image${picture},"more":extraImages[]${picture}},"files":offerPdfs[]{label,"url":pdf.asset->url}},
"files":*[_type=="siteSettings"][0]{"menu":menuPdf.asset->url,"wines":wineListPdf.asset->url,"weddings":weddingsBrochurePdf.asset->url,"corporate":corporateBrochurePdf.asset->url},
"now":*[_type=="restaurantNow"][0]{garden,busy,"closed":closed[]{from,to},"week":week{from,to,"dishes":dishes[]{name,note,price}},"changes":changes[]{dish,price,outUntil}}
}`.replace(/\n/g,'');
export const contentUrl=`https://${site.sanity.project}.apicdn.sanity.io/v${site.sanity.version}/data/query/${site.sanity.dataset}?perspective=published&query=${encodeURIComponent(question)}`;

// The site keeps its texts as "bg|en|ro". A language left empty in the editor
// falls back to English, then to Bulgarian, as on the current site.
const plain=v=>typeof v==='string'?v.replaceAll('|','/').trim():'';
export const three=v=>{
 if(!v)return '';
 if(typeof v==='string')return plain(v);
 const bg=plain(v.bg),en=plain(v.en)||bg,ro=plain(v.ro)||en;
 return (bg||en)+'|'+en+'|'+ro
};
// Short lists are kept as one list per language.
const lines=v=>{const most=Math.max(0,...['bg','en','ro'].map(l=>v?.[l]?.length||0));return Array.from({length:most},(_,i)=>three({bg:v.bg?.[i],en:v.en?.[i],ro:v.ro?.[i]})).filter(Boolean)};
const safeLink=v=>/^(https:\/\/|\/(?!\/)|#|tel:|mailto:)/.test(v||'')?v:'';
const photo=p=>p&&/^https:\/\/cdn\.sanity\.io\//.test(p.url||'')?{url:p.url,w:+p.w||0,h:+p.h||0}:null;
const day=v=>/^\d{4}-\d{2}-\d{2}/.test(v||'')?v.slice(0,10):'';
const document=v=>/^https:\/\/cdn\.sanity\.io\/files\/.+\.pdf$/.test(v||'')?v:'';
const slugs=['standard','standard-city','deluxe'];
const euro=v=>v>=.5&&v<=500?Number(v).toFixed(2).replace('.',','):'';
const period=p=>{const from=day(p?.from),to=day(p?.to)||from;return from&&to>=from?{from,to}:null};
function restaurant(raw){
 const n=raw||{},week=period(n.week),dishes=(n.week?.dishes||[]).map(d=>({name:three(d?.name),note:three(d?.note),price:euro(d?.price)})).filter(d=>d.name);
 return {
  garden:['open','closed'].includes(n.garden)?n.garden:'',closed:(n.closed||[]).map(period).filter(Boolean),busy:(n.busy||[]).map(day).filter(Boolean),
  week:week&&dishes.length?{...week,dishes}:null,
  changes:Object.fromEntries((n.changes||[]).filter(c=>c?.dish).map(c=>[c.dish,{price:euro(c.price),until:day(c.outUntil)}]))
 }
}

/** What the editor answered, checked and in the form the pages use. */
export function shape(raw,fallback){
 const rooms=slugs.map((slug,i)=>{
  const price=Number(raw.rooms?.find(r=>r?.slug===slug)?.price);
  // A typing slip must not sell a room for 9 euro or 9 000.
  return {slug,price:price>=30&&price<=1500?price:fallback.rooms[i].price}
 });
 const files=Object.fromEntries(Object.keys(fallback.files).map(k=>[k,document(raw.files?.[k])||fallback.files[k]]));
 const offers=(raw.offers||[]).map(o=>({id:plain(o.id),tag:three(o.tag),title:three(o.title),text:three(o.text),from:day(o.validFrom),to:day(o.validTo),link:safeLink(o.ctaLink),image:photo(o.image)})).filter(o=>o.title);
 const events=(raw.events||[]).map(e=>({slug:String(e.slug||''),menu:three(e.menuTitle)||three(e.title),eyebrow:three(e.eyebrow),title:three(e.title),lead:three(e.subtitle),text:three(e.intro),points:lines(e.highlights),price:three(e.priceText),image:photo(e.image),photos:(e.photos||[]).map(p=>({title:three(p?.title),text:three(p?.text),images:[photo(p?.main),...(p?.more||[]).map(photo)].filter(Boolean)})).filter(p=>p.images.length),files:(e.files||[]).map(f=>({name:three(f?.label),url:document(f?.url)})).filter(f=>f.url)})).filter(e=>e.title&&/^[a-z0-9-]+$/i.test(e.slug));
 return {rooms,files,offers,events,now:restaurant(raw.now)}
}
export const builtIn={
 rooms:slugs.map((slug,i)=>({slug,price:[89,99,149][i]})),
 files:{menu:pdf(site.docs.menu),wines:pdf(site.docs.wines),weddings:pdf(site.docs.weddings),corporate:pdf(site.docs.corporate)},
 offers:[],events:[],now:restaurant()
};
// An offer is shown from its first to its last day, by Bulgarian time.
export const running=(offer,today)=>(!offer.from||offer.from<=today)&&(!offer.to||offer.to>=today);
