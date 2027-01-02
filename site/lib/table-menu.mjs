// Ties the website's menu, drinks and wine list (src/*-full.json) to the same
// things in the menu of the table ordering (public/api/qr-menu.json). From
// there come the allergens, and tonight what ran out (src/at-table.js). The
// build stops if a price or a portion differs: a guest must not read one price
// at home and another at the table.
import fs from 'node:fs';
// The number is the place in the list on the site; 0 in place of a name: only on the site.
const ids={
 menu:{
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
 },
 drinks:{
  'Топли напитки':['illy-coffee','illy-decaf','twinings-tea','nescafe-3in1','cappuccino','milk-nescafe','milk-or-creamer','honey'],
  'Безалкохолни':['homemade-lemonade','homemade-lemonade','fruit-lemonade','fruit-lemonade','fresh-juice','coca-cola-products','cappy-juice','ice-tea','red-bull','perrier','devin-crystal','san-bernardo-500','san-bernardo-sparkling','san-bernardo-750'],
  'Ракия':['golden-hands-chardonnay-rakia','burgaska-muscat','pomoriiska-muscat','troyan-slivova-3','straldjanska-muscat','burgas-63','old-slivova-troyan','pear-rakiya','burgas-63-barrel','starosel-thracian-gold','troyanska-slivova-25'],
  'Водка':['finlandia','absolut-blue','smirnoff','ostoya','reyka','grey-goose','beluga-vodka'],
  'Джин':['beefeater','bombay-sapphire','hendricks'],
  'Анасонови':['plomari','babadzim','pernod'],
  'Уиски':['bushmills','jameson','johnnie-walker','jim-beam','jack-daniels','glenfiddich-12','chivas-12','dimple-15','johnnie-walker-12','chivas-18','bushmills-10','talisker-10','glenlivet-15','glenfiddich-18','ballantines-21'],
  'Коняк':['metaxa-5','hennessy','courvoisier'],
  'Дижестиви':['baileys','martini','marie-brizard-menthe','jagermeister','limoncello','branca-menta'],
  'Ром':['barcelo-imperial-10','captain-morgan'],
  'Бира':['stella-artois-draft','stella-artois-draft','staropramen-draft','staropramen-draft','becks','staropramen-non-alcohol','staropramen','madri','leffe-blond','corona-extra','heineken','franziskaner']
 },
 // At the table there are twelve bottles. Two are left out here until the team
 // says which is right: „Гранд Резерва Рубин 2021“ (the wine list says 2020)
 // and „Резерва Рубин“ (not in the wine list).
 wines:{
  'Бели вина':[0,0,0,0,0,0,0,0,'golden-hands-sauvignon-blanc',0,0,'golden-hands-chardonnay','3-blend-reserve-white',0,0,0,0,0,0,0],
  'Розе':['raya-garden-rose','art-of-assemblage-rose',0,0,0,0,0,0,0],
  'Червени вина':[0,0,0,0,0,'golden-hands-gamza',0,0,'golden-hands-cabernet-franc',0,0,0,'3-blend-reserve-red',0,0,0,0],
  'Енотечни червени вина':[0,0,0,0,0],
  'Пенливи вина':['petnat',0,'moet-chandon-brut-imperial',0,0,0]
 }
};
// What the printed menu leaves out although the dish's own name or description
// says it. Shown on the website as well, because a guest with an allergy reads
// "not listed" as "not in it". The chef has the list to confirm; the answer then
// goes into qr-menu.json, for the table too, and the line here can go.
const also={
 'shrimps-tempura':[1,2], // batter; prawns are crustaceans, the menu has only molluscs
 'pan-fried-shrimps':[2],
 'red-pepper-cheese-mousse':[1],'salmon-philadelphia-mousse':[1], // served with bruschette
 'adana-kebab':[1], // flatbread
 'bbq-chicken-tortilla':[3], // mayonnaise dressing
 'prosciutto-burrata-sandwich':[8], // pesto, listed with nuts in every other dish
 'cold-cuts-platter':[7], // cheeses
 'tiramisu':[1] // sponge fingers
};
const file=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const shown={menu:'../src/menu-full.json',drinks:'../src/drinks-full.json',wines:'../src/wine-full.json'};
/** ids        {menu,drinks,wines}: the name of each row in the table ordering, 0 where it has none
 *  allergens  of each dish, in the order of menu-full.json
 *  differ     what the two menus disagree about, in words */
export function tableMenu(lists={},table=file('../../public/api/qr-menu.json')){
 const things=new Map(table.categories.flatMap(c=>c.items).map(d=>[d.id,d])),differ=[],allergens=[],out={};
 for(const key of Object.keys(shown))out[key]=(lists[key]||file(shown[key])).map(([heading,...items])=>{
  const course=heading.split('|')[0],known=ids[key][course]||[];
  if(known.length!==items.length)differ.push(`${course}: ${items.length} on the site, ${known.length} in lib/table-menu.mjs`);
  const has=items.map(([name,,portion,price],i)=>{
   if(!known[i]&&key==='wines')return [];
   const thing=things.get(known[i]),title=course+' / '+name.split('|')[0],cents=Math.round(parseFloat(price.replace(',','.'))*100);
   if(!thing){differ.push(title+': not in the table ordering');return []}
   // Wines have no size at the table: a bottle.
   if(!thing.variants.some(v=>v.price===cents&&(key==='wines'&&!v.size||parseFloat(v.size)===portion)))differ.push(`${title}: ${price} € for ${portion} on the site, ${thing.variants.map(v=>(v.price/100).toFixed(2)+' € for '+v.size).join(' or ')} at the table`);
   return [...new Set([...(also[thing.id]||[]),...(thing.allergens||[])])].sort((a,b)=>a-b)
  });
  if(key==='menu')allergens.push(has);
  return items.map((x,i)=>known[i]||0)
 });
 return {ids:out,allergens,differ}
}
