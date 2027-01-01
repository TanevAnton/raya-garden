// Export the same geometry used in the tour. Requires a completed bake.
import * as T from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {gunzipSync} from 'node:zlib';
import fs from 'node:fs';
import {unpack} from './render.js';
import {shot,anchors,frames,smooth} from './flight.js';
import {cameraView,home,views} from './scene.js';
import {signage,outlines,sample} from './relief.js';
import {crest} from './crest-v2.js';
import {wordmark,descriptor} from './letters-v2.js';
const out=process.argv[2]||'exports';
fs.mkdirSync(out,{recursive:true});
const save=(file,data)=>fs.writeFileSync(out+'/'+file,data);
globalThis.FileReader=class {
 readAsArrayBuffer(blob){
   blob.arrayBuffer().then(value=>{this.result=value;this.onloadend?.()})
 }
};
async function glb(name,scene,animations=[]){
 const bytes=await new GLTFExporter().parseAsync(scene,{binary:true,animations});
 save(name,Buffer.from(bytes));
 const checked=await new GLTFLoader().parseAsync(bytes,'');
 let n=0,tri=0;
 checked.scene.traverse(m=>{
  if(!m.isMesh)return;
  n++;
  const g=m.geometry;
  if(!g.attributes.position.array.every(Number.isFinite))throw Error('Invalid mesh');
  if(g.index&&!g.index.array.every(v=>v<g.attributes.position.count))throw Error('Bad index');
  tri+=(g.index?.count||g.attributes.position.count)/3;
 });
 if(!n||animations.length&&(checked.cameras.length!==1||checked.animations[0]?.duration!==30))throw Error('Invalid scene');
 console.log(name,n,'meshes,',tri,'triangles,',bytes.byteLength,'bytes,',checked.animations[0]?.duration||0,'seconds');
}
// Original curves, four bevelled solids, origin on the rear plane.
const brand=new T.Scene();
brand.name='RAYA Garden emblem and lettering';
const labels=['Leaf','Crest','RAYA GARDEN','PARK HOTEL'];
signage(T,(g,m,x,y,z)=>{
 const mesh=new T.Mesh(g,m);
 mesh.position.set(x,y-7.31,z-.625);mesh.name=labels[brand.children.length];
 brand.add(mesh)
});
console.log('Sign bounds',new T.Box3().setFromObject(brand));
await glb('RAYA-Sign.glb',brand);
const rounded=n=>Math.round(n*1e7)/1e7;
function vector(src,i){
 // Use the endpoints and exact same scale as the fitted extrusions.
 const p=outlines[i].flat(),yx=p.map(v=>v[1]),xx=p.map(v=>v[0]);
 const h=Math.max(...yx),l=Math.min(...xx);
 const pts=src.map(sample).flat();
 const x=pts.map(q=>q[0]),y=pts.map(q=>q[1]);
 const sx=(Math.max(...xx)-l)/(Math.max(...x)-Math.min(...x));
 const sy=(h-Math.min(...yx))/(Math.max(...y)-Math.min(...y));
 return `<path id="${['Crest','RAYA-GARDEN','PARK-HOTEL'][i]}" transform="matrix(${[1000*sx,0,0,1000*sy,(l-sx*Math.min(...x))*1000,(8.7-h-sy*Math.min(...y))*1000].map(rounded).join(' ')})" d="${src.join(' ')}"/>`;
}
const curves=[crest,wordmark,descriptor].map(vector);
for(const [file,view,paths] of [['RAYA-Lockup','-1534 -10 3068 2774',curves.join('\n')],['RAYA-Crest','-1060 -10 2120 2115',curves[0]]]){
 if(paths.includes('NaN'))throw Error('Invalid vector scale');
 save(file+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" fill="#202728" fill-rule="evenodd"><title>RAYA Garden</title>${paths}</svg>`);
}
const raw=gunzipSync(fs.readFileSync('dist/estate.bin'));
const {position,tint,index}=unpack(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
const groups=JSON.parse(fs.readFileSync('src/ranges.json'));
const world=new T.Scene();
world.name='RAYA Garden - Sveta Gora';
const sunset=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
sunset.name='Sunset';
const rgb=Float32Array.from({length:256},(_,c)=>T.ColorManagement.colorSpaceToWorking(new T.Color(c/255,0,0),T.SRGBColorSpace).r);
const remap=new Int32Array(position.length/3);
for(const [gi,{name,first}] of groups.entries()){
 const end=groups[gi+1]?.first??index.length;
 remap.fill(-1);
 const pos=[],col=[],ids=[];
 for(let k=first;k<end;k++){
   const j=index[k],n=j*3;
   if(remap[j]<0){
     remap[j]=pos.length/3;
     pos.push(position[n],position[n+1],position[n+2]);
     col.push(rgb[tint[1][n]],rgb[tint[1][n+1]],rgb[tint[1][n+2]]);
   }
   ids.push(remap[j]);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ids);
 const mesh=new T.Mesh(g,sunset);
 mesh.name=String(gi+1).padStart(2,'0')+' '+name;
 world.add(mesh);
}
const flight=new T.PerspectiveCamera(36,16/9,.48,650),camera=flight.clone();
flight.name='TourCamera';
const times=[],rotations=[],positions=[],samples=[];
let previous;
const project=(s,w,h)=>{
 cameraView(camera,s.pose,w,h,false,s.fit,s.anchor);
 return [camera.fov,camera.projectionMatrix.elements[8],camera.projectionMatrix.elements[9]];
};
for(let i=0;i<=900;i++){
 const sec=i/30,p=sec/10,s=shot(p),local=p-s.n;
 const portrait=project(s,390,844),wide=project(s,1920,1080);
 const pos=camera.position.toArray(),q=camera.quaternion.toArray();
 if(previous&&camera.quaternion.dot(previous)<0)q.forEach((v,j)=>q[j]=-v);
 previous=new T.Quaternion().fromArray(q);
 times.push(sec);rotations.push(...q);positions.push(...pos);
 const zoom=1+.05*smooth(.55,1.08,local)*(1-smooth(1,1.123,local));
 samples.push([sec,...pos,...q,...wide,...portrait,...s.light,...s.photos,zoom,s.fit,s.anchor,...s.pose].map(rounded));
}
flight.position.fromArray(positions);flight.quaternion.fromArray(rotations);world.add(flight);
const clip=new T.AnimationClip('RAYA Garden - tour',30,[
 new T.VectorKeyframeTrack('TourCamera.position',times,positions),
 new T.QuaternionKeyframeTrack('TourCamera.quaternion',times,rotations)
]);
const columns='seconds x y z qx qy qz qw fovWide p8Wide p9Wide fovPortrait p8Portrait p9Portrait day sunset night H01 R24 R27 zoom fit anchor azimuth elevation span targetX targetY targetZ distance titleOffset'.split(' ');
if(!samples.every(s=>s.length===columns.length&&s.every(Number.isFinite)))throw Error('Incomplete lens samples');
save('Camera.json',JSON.stringify({fps:30,seconds:30,axes:'Y up, camera looks along local -Z. Metres, illustrative scale.',lens:'Vertical FOV in degrees. p8 and p9 are offsets at indices 8 and 9 of the column-major projection matrix. Azimuth and elevation in radians.',wide:[1920,1080],portrait:[390,844],near:.48,far:650,frames,anchors,home,views,columns,samples}));
await glb('RAYA-Garden.glb',world,[clip]);
