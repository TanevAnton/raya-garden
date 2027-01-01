// Original copperplate-style olive fronds for the margins.
import fs from 'node:fs';
const leaves=Array.from({length:11},(_,i)=>{
 const t=.08+i*.076;
 return `<path opacity=".6" stroke-width=".58" d="M ${90*t} ${-11.5*Math.sin(Math.PI*t)} Q ${t*83} ${-3-13*Math.sin(t*3)} ${t*83-5} ${-8-18*Math.sin(t*2.7)} M ${90*t} ${-11.5*Math.sin(Math.PI*t)} Q ${t*97} ${.6-10*Math.sin(t*2.2)} ${t*94+10} ${3+4*Math.sin(t*4)}"/>`
}).join('');
const leaf=`<g id="leaf" stroke-linejoin="round"><path d="M0 0C14 -28 65 -36 90 -1Q47 15 0 0Z" stroke-width="1.25"/><path d="M0 0Q41 -23 90 -1" stroke-width=".92"/><g clip-path="url(#cut)">${leaves}</g></g>`;
const use=(x,y,a,z=1,flip=1)=>`<use href="#leaf" transform="translate(${x} ${y}) rotate(${a}) scale(${z} ${flip*z})"/>`;
const sprig=`<g id="olive"><path d="M0 0 Q91 -16 190 -5 T372 -25 M0 3 Q78 -11 186 -2 T372 -25" stroke-width="1.05"/>
${use(36,-4,-57,1.3)}${use(64,-6,39,1.16,-1)}${use(112,-7,-37,1.38)}${use(144,-5,50,1.05,-1)}${use(193,-4,-56,1.06)}${use(229,-2,29,1.33,-1)}
${use(247,-2,-37,1.28)}${use(292,-6,14,1.18,-1)}${use(330,-13,-50,.88)}${use(366,-23,-7,1.22)}
<path d="M110 -5Q127 7 125 23M247 -4Q286 -5 282 -26M229 -2Q256 0 257 31"/><ellipse cx="125" cy="36" rx="8" ry="13"/><ellipse rx="7" ry="11" cx="282" cy="-37"/><ellipse rx="7" ry="12" cx="257" cy="41"/></g>`;
fs.writeFileSync('dist/media/bough.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 505 580" fill="none" stroke="#cfac78" stroke-linecap="round"><defs><clipPath id="cut"><path d="M0 0C14 -28 65 -36 90 -1Q47 15 0 0Z"/></clipPath>${leaf}${sprig}</defs>
<path stroke-width="2.3" d="M-19 590Q130 449 167 341Q194 268 254 192M-6 590Q130 464 173 340Q201 264 254 192"/>
<use href="#olive" transform="translate(128 425) rotate(-64) scale(.93)"/>
<use href="#olive" transform="translate(150 384) rotate(-23) scale(.78)"/>
<use href="#olive" transform="translate(28 545) rotate(-88) scale(.74)"/>
<use href="#olive" transform="translate(74 490) rotate(3) scale(.88)"/>
${use(188,299,-11,.92)}${use(217,243,-34,1.18)}${use(184,294,-88,.95)}
</svg>`)
