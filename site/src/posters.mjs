// Run with node src/posters.mjs after changing the geometry or the opening camera.
import {createRequire} from 'node:module'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
import {unpack,lighting,cpu} from './render.js'
import {home,views,cameraView} from './scene.js'
import {shot} from './flight.js'
import {PerspectiveCamera} from 'three'
import {gunzipSync} from 'node:zlib'
import fs from 'node:fs'
const f=gunzipSync(fs.readFileSync('dist/estate.bin'))
const data=unpack(f.buffer.slice(f.byteOffset,f.byteOffset+f.length)),lights=JSON.parse(fs.readFileSync('dist/fixtures.json'));
data.ground=gunzipSync(fs.readFileSync('dist/ground.bin'));
data.occlusion=gunzipSync(fs.readFileSync('dist/relief.bin'));
const c=createCanvas(1,1),draw=cpu(c,data,lights);
const camera=new PerspectiveCamera(35,1,.48,650)
const out=process.env.STILL_DIR;
const sign=[-.285,-.029,6.99,-4.40,7.225,8.7,6.38,1.14];
const shots=[[home,2000,1290,'open'],[home,912,1848,'phone'],[sign,1880,1190,'sign'],[[-.16,-.02,6.03,-4.40,7.10,8.7,6.65,.9],920,1880,'sign-portrait']];
if(out)shots.push(...[.91,1.9,2.9].map((p,i)=>[shot(p).pose,1040,686,'visit'+i,shot(p)]), ...views.map((v,i)=>[v,1030,660,'view'+i]),[home,1200,780,'panorama']);
for(const [state,w,h,name,fly] of shots){
 const dst=createCanvas(w,h),ctx=dst.getContext('2d');
 const light=fly?.light||[0,1,0];
 const look=lighting(state,light,cameraView(camera,state,w,h,false,fly?.fit,fly?.anchor));
 const sh=Math.max(w*.59,h*.78),sw=sh*2;
 const frameX=w/h<.94 ? w*.826-sw*.735 : (w-sw)*.5;
 const sx=Math.max(w-sw,Math.min(0,frameX+Math.sin(state[0]-home[0])*Math.min(w*.07,(sw-w)*.30)));
 for(let i=0;i<3;i++)if(light[i]){
    ctx.globalAlpha=light[i]/light.slice(0,i+1).reduce((a,b)=>a+b,0);
    ctx.drawImage(await loadImage('dist/media/mood'+i+'.webp'),sx,Math.min(0,h*Math.min(.411,Math.max(w/h<.94?.252:.203,look.horizon+.042))-.44*sh),sw,sh);
 }
 ctx.globalAlpha=1;
 draw(camera,w,h,look);ctx.drawImage(c,0,0);
 if(/^(view|visit|panorama)/.test(name))fs.writeFileSync(out+'/'+name+'.jpg',dst.toBuffer('image/jpeg',96));
 else fs.writeFileSync("dist/media/"+name+".webp",dst.toBuffer("image/webp",name.startsWith('sign')?92:88));
}

await import('./study-posters.mjs');
