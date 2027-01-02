// Content the team edits themselves in the content editor (Sanity Studio):
// room prices, offers, event pages, the PDF files, what is different in the
// restaurant these days (studio/schemas/restaurantNow.js), and the texts and
// photographs of the pages (siteTexts.js, sitePhotos.js). Of those only what
// was changed is kept there; everything else is in the code.
//
// The build asks for it once and puts the answers into the pages. The browser
// asks again after the page is up, so an edit shows without a new build. If
// the editor cannot be reached, the page simply keeps what it was built with.
import {site,pdf,reach} from './config.js';

// Event pages that are still switched on in the editor although the event is
// over. They keep their address but are not advertised anywhere.
export const archived=slug=>slug==='nova-godina-2027';

const picture='{"url":asset->url,"w":asset->metadata.dimensions.width,"h":asset->metadata.dimensions.height}';
const pictureFramed='{"url":asset->url,"w":asset->metadata.dimensions.width,"h":asset->metadata.dimensions.height,crop,hotspot}';
export const question=`{
"rooms":*[_type=="room"]{"slug":slug.current,price},
"offers":*[_type=="specialOffer"&&active==true]|order(order asc){"id":_id,tag,title,text,validFrom,validTo,ctaLink,"image":image${picture}},
"events":*[_type=="eventPage"&&active==true&&defined(slug.current)]|order(order asc){"slug":slug.current,menuTitle,eyebrow,title,subtitle,intro,highlights,priceText,"image":heroImage${picture},"photos":gallery[]{title,text,"main":image${picture},"more":extraImages[]${picture}},"files":offerPdfs[]{label,"url":pdf.asset->url}},
"files":*[_type=="siteSettings"][0]{"menu":menuPdf.asset->url,"wines":wineListPdf.asset->url,"weddings":weddingsBrochurePdf.asset->url,"corporate":corporateBrochurePdf.asset->url},
"reach":*[_type=="siteSettings"][0]{phone,email,"instagram":instagramUrl,"facebook":facebookUrl,"map":googleMapsUrl,"winery":wineryUrl},
"texts":*[_type=="siteTexts"][0].texts[]{id,bg,en,ro},
"photos":*[_type=="sitePhotos"][0].photos[]{id,alt,"image":image${pictureFramed}},
"album":*[_type=="sitePhotos"][0].album[]{group,alt,"image":image${pictureFramed}},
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
// A photograph as it was framed in the editor: what is cut off at the edges, and
// the spot that has to stay in view whatever the shape of the frame.
const part=v=>Math.min(1,Math.max(0,+v||0));
function framed(p){
 const whole=photo(p);if(!whole||!whole.w||!whole.h)return null;
 const c=p.crop||{},left=part(c.left),top=part(c.top),wide=1-left-part(c.right),high=1-top-part(c.bottom);
 if(wide<.05||high<.05)return whole;
 const cut=wide<1||high<1,w=Math.round(whole.w*wide),h=Math.round(whole.h*high),spot=p.hotspot&&[part((part(p.hotspot.x)-left)/wide),part((part(p.hotspot.y)-top)/high)].map(x=>Math.round(x*100));
 return {url:whole.url,w,h,...(cut?{rect:[Math.round(whole.w*left),Math.round(whole.h*top),w,h].join()}:{}),...(spot?{spot}:{})}
}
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

// A number, an address or a link with a slip in it must not reach the site.
// The editor checks with the same rules (studio/schemas/siteSettings.js).
export const sound={phone:/^\+359( ?\d){8,9}$/,email:/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/,instagram:/^https:\/\/(www\.)?instagram\.com\/\S+$/,facebook:/^https:\/\/(www\.)?facebook\.com\/\S+$/,map:/^https:\/\/\S+$/,winery:/^https:\/\/\S+$/};
/** What the editor answered, checked and in the form the pages use. */
export function shape(raw,fallback){
 const texts=Object.fromEntries((raw.texts||[]).filter(x=>x?.id).map(x=>[String(x.id),[plain(x.bg),plain(x.en),plain(x.ro)]]).filter(([,all])=>all.some(Boolean)));
 const photos=Object.fromEntries((raw.photos||[]).filter(p=>p?.id).map(p=>[String(p.id),{...framed(p.image),alt:three(p.alt)}]).filter(([,p])=>p.url));
 const album=(raw.album||[]).map(p=>({group:String(p?.group||''),alt:three(p?.alt),...framed(p?.image)})).filter(p=>p.url);
 const rooms=slugs.map((slug,i)=>{
  const price=Number(raw.rooms?.find(r=>r?.slug===slug)?.price);
  // A typing slip must not sell a room for 9 euro or 9 000.
  return {slug,price:price>=30&&price<=1500?price:fallback.rooms[i].price}
 });
 const files=Object.fromEntries(Object.keys(fallback.files).map(k=>[k,document(raw.files?.[k])||fallback.files[k]]));
 const offers=(raw.offers||[]).map(o=>({id:plain(o.id),tag:three(o.tag),title:three(o.title),text:three(o.text),from:day(o.validFrom),to:day(o.validTo),link:safeLink(o.ctaLink),image:photo(o.image)})).filter(o=>o.title);
 const events=(raw.events||[]).map(e=>({slug:String(e.slug||''),menu:three(e.menuTitle)||three(e.title),eyebrow:three(e.eyebrow),title:three(e.title),lead:three(e.subtitle),text:three(e.intro),points:lines(e.highlights),price:three(e.priceText),image:photo(e.image),photos:(e.photos||[]).map(p=>({title:three(p?.title),text:three(p?.text),images:[photo(p?.main),...(p?.more||[]).map(photo)].filter(Boolean)})).filter(p=>p.images.length),files:(e.files||[]).map(f=>({name:three(f?.label),url:document(f?.url)})).filter(f=>f.url)})).filter(e=>e.title&&/^[a-z0-9-]+$/i.test(e.slug));
 const ways=Object.fromEntries(Object.keys(sound).map(k=>{const v=String(raw.reach?.[k]??'').trim();return [k,sound[k].test(v)?v:fallback.reach[k]]}));
 return {rooms,files,offers,events,texts,photos,album,reach:ways,now:restaurant(raw.now)}
}
export const builtIn={
 rooms:slugs.map((slug,i)=>({slug,price:[89,99,149][i]})),
 files:{menu:pdf(site.docs.menu),wines:pdf(site.docs.wines),weddings:pdf(site.docs.weddings),corporate:pdf(site.docs.corporate)},
 offers:[],events:[],texts:{},photos:{},album:[],reach,now:restaurant()
};
// An offer is shown from its first to its last day, by Bulgarian time.
export const running=(offer,today)=>(!offer.from||offer.from<=today)&&(!offer.to||offer.to>=today);
