// The facade is modelled in metres from the two-dimensional fabrication outlines.
// Flatten curves adaptively to keep the silhouette continuous at inspection scale.
import {crest} from './crest-v2.js';
import {wordmark,descriptor} from './letters-v2.js';
export function sample(path){
 const tokens=path.trim().split(/\s+/),p=[];
 let i=0;
 const xy=()=>[+tokens[i++],+tokens[i++]];
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 function cubic(a,b,c,d,limit=14){
   const dx=d[0]-a[0],dy=d[1]-a[1],norm=Math.hypot(dx,dy);
   const fromLine=v=>Math.abs((v[1]-a[1])*dx-(v[0]-a[0])*dy);
   if(limit<=0||Math.max(fromLine(b),fromLine(c))<=.048*norm){p.push(d);return}
   const e=mid(a,b),f=mid(b,c),g=mid(c,d),h=mid(e,f),j=mid(f,g),k=mid(h,j);
   cubic(a,e,h,k,limit-1);cubic(k,j,g,d,limit-1);
 }
 while(i<tokens.length){
    const t=tokens[i++];if(t==='Z')break;
    if(t==='M'||t==='L')p.push(xy());
    else if(t==='C')cubic(p.at(-1),xy(),xy(),xy());
    else throw Error('Unsupported path segment '+t);
 }
 const clean=p.filter(([x,y],j)=>!j||Math.hypot(x-p[j-1][0],y-p[j-1][1])>.05);
 if(Math.hypot(clean[0][0]-clean.at(-1)[0],clean[0][1]-clean.at(-1)[1])<.05)clean.pop();
 return clean;
}
function within([x,y],loop){
 let inside=false;
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
   const [u,v]=loop[i],[a,b]=loop[j];
   if((v>y)!==(b>y)&&x<(a-u)*(y-v)/(b-v)+u)inside=!inside;
 }
 return inside;
}
function fit(paths,width,bottom,height){
 const loops=paths.map(sample),p=loops.flat(),x=p.map(q=>q[0]),y=p.map(q=>q[1]);
 const x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);
 const fx=width/(x1-x0),fy=height?height/(y1-y0):fx;
 return loops.map(loop=>loop.map(([u,v])=>[(u-(x1+x0)/2)*fx,bottom+(y1-v)*fy]));
}
export const outlines=[fit(crest,2.095,6.608),fit(wordmark,3.027,6.211,.327),fit(descriptor,1.58,5.955,.182)];
export function signage(T,put){
 const finish=new T.MeshStandardMaterial({color:0x202728,roughness:.31,metalness:.76});finish.name='Entrance relief';
 outlines.forEach((loops,k)=>{
   const owner=loops.map(r=>loops.findIndex(t=>t!==r&&r.every(p=>within(p,t))));
   // Keep the leftmost counter vertices away from horizontal tangencies
   // during triangulation. Restore the original alignment before baking.
   const angle=2.45,zero=new T.Vector2();
   const vertices=r=>r.map(([x,y])=>new T.Vector2(x,y).rotateAround(zero,angle));
   const faces=[];
   loops.forEach((r,j)=>{
     if(owner[j]!==-1)return;
     const shape=new T.Shape(vertices(r));
     loops.forEach((inner,i)=>{if(owner[i]===j)shape.holes.push(new T.Path(vertices(inner)))});
     faces.push(shape);
   });
   const depth=[.079,.047,.029][k],round=[.0067,.0019,.00135][k];
   const groups=k===0?[[faces.splice(4,1),.0014],[faces,round]]:[[faces,round]];
   for(const [units,radius] of groups){
   // A narrow rounded front, a true side return and a dark mounting recess.
   const solid=new T.ExtrudeGeometry(units,{depth:depth-2*radius,steps:1,bevelEnabled:true,
     bevelSegments:4,bevelSize:radius,bevelThickness:radius,bevelOffset:-radius});
   solid.rotateZ(-angle);
   put(solid,finish,0,0,.625+radius);
   }
 });
}
// Shadow atlas for the stone behind the metal. Scan-convert the exact same
// paths using even/odd filling. Two penumbras distinguish near contact from
// offset cast shadows. Used by both WebGL and the software rasterizer.
export function mountOcclusion(){
 const n=1024, dim=n*n,field=new Float32Array(dim),tmp=new Float32Array(dim);
 for(const loops of outlines){
   const rows=Array.from({length:n},()=>[]);
   for(const ring of loops){
     const pts=ring.map(([x,y])=>[(x+1.8)*n/3.6,(y-5.58)*n/3.6]);
     for(let j=0;j<pts.length;j++){
       const [x,y]=pts[j],[u,v]=pts[(j+1)%pts.length];
       for(let py=Math.ceil(Math.min(y,v)-.5);py+.5<Math.max(y,v);py++)
        rows[py].push(x+(u-x)*(py+.5-y)/(v-y));
     }
   }
   rows.forEach((line,y)=>{
     line.sort((a,b)=>a-b);
     for(let i=0;i<line.length;i+=2)
       field.fill(1,y*n+Math.ceil(line[i]-.5),y*n+Math.ceil(line[i+1]-.5));
   })
 }
 function soften(r){
   for(let j=0;j<2;j++){
    const src=j?tmp:field,dst=j?field:tmp;
    for(let i=0;i<n;i++){
      let total=0;
      for(let x=0;x<n;x++){
        if(x<n-r)total+=src[i*n+x+r];
        if(x>r)total-=src[i*n+x-r-1];
        dst[x*n+i]=total/(r*2+1);
      }
    }
   }
 }
 const tex=new Uint8Array(dim*2);
 soften(3);soften(3);soften(3);
 for(let i=0;i<dim;i++)tex[2*i]=Math.round(255*field[i]);
 soften(6);soften(5);soften(5);
 for(let i=0;i<dim;i++)tex[2*i+1]=Math.round(255*field[i]);
 return tex;
}
