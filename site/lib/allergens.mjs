// Ties every dish of the website's menu (src/menu-full.json) to the same dish
// in the menu of the table ordering (public/api/qr-menu.json), takes the
// allergens from there, and stops the build if a price or a portion differs:
// a guest must not read one price at home and another at the table.
import fs from 'node:fs';
const ids={
 'Салати':['raya-salad','caprese','caesar','caesar','shepherds-salad','elena-ham-salad','burrata-salad','green-apple-salad','greek-salad','bulgarian-salad','provence-salad'],
 'Риба':['beluga-fillet','crispy-sturgeon','salmon-trout','carp-cutlet','seabass','salmon-parmesan','fish-plate'],
 'Премиум':['wagyu-striploin','wagyu-ribeye','wagyu-tenderloin','wagyu-meatballs','wagyu-lukanka','sturgeon-caviar','sturgeon-caviar'],
 'Супи':['fish-soup','beef-soup'],
 'Разядки':['tarama','red-pepper-cheese-mousse','salmon-philadelphia-mousse','mix-starters'],
 'Топли предястия':['crispy-squid','grilled-squid','shrimps-tempura','pan-fried-shrimps','beef-tongue','baked-vegetables-pesto','spinach-meatballs'],
 'Паста и ризото':['tagliatelle-bolognese','tagliatelle-carbonara','tagliatelle-burrata','tagliatelle-alfredo-chicken','tagliatelle-alfredo-shrimps','vegetable-risotto','chicken-risotto'],
 'Грил':['veal-cutlet','tenderloin-steak','fresh-sudzhuk','adana-kebab','royal-pork-cutlet','juicy-sausages','homemade-meatballs','kebabcheta','chicken-fillet','mix-grill-platter','pork-loin','pork-neck','pork-ribs','marbled-pork','pork-medallions'],
 'Сандвичи':['raya-burger','bbq-chicken-tortilla','prosciutto-burrata-sandwich'],
 'Гарнитури':['french-fries','potato-chips','homemade-potatoes','roasted-vegetables'],
 'Мезета':['elena-ham','elena-fillet','kaiserovan-neck','elena-sudzhuk','cold-cuts-platter'],
 'Хляб':['homemade-bread','ciabatta'],
 'Десерти':['cheesecake','chocolate-souffle','kazan-dibi','pavlova','tiramisu','eclair','french-country-cake','ice-cream']
};
// The printed menu lists the prawns under molluscs (14) only. Prawns are
// crustaceans (2), so that is shown as well. To be confirmed by the chef.
const also={'shrimps-tempura':[2],'pan-fried-shrimps':[2]};
const file=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
export function allergensOfDishes(menu=file('../src/menu-full.json'),table=file('../../public/api/qr-menu.json')){
 const dishes=new Map(table.categories.flatMap(c=>c.items).map(d=>[d.id,d])),differ=[];
 const list=menu.map(([heading,...items])=>{
  const course=heading.split('|')[0],known=ids[course]||[];
  if(known.length!==items.length)differ.push(`${course}: ${items.length} dishes on the site, ${known.length} in lib/allergens.mjs`);
  return items.map(([name,,weight,price],i)=>{
   const dish=dishes.get(known[i]),title=course+' / '+name.split('|')[0],cents=Math.round(parseFloat(price.replace(',','.'))*100);
   if(!dish){differ.push(title+': not in the table ordering');return []}
   if(!dish.variants.some(v=>v.price===cents&&parseFloat(v.size)===weight))differ.push(`${title}: ${price} € for ${weight} on the site, ${dish.variants.map(v=>(v.price/100).toFixed(2)+' € for '+v.size).join(' or ')} at the table`);
   return [...new Set([...(also[dish.id]||[]),...(dish.allergens||[])])].sort((a,b)=>a-b)
  })
 });
 return {list,differ}
}
