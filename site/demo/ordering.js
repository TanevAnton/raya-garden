// Only in the clickable copy (npm run build:demo), which has no server: answers
// the table menu (src/qr/menu) in place of /api/qr/. Ordering is open, one dish
// has run out, and an order is taken, accepted after a few seconds and served
// after half a minute. Nothing leaves the browser.
import menu from '../../public/api/qr-menu.json';
const dishes=new Map(menu.categories.flatMap(c=>c.items.map(i=>[i.id,{...i,station:c.station}])));
const taken=new Map(),now=()=>Math.floor(Date.now()/1000);
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Sofia'}).format(new Date());
function row({itemId,variantId,choiceId,qty,note,price},line){
 const dish=dishes.get(itemId),variant=dish.variants.find(v=>v.id===variantId),choice=dish.choices?.options.find(o=>o.id===choiceId);
 const detail=lang=>[variant[lang],choice?.[lang]].filter(Boolean).join(', ');
 return {line,station:dish.station,itemId,variantId,choiceId,nameBg:dish.bg,nameEn:dish.en,detailBg:detail('bg'),detailEn:detail('en'),size:variant.size||'',price,qty,voidQty:0,voidReason:'',note,paidVia:''}
}
const answers={
 state(){
  const until={open:true,closes:'23:00',closesAt:now()+7200};
  return {ok:true,open:true,stations:{kitchen:until,bar:until},reason:null,tables:12,disabledTables:[],serviceDate:today,opens:'12:00',closes:'23:00',opensAt:now()-7200,closesAt:now()+7200,paused:false,payment:'on_site',fiscal:{required:false,ready:true,reason:''},paymentMode:'on_site',paymentsConfigured:false,paymentsTest:false,staffOrders:true,supto:false,tips:true,now:now(),soldOut:['caprese'],menuVersion:menu.version}
 },
 order(tokens,{table,lang,name,lines}){
  const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),total=lines.reduce((sum,l)=>sum+l.price*l.qty,0);
  const order={id:taken.size+1,code:'R-'+token.slice(0,4).toUpperCase(),usn:'',table,status:'new',cancelReason:'',total,orderedTotal:total,voided:0,lang,createdAt:now(),updatedAt:now(),payStatus:'',paidAt:0,tabId:0,guestName:name||'',evening:today,stations:{kitchen:'new',bar:''},refundDue:0,refunded:0,tip:0,tipNet:0,lines:lines.map(row)};
  taken.set(token,order);
  return {ok:true,token,order}
 },
 'order-status':tokens=>({ok:true,now:now(),orders:tokens.filter(t=>taken.has(t)).map(token=>{
  const order=taken.get(token),age=now()-order.createdAt;
  return {...order,status:age<8?'new':age<30?'accepted':'served',token,payUrl:'',receiptUrl:''}
 })})
};
const ask=window.fetch.bind(window);
window.fetch=async(where,how={})=>{
 const [,name,tokens='']=/^\/api\/qr\/([\w-]+)\.php(?:\?t=(.*))?$/.exec(String(where))||[];
 if(!answers[name])return ask(where,how);
 await new Promise(r=>setTimeout(r,400));
 return new Response(JSON.stringify(answers[name](decodeURIComponent(tokens).split(','),how.body&&JSON.parse(how.body))),{headers:{'Content-Type':'application/json'}})
};
