// Small, single-ink illustrations for the guest pages. All marks sit on transparent paper.
const pen=(d,w=1.35,o=1)=>`<path d="${d}" stroke-width="${w}" opacity="${o}"/>`;
const wash=(d,o=.16)=>`<path d="${d}" fill="currentColor" stroke="none" opacity="${o}"/>`;
const place=(art,x,y,angle=0,k=1)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${k})">${art}</g>`;
const reflect=art=>`<g transform="translate(200 0) scale(-1 1)">${art}</g>`;
const asPair=art=>art+reflect(art);
const oval=(x,y,w,h,weight=1.3)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" stroke-width="${weight}"/>`;
const leafShape='M0 0Q-5-7 1-15Q6-7 0 0Z';
const leaf=wash(leafShape,.25)+pen(leafShape,1.08)+pen('M0 0Q1-5 0-10',.7);
const spray=pen('M0 0Q-11-7-26-7M-10-5l-4-4M-16-6l-4 3',1.25)
 +place(leaf,-24,-7,-82,.93)+place(leaf,-14,-9,-41,.83)+place(leaf,-19,-4,-112,.83)+place(leaf,-7,-4,-13,.62);
const flower=()=>{
 const petals='M-2-2Q-4-9 1-8Q5-7 2-3Q9-6 8 0Q7 3 3 2Q7 7 2 8Q0 8-1 4Q-4 10-7 5Q-8 2-4 1Q-10 1-8-4Q-6-7-2-2Z';
 return wash(petals,.11)+pen(petals,1.12)+pen('M-3 0Q-3-4 1-3Q5-2 2 2Q-1 4-1 1Q-1-1 1 0',1.05);
};

function events(){
 const rose=flower();
 return pen('M68 64V42M70 31Q73 22 82 16M92 12C111 6 132 22 132 42V64M73 64V42C73 6 127 6 127 42V64',1.65)
  +pen('M75 41C75 9 125 9 125 41M97 13h7m5 1 3 1m3 2 3 2m3 3 2 2',.84)
  +asPair(pen('M65 70v-5l11-1 1 6M66 67h9M67 43h7M66 45h9M70 49v9M59 73l20-1M23 70q32-1 65 0M41 74l9-1',1.18)
    +pen('M75 49q11-8 12-26M76 43q7-7 9-18M79 69q-5-9-3-20l1-2m-2 10 1 8',1.12)
    +place(spray,60,67,3,1.04)+place(leaf,62,61,-4,.79))
  +pen('M72 21q-10-10-18-8m3 1-5 2M91 7q9-4 15-2M101 26q3-1 5 2 2-4 6-4m-21 7q2 0 4 2 1-3 4-3',1.08)
  +place(spray,69,34,32,.88)+place(leaf,60,48,-27,.82)
  +place(rose,69,35,0,.96)+place(rose,77,20,20,.62)+place(rose,87,13,-15,.82)
  +place(leaf,76,15,-26,.84)+place(leaf,66,21,-4,.7)
  +reflect(place(rose,67,37,21,.78)+place(spray,61,36,26,.80)+place(leaf,64,32,-14,.88)+place(leaf,61,42,-126,.8))
  +place(rose,60,65,41,.75)+place(rose,140,66,-12,.66);
}

function restaurant(){
 const fork=pen('M0 0v9q0 3 3 4l-1 22q2 4 4 0L5 13q3-1 3-4V0M2.7 0v8M5.3 0v8',1.45);
 const knife=pen('M0 0Q-6 7-5 17l3 1-1 18q3 3 4 0V1Z',1.45)+pen('M-1 12v4',.85);
 const glass=pen('M-10 0C-12 8-19 21-4 26Q-1 27-1 31v14q0 3-7 4-6 2 8 3 14-1 8-3-7-1-7-4V31q0-4 3-5C19 21 12 8 10 0',1.52)
  +oval(0,0,10,1.8,1.22)+wash('M-12 14Q0 11 12 14Q12 24 0 26Q-12 24-12 14Z',.19)
  +pen('M-12 14q12-3 24 0M-12 14q11 3 24 0M-8 5l-1 6m14 11q4-3 4-6',1.08)
  +pen('M-8 17l2 4m0-4 3 6m0-5 3 5M1 18l1 3',.85);
 return pen('M8 62l35 1M27 67h28m-8 3 32 1m47-2 33-1m-15-3 45-1M111 73h22m-63 2 38-1',1.02,.75)
  +place(spray,41,58,25,.89)+reflect(place(spray,38,61,40,1.05))
  +place(fork,49,26,8,.95)+place(knife,132,27,-7,.96)+place(glass,154,6,0,.99)
  +oval(91,46,36,15,1.58)+oval(91,46,33,12.9,.84)+oval(91,46,25,9.1,1.15)
  +pen('M55 46Q57 64 91 65T127 46M72 63q3 6 19 6t19-6',1.33)
  +pen('M62 50q3 4 11 5m33-18q11 2 14 6M80 66l8 1m3 0 11-1',.84)
  +place(spray,102,45,-22,.64)
  +pen('M68 24q-6-5 1-9m4 10q-4-5 2-12t-1-10m4 23q-2-3 2-8',1.18,.85);
}

function winery(){
 const blade='M0 0Q-6-6-13-5l2 3-8 1 4 4-9 3 7 3-2 4 8-1-8 10 6-1-2 6 9-3 3 6 4-6 9 4-2-5 5 1-5-11 8 2-1-4 6-1-6-5 2-2-10-2 2-3Q3-4 0 0Z';
 const vine=wash(blade,.09)+pen(blade,1.32)
  +pen('M0-4Q-5 9-3 27M-2 6l-15 1m14 1 14 12M-2 6l17 1M-3 12l-10 8',1.1)
  +pen('M-8 6l-5-5m1 6-4 3m24-3 4-3m-7 3 7 3M-3 20l-7 3m8-6 7 6M3 13l1 5M5 15l4 4M-7 15l-5 1',.84);
 const fruit=wash('M-5-1Q-3 4 5 0Q5 6 0 6T-5-1Z',.23)
  +oval(0,0,5.9,6.1,1.39)+pen('M-3-1q0-2 2-2m0 7q4 0 4-4',.86);
 const grapes=[[75,31,.91],[87,30,1],[100,29,1.02],[113,30,.97],[125,32,.87],
 [81,41,.96],[94,41,1.02],[107,41,1],[119,42,.95],[88,52,.97],[101,52,1.07],[114,53,.86],
 [95,63,.93],[107,64,.92],[101,73,.8]];
 return pen('M46 11C67-2 78 19 100 14Q125 6 152 12M100 14q-1 6 0 9M91 15Q84 16 81 25m23-12q12 4 14 12',1.63)
  +pen('M81 13C109 21 117-1 151 10M107 13q11-1 15 11M75 24Q63 16 70 9M132 20q4-10 12-9',1.04)
  +place(vine,46,11,13,1.04)+place(vine,152,12,-16,1.03)
  +pen('M69 9Q63 15 65 34T57 48q-6 0-4-5 2-3 4 0M168 12q22 1 18 15-2 5-7 2-4-5 2-5M135 18q-5 5-2 14t-5 15q-6 2-4 6t4-1',1.1)
  +grapes.map(([x,y,k])=>place(fruit,x,y,0,k)).join('');
}

export function vignette(key){
 const draw={events,restaurant,winery}[key];
 if(!draw)return '';
 return `<svg class="rgVignette" viewBox="0 0 200 80" aria-hidden="true" focusable="false" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none">${draw()}</svg>`;
}
