// Everything the build decides, in one place.
//   live     the public website
//   staging  the same site at a private address: nothing is measured, mail goes
//            to a sandbox, rooms open on Clock's own page in a new tab
//   demo     a clickable copy without a server: every form stops before sending
export const MODE=__MODE__,LIVE=MODE==='live',STAGING=MODE==='staging',DEMO=MODE==='demo';
// Set while the build opens each page to save it as ready-made HTML.
export const PRERENDER=!!window.__RAYA_PRERENDER__;
const files=__FILES__,photos=__PHOTOS__;
// Files carry a fingerprint in their name, so browsers may keep them for a
// year and still pick up a replacement at once.
export const file=name=>{
 if(!files[name])console.warn('Missing file '+name);
 return files[name]||''
};
// [[width,address],…] from the smallest to the largest.
export const photo=id=>photos[id];
// The 3D model. The host of the clickable copy serves no binary files, so there
// the build writes the same bytes as text.
export const binary=async name=>{
 const r=await fetch(file(name));
 if(!r.ok)throw Error('Asset not available: '+name);
 return DEMO?Uint8Array.from(atob(await r.text()),c=>c.charCodeAt(0)).buffer:r.arrayBuffer()
};
