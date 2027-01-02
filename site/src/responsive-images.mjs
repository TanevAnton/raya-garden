// Generate directory and gallery previews from the same original stills.
import fs from 'node:fs';
import {createRequire} from 'node:module';
const {createCanvas, loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
fs.mkdirSync('dist/previews',{recursive:true});
for(const f of fs.readdirSync('dist/media').filter(f=>/^[A-Z]\d\d\.(webp|jpg)$/.test(f))){
 const im=await loadImage('dist/media/'+f);
 const w=Math.min(im.width,660),h=Math.round(w*im.height/im.width), canvas=createCanvas(w,h);
 const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,w,h);
 fs.writeFileSync('dist/previews/'+f.split('.')[0]+'.webp',canvas.toBuffer('image/webp',84));
}
