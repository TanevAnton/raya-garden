// A pen-and-ink study of the hill skyline, shared between the four day views.
const roofs=[[23,78,1],[37,75,.77],[48,82,.9],[62,84,.8],[82,81,.78],[95,75,.84],[108,79,.87],[121,67,.91],[138,71,.77],[151,78,.97],[167,83,1],[184,87,.82],[201,88,.87],[216,93,.83],[72,92,.79],[92,92,.84],[108,89,1.08],[128,90,.98],[141,88,.77],[153,93,1.03],[181,97,1.1],[349,91,.83],[367,84,.94],[379,79,.84],[393,77,.78],[492,79,1],[509,87,.91],[534,85,.93],[555,92,.77]];
const pines=[[13,95,.9],[19,96,.68],[78,88,.52],[89,76,.73],[114,75,.47],[149,79,.84],[163,86,.74],[197,91,.56],[211,95,.68],[224,103,.5],[264,109,.42],[332,103,.51],[343,102,.83],[362,92,.51],[393,77,.66],[406,68,.52],[486,71,.76],[497,80,.54],[517,84,.95],[525,89,.63],[548,92,1],[566,97,.7],[572,99,.92]];
const repeat=(arr,id)=>arr.map(([x,y,k])=>`<use href="#${id}" transform="translate(${x} ${y}) scale(${k})"/>`).join('');
export function skyline(){return `<svg aria-hidden="true" focusable="false" class="rgHills" viewBox="0 0 590 120" stroke="currentColor" fill="none" stroke-width="1.18" stroke-linecap="round" stroke-linejoin="round">
 <defs>
   <g id="rgRoof" fill="var(--sheet)">
     <path d="M0 12V1h14v11M-2 2l6-6h8l5 6H-2Zm8-5 4 5m-2 0v9m-6-6v2m3-2v2m6-2v2"/>
     <path d="M3-2h10M1 0h14M1 10h6" stroke-width=".58"/>
   </g>
   <g id="rgCypress"><path fill="currentColor" stroke-width="0" d="M0-33Q-7-8-2-2L0 0 2-2Q6-10 0-33"/><path d="M0-17V2"/></g>
 </defs>
 <g class="rgSun"><circle cx="296" cy="68" r="29" fill="currentColor" stroke="none" opacity=".8"/>
   ${Array.from({length:31},(_,i)=>`<path d="M296 35v-${i%2?7:13}" stroke-width="1" transform="rotate(${-112.5+i*7.5} 296 68)"/>`).join('')}
 </g>
 <g opacity=".65" stroke-width="1.3">
   <path d="M24 72Q55 58 76 63T119 58Q141 49 160 58T199 65Q216 53 239 59T281 70Q317 43 347 55T410 46Q443 38 462 51T516 58T567 76"/>
   <path d="M177 66q46-5 92 14m37-15q34-17 84-2m108 3q24-2 46 7M38 71q15-9 42-4"/>
 </g>
 <path fill="var(--sheet)" d="M2 85Q80 66 138 61T255 77Q268 82 281 79L330 65Q357 57 381 64L440 47Q466 43 482 62L548 80 588 92V118H2" stroke="none"/>
 <path d="M9 85Q48 65 96 76L132 60Q154 54 192 70T254 78Q267 82 281 79L330 65Q346 59 381 64L443 47M464 53L548 80 583 91"/>
 <path d="M217 76q32 20 73 4t56-11m-79 19q34-4 60-16m-142 4q27 3 48 13m-10 3q33 5 54-1M360 69q-26-2-54 15m30-5-26 9" opacity=".68"/>
 <path d="M394 82V71h5v-6h11v-3h7v-4h13v-3h25v3h12v5h5v3h7v5h8v6m-68-17V46l5-4 6 4v9m-8 0v-4m4 3v-4m7 4V42h17v13M435 42V31l6-9 6 9v11m-6-20v-7m-2 3h4m-7 14h10m-9 9v-5m4 5v-5m4 5v-5m7 19V48l4-4 5 4v10m-26-11v4m4-4v4m5-4v4m4-4v4"/>
 <path d="M400 75l31-13 22-2 32 16m-85 3 32-13 22-3 21 12m-76 9q28-16 65-10M207 39q6-1 10 5 2-6 10-7m-38 10q5-1 8 3 2-4 6-4m151-13q5-2 9 2 4-6 10-6"/>
 ${repeat(roofs,'rgRoof')}${repeat(pines,'rgCypress')}
 <path fill="var(--sheet)" d="M0 87Q42 91 56 98C93 107 110 93 140 95S211 111 255 105Q343 97 388 90C427 84 475 77 512 93T590 92V120H0" stroke="none"/>
 <path d="M6 88q26 0 50 10C93 107 110 93 140 95S211 111 255 105Q343 97 388 90C427 84 475 77 512 93T586 93M46 99q39 9 85 1m19 1q57 12 114 8t124-13q81-11 110-5m-28-1 44 12m-158-1 82-8m-192 20q58-1 93-6"/>
</svg>`}
