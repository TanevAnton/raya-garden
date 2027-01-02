import {architecture} from './architecture.js';
import {diningDetails} from './dining-details.js';
import {mountOcclusion} from './relief.js';
import {pack} from './packing.js';
// Vertex lighting for the three times of day. Run at build time only.
// The browser downloads indexed geometry and blends the light states on the GPU.
import * as T from 'three';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {hotel} from './hotel.js';
import {restaurant} from './restaurant.js';
import {land} from './land.js';
import {woods} from './woods.js';
import {lamps} from './lamps.js';
import {makeGround} from './ground.mjs';
const ground=makeGround();
const raw=new T.Group();
const parts=[];
function layer(name,fn){
 const node=new T.Group();node.name=name;raw.add(node);
 return fn(T,node);
}
layer("Ground",land);layer("Hotel",hotel);layer("Hotel fixtures",architecture);
layer("Restaurant and garden",restaurant);layer("Garden fixtures",diningDetails);
layer("Woodland",woods);const lights=layer("Lighting",lamps);
raw.updateMatrixWorld(true);
const pos=[],dir=[],base=[],material=[],indices=[],emissive=[],litbulbs=[],keys=new Map();
const color=new T.Color(),origin=new T.Vector3(),normal=new T.Vector3(),v=new T.Vector3();
const matMap=new Map(),pal=[];
raw.traverse(o=>{
 if(!o.isMesh||o.material.name.includes('plinth'))return;
 let ancestor=o;while(ancestor.parent!==raw)ancestor=ancestor.parent;
 const name=o.material.name==="Entrance relief"?"Sign":ancestor.name;
 if(!parts.length||parts.at(-1).name!==name)parts.push({name,first:indices.length});
 const geo=o.geometry,att=geo.attributes,m=o.material,idx=geo.index;
 if(!att.normal)geo.computeVertexNormals();
 const nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);
 if(!matMap.has(m.uuid)){matMap.set(m.uuid,pal.length);pal.push(m)}
 const k=matMap.get(m.uuid);
 for(let i=0;i<(idx?idx.count:att.position.count);i++){
   const j=idx?idx.getX(i):i;
   v.fromBufferAttribute(att.position,j).applyMatrix4(o.matrixWorld);
   normal.fromBufferAttribute(att.normal,j).applyMatrix3(nm).normalize();
   color.copy(m.color);
   if(att.color)color.multiply(new T.Color().fromBufferAttribute(att.color,j));
   const factor=m.name==='Entrance relief'?16000:300;
   const u=pos.length/3,hash=[Math.round(v.x*factor),Math.round(v.y*factor),Math.round(v.z*factor),Math.round(normal.x*20),Math.round(normal.y*20),Math.round(normal.z*20),k,Math.round(color.r*80),Math.round(color.g*80)].join(',');
   if(keys.has(hash)){indices.push(keys.get(hash));continue}
   keys.set(hash,u);indices.push(u);
   pos.push(...v);dir.push(...normal);base.push(...color);material.push(k)
 }
});
const pts=Float32Array.from(pos),order=Uint32Array.from(indices),count=pts.length/3;
if(!pts.every(Number.isFinite)||!dir.every(Number.isFinite)||!base.every(Number.isFinite))throw Error("Non-finite mesh data");
console.log(count,'vertices',order.length/3,'triangles',lights.length,'fixtures');
const visibility=new Float32Array(count),sunset=new Float32Array(count),day=new Float32Array(count);
const X=new Float32Array(count),Y=new Float32Array(count),D=new Float32Array(count);
const R=2560,buffer=new Float32Array(R*R);
function light(ax,ay,az,out,weight){
 const view=new T.Vector3(ax,ay,az).normalize(),u=new T.Vector3().crossVectors(new T.Vector3(0,1,0),view).normalize(),v=new T.Vector3().crossVectors(view,u),res=R/129;
 buffer.fill(-1e6);
 for(let i=0,k=0;i<count;i++,k+=3){
    const x=pts[k]+6,y=pts[k+1],z=pts[k+2]+9;
    X[i]=(u.x*x+u.y*y+u.z*z)*res+R/2;Y[i]=(v.x*x+v.y*y+v.z*z)*res+R/2;D[i]=view.x*x+view.y*y+view.z*z;
 }
 for(let i=0;i<order.length;i+=3){
   const ia=order[i],ib=order[i+1],ic=order[i+2],x=X[ia],y=Y[ia],x1=X[ib],y1=Y[ib],x2=X[ic],y2=Y[ic];
   const l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),r=Math.min(R-1,Math.floor(Math.max(x,x1,x2)));
   if(l>r)continue;
   const t=Math.max(0,Math.ceil(Math.min(y,y1,y2))),b=Math.min(R-1,Math.floor(Math.max(y,y1,y2)));
   if(t>b)continue;
   const a=x1-x,b1=y1-y,c=x2-x,e=y2-y,det=a*e-b1*c;
   if(Math.abs(det)<.00001)continue;
   const f=e/det,g=-c/det,h=-b1/det,j=a/det,z=D[ia],dz=D[ib]-z,dz2=D[ic]-z;
   for(let py=t;py<=b;py++){
     let s=(l-x)*f+(py-y)*g,p=(l-x)*h+(py-y)*j,ix=py*R+l;
     for(let px=l;px<=r;px++,ix++,s+=f,p+=h){
       if(s<0||p<0||p+s>1)continue;
       const d=z+s*dz+p*dz2;
       if(d>buffer[ix])buffer[ix]=d;
     }
   }
 }
 ground.project(view,u,v,res,R,buffer,out===day?0:out===sunset?1:2,weight*(out===visibility?.48:.52));
 for(let i=0,k=0;i<count;i++,k+=3){
   const nx=dir[k],ny=dir[k+1],nz=dir[k+2];
   const x=Math.round(X[i]+.67*(nx*u.x+ny*u.y+nz*u.z)),y=Math.round(Y[i]+.67*(nx*v.x+ny*v.y+nz*v.z));
   const shadow=x>0&&x<R&&y>0&&y<R&&buffer[x+y*R]>D[i]+.165;
   const dot=nx*view.x+ny*view.y+nz*view.z;
   if(!shadow)out[i]+=(out===visibility?1:Math.max(0,dot))*weight;
 }
}
// Stratify skylight directions over the upper hemisphere. Use the same
// sun disc on the terrain and architecture so their penumbras meet.
for(let j=0;j<13;j++){
 const a=j*2.39996323,y=.34+.65*(j+.5)/13,r=Math.sqrt(1-y*y);
 light(Math.sin(a)*r,y,Math.cos(a)*r,visibility,1/13)
}
for(let j=0;j<5;j++){
 const a=j*Math.PI*.4;
 light(-.7,.424+.056*Math.sin(a),.398+.09*Math.cos(a),sunset,.2);
 light(.6,.856+.053*Math.sin(a),-.28+.12*Math.cos(a),day,.2);
}
fs.writeFileSync("dist/ground.bin",gzipSync(ground.finish(),{level:9}));
const bytes=Buffer.alloc(16+count*16+order.length*4);
bytes.writeUInt32LE(count,0);bytes.writeUInt32LE(order.length,4);
const clamp=x=>Math.min(1,Math.max(0,x));
const display=x=>Math.floor(255*clamp(Math.pow(x/(1+.53*x),.487)));
const codes=pal.map(m=>m.color.getHex());
const lampsInRooms=new Set([0x344c50,0x293d3d,0x8c613c,0x1d343a,0x445752,0xc99560]);
const timber=new Set([0x543d2f,0x5a4335,0x6d4e39,0x4c382a,0x69412a,0x775434,0x513423,0xa98258]);
const limestone=new Set([0xfff7e9,0xf1e8d7,0xece2cf,0xfff8ea,0xb9ae9c,0xcabb9f,0xa99982]);
const linen=new Set([0xfff8e9,0xecddc7,0xfffcf6,0xfffbec,0xdac6a9]);
const hardware=new Set([0x242c2b,0x272d2c,0x302d28,0x1e2221,0x585648,0xb59054,0xb78a50]);
const precisionOrigin=[-4.4,7.3,8.64];
for(let i=0,j=0;i<count;i++,j+=3){
 const x=pts[j],y=pts[j+1],z=pts[j+2],nx=dir[j],ny=dir[j+1],nz=dir[j+2];
 const m=pal[material[i]],code=codes[material[i]],env=visibility[i],a=base[j],b=base[j+1],c=base[j+2];
 const soil=ny>.78&&y<3.6;
 const floorAO=soil?1:.76+.24*clamp(y/1.45);
 const occl=(.31+.69*env)*floorAO;
 const ambient=occl*(.755+ny*.245);
 const rim=clamp(-nx*.63+nz*.5+ny*.28);
 let lit=0;
 if(x>-57&&x<36&&z<21&&z>-43&&y<13){
   for(const [a,b,c,p,r] of lights){
    const dx=x-a,dz=z-c,dy=y-b,dist=dx*dx+dz*dz+dy*dy;
    if(dist>48)continue;
    const response=.45+.73*clamp(-(dx*nx+dy*ny+dz*nz)/Math.sqrt(dist+.001));
    lit+=p*response/(1+dist*1.62/(r*r));
   }
 }
 const arc=x>=-.2&&x<=30.5&&((z<-7&&z>-8.9)||(z>8.5&&z<9.5))&&y<=10.05;
 const reflecting=lampsInRooms.has(code);
 if(arc&& !reflecting){
   const dx=Math.abs(x-Math.round(x/2.764)*2.764);
   lit+=Math.exp(-dx*dx*6.45)*(.82+.41*clamp((8-y)/4))+.45*clamp((y-7.5)/2);
 }
 let lamp=0;
 if(reflecting){
   const f=Math.floor((x+.08)/2.764)+3*Math.floor(y/3.3);
   lamp=code===0x8c613c||code===0xc99560?1.52:code===0x344c50?.84:code===0x445752?.7:code===0x293d3d?.32:.08;
   lamp*=.91+.18*Math.cos(4.87*f);
 }else if(m.emissiveIntensity>.38&&m.emissive.r>.3)lamp=2.28;
 else if(code===0xdac6a9)lamp=.65;
 if(x< -9&&x> -42&&z<-10&&z>-40&&y>.5&&y<7)lit+=.16;
 const green=b>a*1.09&&b>c*1.23;
 const k=green?.75:1,local=lit*(green?.46:.9);
 const litDay=.9*ambient+day[i]*.98;
 const sun=sunset[i],hint=occl*(.11+.10*rim);
 const morning=[a*(litDay+.17*day[i]),b*(litDay+.015*day[i]),c*(.97*litDay+.13*ambient)];
 const S=k*(.41*ambient+sun*1.56+hint+local*1.09);
 const fire=[a*S+lamp*1.87,b*k*(.49*ambient+.88*sun+.53*local)+lamp*.68,c*(.64*ambient+.45*sun+.16*local)+lamp*.14];
 const dark=[a*(.089*ambient+.084*rim+local*1.1)+lamp*1.58,b*(.182*ambient+.098*rim+local*.45)+lamp*.66,c*(.4*ambient+.22*rim+local*.18)+lamp*.198];
 // Soft skylight reaches the white entrance recess even when the sun
 // is behind the ridge. Preserve the ink contrast on the dimensional logo.
 if(z>8&&z<9.5&&x>-9&&x<.02&&y>5.6&&a>.42){
   const boost=ny>.35?.09:.32;
   morning[0]+=boost*a;morning[1]+=boost*b;morning[2]+=boost*c
 }
 const start=16+i*16;
 // Last byte identifies materials with view-dependent or fine surface detail.
 const precision=m.name==='Entrance relief';
 bytes[start+15]=precision?4:m.name==='Entrance wall'?5:reflecting||code===0x586964?3:timber.has(code)?6:limestone.has(code)?7:linen.has(code)?8:hardware.has(code)?9:m.name.includes('lawns')?2:green?1:0;
 for(let k=0;k<3;k++){
   if(precision)bytes.writeInt16LE(Math.round((pts[j+k]-precisionOrigin[k])*16000),start+2*k);
   else bytes.writeInt16LE(Math.round(Math.min(204.79,Math.max(-204.79,pts[j+k]))*160),start+2*k);
   bytes[start+6+k]=display(morning[k]);bytes[start+9+k]=display(fire[k]);bytes[start+12+k]=display(dark[k]);
   if(precision){
     // Black anodised metal with soft sky, edge glints and reflected uplight.
     const face=Math.abs(nz)>.999,back=Math.max(0,1-(z-8.644)*25);
     const side=.5+.5*nx,up=Math.max(0,ny),down=Math.max(0,-ny);
     const bevel=Math.max(0,1-Math.abs(nz-.74)*3.1);
     const cool=12*up+8*side+bevel*(74+up*60+nx*21)+23*Math.max(0,-nx);
     const warm=31*down+bevel*(85+down*55-nx*23)+12*side;
     const grad=(y-5.96)/2.74;
     const edgeD=(1-.7*back)*(19+cool),edgeS=(1-.7*back)*(22+.65*cool+.63*warm);
     const paint=(v)=>Math.max(0,Math.min(255,Math.round(v)));
     bytes[start+6+k]=paint(face?[27,35,39][k]+grad*21:edgeD*[.9,.98,1.07][k]);
     bytes[start+9+k]=paint(face?[26,26,25][k]+grad*[13,17,20][k]:edgeS*[1.1,.94,.76][k]);
     bytes[start+12+k]=paint(face?[21,21,24][k]+grad*4:(warm+10+up*10)*[1.16,.83,.49][k]);
   }
 }
}
bytes.set(new Uint8Array(order.buffer),16+count*16);
fs.writeFileSync('src/ranges.json',JSON.stringify(parts));
const compressed=gzipSync(pack(bytes),{level:7});
fs.writeFileSync('dist/estate.bin',compressed);
fs.writeFileSync('dist/fixtures.json',JSON.stringify(lights.map(p=>p.map(a=>+a.toFixed(3)))));
console.log('Hillside scene',compressed.length,'bytes');

fs.writeFileSync('dist/relief.bin',gzipSync(mountOcclusion(),{level:9}));
