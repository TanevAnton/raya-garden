// First frames reuse the renderer, lens and neutral poses of the live studies.
import * as T from 'three';
import {wedding} from './jewellery.js';
import {suites} from './suites.js';
import {vintage} from './vintage.js';
import {counter,wineView} from './counter.js';
import {lightMap} from './cellar-light.mjs';
import {soft} from './soft.js';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const {createCanvas,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
globalThis.Path2D=Path2D;
fs.mkdirSync('dist/previews',{recursive:true});
for(const key of process.argv.includes('--wine')?['wine']:['rings','wine','room0','room1','room2']){
  const wine=key==='wine',room=key.startsWith('room');
  const obj=wine?vintage(T):room?suites(T,+key.at(-1)):wedding(T);
  const scene=new T.Scene(),group=new T.Group();
  scene.add(group);group.add(obj);
  const b=new T.Box3().setFromObject(obj),v=b.getSize(new T.Vector3());
  group.position.copy(b.getCenter(new T.Vector3())).negate();
  if(room)scene.userData.roomLighting={...obj.userData.lighting,night:false,offset:group.position};
  const W=wine?760:room?700:390,H=wine?800:room?502:301;
  const a=W/H,diag=Math.hypot(v.x,v.z);
  const span=room?Math.max(diag/a,v.y*Math.cos(.51)+diag*Math.sin(.51))*1.015:Math.max(3.43/a,2.65);
  const camera=wine?new T.PerspectiveCamera(29,a,.05,300):new T.OrthographicCamera(-span*a/2,span*a/2,span/2,-span/2,.05,300);
  const yaw=room?.31:wine?wineView.yaw:0,e=room?.51:wine?wineView.elevation:.16;
  const point=new T.Vector3(0,wine?wineView.target:0,0);
  camera.position.set(Math.sin(yaw)*Math.cos(e),Math.sin(e),Math.cos(yaw)*Math.cos(e)).multiplyScalar(wine?wineView.distance:40).add(point);
  camera.lookAt(point);
  if(wine){
    const map=lightMap(createCanvas,obj);
    fs.writeFileSync('dist/previews/cellar-light.webp',map.toBuffer('image/webp',92));
    const update=counter(T,obj,new T.CanvasTexture(map));
    scene.updateMatrixWorld(true);update(camera)
  }
  const canvas=createCanvas(W,H);
  soft(T,canvas)(scene,camera);
  fs.writeFileSync('dist/previews/study-'+key+'.webp',canvas.toBuffer('image/webp',88))
}
