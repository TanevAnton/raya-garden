// Orthographic/perspective fallback for the small interactive studies. Uses the same
// Three transforms, geometry, material groups and canvas artwork as the GPU path.
export function soft(T,canvas){
 const ctx=canvas.getContext('2d',{alpha:true});
 const mv=new T.Matrix4(), clip=new T.Matrix4(), nm=new T.Matrix3(), colour=new T.Color();
 const texels=new WeakMap();
 let image,depth,points=new Float32Array(10*4096);
 const wrap=(v,mode)=>mode===T.RepeatWrapping?v-Math.floor(v):
  mode===T.MirroredRepeatWrapping?1-Math.abs((v-2*Math.floor(v*.5))-1):Math.max(0,Math.min(.999999,v));
 const srgb=new Float32Array(1025);
 for(let i=0;i<srgb.length;i++)srgb[i]=255*(i<4?12.92*i/1024:1.055*(i/1024)**(1/2.4)-.055);
 function readMap(t){
  if(!t?.image?.width||!t.image.height)return null;
  let cache=texels.get(t);
  if(cache&&cache.version===t.version)return cache;
  const src=t.image,w=src.width,h=src.height;
  try{
   let c=src.getContext?.('2d');
   if(!c){
    const cc=document.createElement('canvas');cc.width=w;cc.height=h;
    c=cc.getContext('2d');c.drawImage(src,0,0);
   }
   // Cache mipmaps for small-scale details such as striped fabrics and lettering.
   const levels=[{w,h,data:c.getImageData(0,0,w,h).data}];
   let prev=src;
   while(prev.width>16&&prev.height>16){
    const cc=document.createElement('canvas');
    cc.width=Math.floor(prev.width*.5);cc.height=Math.floor(prev.height*.5);
    const pen=cc.getContext('2d');
    pen.drawImage(prev,0,0,cc.width,cc.height);
    levels.push({w:cc.width,h:cc.height,data:pen.getImageData(0,0,cc.width,cc.height).data});
    prev=cc;
   }
   cache={w,h,levels,version:t.version};
   texels.set(t,cache);return cache;
  }catch{return null}
 }
 return function draw(scene,camera){
  const w=canvas.width,h=canvas.height;
  if(!w||!h)return;
  if(image?.width!==w||image?.height!==h){
   image=ctx.createImageData(w,h);depth=new Float32Array(w*h);
  }
  const pixels=image.data;
  pixels.fill(0);depth.fill(Infinity);
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const opaque=[],transparent=[],view=camera.matrixWorldInverse;
  scene.traverseVisible(mesh=>{
   if(!mesh.isMesh||!camera.layers.test(mesh.layers))return;
   const submit=(m,start,count)=>{
    if(!m||m.visible===false||m.opacity<=0)return;
    const a=mesh.matrixWorld.elements,b=view.elements;
    const z=a[12]*b[2]+a[13]*b[6]+a[14]*b[10]+b[14];
    (m.transparent?transparent:opaque).push({mesh,m,start,count,z});
   };
   const g=mesh.geometry;
   if(Array.isArray(mesh.material)){
    for(const group of g.groups)submit(mesh.material[group.materialIndex],group.start,group.count);
   }else submit(mesh.material,0,g.index?.count??g.attributes.position.count);
  });
  transparent.sort((a,b)=>a.mesh.renderOrder-b.mesh.renderOrder||a.z-b.z);
  for(const item of opaque)raster(item);
  for(const item of transparent)raster(item);
  // Reconstruct the visible point in room coordinates. Light pools stay anchored
  // to the fixtures when the guest turns the cutaway, even without WebGL.
  const rig=scene.userData.roomLighting;
  if(rig){
    const {offset,night,lamps}=rig;
    const m=clip.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse).elements;
    const X=m[12]-offset.x,Y=m[13]-offset.y,Z=m[14]-offset.z;
    for(let i=0;i<depth.length;i++){
      if(depth[i]===Infinity)continue;
      const j=i*4,u=(i%w+.5)*2/w-1,t=1-((i/w|0)+.5)*2/h,z=depth[i];
      const px=m[0]*u+m[4]*t+m[8]*z+X,py=m[1]*u+m[5]*t+m[9]*z+Y,pz=m[2]*u+m[6]*t+m[10]*z+Z;
      let warm=0;
      for(let n=0;n<lamps.length;n++){
        const a=lamps[n],dx=px-a[0],dy=py-a[1],dz=pz-a[2];
        warm+=a[3]/(.75+2.42*(dx*dx+dy*dy+dz*dz))
      }
      const dx=px-rig.window,beam=1/(1+.53*dx*dx+.64*(pz+.34*dx)**2);
      if(night){
        const p=Math.min(1.33,warm);
        pixels[j]=pixels[j]*(.445+.96*p+.068*beam)+20*p;
        pixels[j+1]=pixels[j+1]*(.446+.632*p+.192*beam)+12*p;
        pixels[j+2]=pixels[j+2]*(.555+.265*p+.401*beam)+9*beam;
      }else{
        pixels[j]*=.974+.15*beam+.193*warm;
        pixels[j+1]*=.975+.13*beam+.108*warm;
        pixels[j+2]*=.987+.065*beam+.02*warm;
      }
    }
  }
  ctx.putImageData(image,0,0);
  function raster({mesh,m,start,count}){
   const g=mesh.geometry,p=g.attributes.position,xyz=p.array,
    indices=g.index?.array,norm=g.attributes.normal?.array,uv=g.attributes.uv?.array,
    occlusion=g.attributes.occlusion?.array,vertex=m.vertexColors&&g.attributes.color, rgb=vertex?.array;
   const stop=Math.min(start+count,g.drawRange.start+g.drawRange.count);
   start=Math.max(start,g.drawRange.start);
   if(stop<=start)return;
   if(points.length<p.count*10)points=new Float32Array(p.count*10);
   const v=points;
   mv.multiplyMatrices(view,mesh.matrixWorld);
   const a=clip.multiplyMatrices(camera.projectionMatrix,mv).elements,n=nm.getNormalMatrix(mv).elements;
   const map=uv&&m.map,atlas=readMap(map);
   if(atlas&&map.matrixAutoUpdate)map.updateMatrix();
   const mat=map?.matrix?.elements;
   const basic=m.isMeshBasicMaterial,glass=m.isShaderMaterial&&m.uniforms?.density;
   const rough=m.roughness??1,metal=m.metalness??0;
   const shine=glass?m.uniforms.shine?.value??1:0;
   const glow=m.emissiveIntensity||0;
   const er=(m.emissive?.r||0)*glow,eg=(m.emissive?.g||0)*glow,eb=(m.emissive?.b||0)*glow;
   if(m.color)colour.copy(m.color).convertLinearToSRGB();else colour.setRGB(1,1,1);
   const cr=colour.r,cg=colour.g,cb=colour.b;
   const double=m.side===T.DoubleSide;
   for(let i=0,j=0,k=0;i<p.count;i++,j+=3,k+=10){
    const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
    const q=1/(a[3]*x+a[7]*y+a[11]*z+a[15]);
    v[k]=(1+(a[0]*x+a[4]*y+a[8]*z+a[12])*q)*w*.5-.5;
    v[k+1]=(1-(a[1]*x+a[5]*y+a[9]*z+a[13])*q)*h*.5-.5;
    v[k+2]=(a[2]*x+a[6]*y+a[10]*z+a[14])*q;
    v[k+3]=q;
    if(atlas){
     const u=uv[2*i],t=uv[2*i+1];
     v[k+4]=(mat[0]*u+mat[3]*t+mat[6])*q;
     v[k+5]=(mat[1]*u+mat[4]*t+mat[7])*q;
    }
    let light=1,spec=0,alpha=m.opacity,red=cr*255,green=cg*255,blue=cb*255;
    if(rgb){
     const at=i*vertex.itemSize,mul=vertex.normalized?1024/255:1024;
     red=cr*srgb[Math.min(1024,Math.max(0,(rgb[at]*mul+.5)|0))];
     green=cg*srgb[Math.min(1024,Math.max(0,(rgb[at+1]*mul+.5)|0))];
     blue=cb*srgb[Math.min(1024,Math.max(0,(rgb[at+2]*mul+.5)|0))];
    }
    if(!basic&&norm){
     const u=norm[j],t=norm[j+1],r=norm[j+2];
     let nx=n[0]*u+n[3]*t+n[6]*r,ny=n[1]*u+n[4]*t+n[7]*r,nz=n[2]*u+n[5]*t+n[8]*r;
     const inv=(double&&nz<0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-14);
     nx*=inv;ny*=inv;nz*=inv;
     const key=Math.max(0,-.52*nx+.698*ny+.49*nz);
     light=.712+.30*key+.072*ny+.08*Math.max(nx,0);
     if(rough<.55||metal>.24||glass){
      // Vertical softboxes and a warm bounce below the horizon.
      const kx=2*nz*nx,ky=2*nz*ny,kz=2*nz*nz-1;
      const left=Math.max(0,-.976*kx-.217*kz),right=Math.max(0,.852*kx-.52*kz);
      const card=left**18+.82*right**20+.50*Math.max(0,.68*ky-.73*kx)**24;
      const rim=(1-Math.min(1,Math.abs(nz)))**3;
      if(glass){
       red=248;green=238;blue=218;light=1;
       alpha=Math.min(.91,glass.value+(.39*rim+.55*card)*shine);
      }else{
       light=light*(1+metal*(.35*ky-.30+.27*kz+.19*Math.sin(ky*7)));
       spec=card*(1-rough)*118+rim*(1-rough)*39;
       if(m.userData.isWine)spec*=ny>.7?.08:.35;
       if(metal>.24)spec+=metal*(card*80+70*Math.max(0,ky)**9);
       if(metal>.8||m.isMeshPhysicalMaterial&&rough<.09){
         const strip=Math.max(0,1-7.5*Math.abs(kx+.58*kz))*Math.max(0,kz);
         const kicker=Math.max(0,1-16*Math.abs(ky-.45))*Math.max(0,-kz);
         spec+=strip*100+kicker*86;
       }
      }
     }
    }
    if(occlusion){
      const shade=Math.sqrt(occlusion[i]);
      light*=shade;spec*=shade;
    }
    v[k+6]=Math.min(255,red*light+spec+er*90);
    v[k+7]=Math.min(255,green*light+spec*.96+eg*90);
    v[k+8]=Math.min(255,blue*light+spec*.89+eb*90);
    v[k+9]=alpha;
   }
   const side=mesh.matrixWorld.determinant()<0?-1:1;
   const face=m.side===T.BackSide?-side:side;
   const test=m.alphaTest||0;
   for(let i=start;i<stop;i+=3){
    const A=(indices?indices[i]:i)*10,B=(indices?indices[i+1]:i+1)*10,C=(indices?indices[i+2]:i+2)*10;
    if(v[A+3]<=0||v[B+3]<=0||v[C+3]<=0)continue;
    const ax=v[A],ay=v[A+1],bx=v[B],by=v[B+1],cx=v[C],cy=v[C+1];
    const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay;
    const det=abx*acy-aby*acx;
    if((!double&&det*face>=0)||Math.abs(det)<.00001)continue;
    const minx=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxx=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
    if(maxx<minx)continue;
    const miny=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxy=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
    if(maxy<miny)continue;
    const dx1=acy/det,dx2=-aby/det,dy1=-acx/det,dy2=abx/det;
    const az=v[A+2],zB=v[B+2]-az,zC=v[C+2]-az;
    const r=v[A+6],g=v[A+7],b=v[A+8],o=v[A+9];
    const rB=v[B+6]-r,rC=v[C+6]-r,gB=v[B+7]-g,gC=v[C+7]-g,bB=v[B+8]-b,bC=v[C+8]-b;
    const q=v[A+3],qB=v[B+3]-q,qC=v[C+3]-q;
    const u=v[A+4],uB=v[B+4]-u,uC=v[C+4]-u,t=v[A+5],tB=v[B+5]-t,tC=v[C+5]-t;
    let tex;
    if(atlas){
     const u0=u/q,t0=t/q;
     const ub=atlas.w*(uB-u0*qB)/(q+qB),uc=atlas.w*(uC-u0*qC)/(q+qC);
     const tb=atlas.h*(tB-t0*qB)/(q+qB),tc=atlas.h*(tC-t0*qC)/(q+qC);
     const xx=(ub*dx1+uc*dx2)**2+(tb*dx1+tc*dx2)**2;
     const yy=(ub*dy1+uc*dy2)**2+(tb*dy1+tc*dy2)**2;
     const lod=Math.max(0,Math.floor(.5*Math.log2(Math.max(xx,yy))+.21));
     tex=atlas.levels[Math.min(atlas.levels.length-1,lod)]||atlas.levels[0];
    }
    for(let y=miny;y<=maxy;y++){
     let s=(minx-ax)*dx1+(y-ay)*dy1,f=(minx-ax)*dx2+(y-ay)*dy2;
     for(let x=minx,idx=y*w+x;x<=maxx;x++,idx++,s+=dx1,f+=dx2){
      if(s<-.000001||f<-.000001||s+f>1.000001)continue;
      const z=az+s*zB+f*zC;
      if(z< -1||z>1||z>=depth[idx])continue;
      let red=r+s*rB+f*rC,green=g+s*gB+f*gC,blue=b+s*bB+f*bC;
      let alpha=glass?o+s*(v[B+9]-o)+f*(v[C+9]-o):o;
      if(tex){
       const iq=1/(q+qB*s+qC*f);
       let U=(u+uB*s+uC*f)*iq,V=(t+tB*s+tC*f)*iq;
       if(map.flipY)V=1-V;
       if(U<0||U>=1)U=wrap(U,map.wrapS);
       if(V<0||V>=1)V=wrap(V,map.wrapT);
       const key=4*((U*tex.w|0)+(V*tex.h|0)*tex.w),d=tex.data;
       alpha*=d[key+3]/255;
       red*=d[key]/255;green*=d[key+1]/255;blue*=d[key+2]/255;
      }
      if(alpha<test||alpha<.002)continue;
      if(m.depthWrite)depth[idx]=z;
      const j=idx*4;
      if(alpha<.999&&pixels[j+3]){
       const prev=(1-alpha)*pixels[j+3]/255,total=alpha+prev;
       red=(red*alpha+pixels[j]*prev)/total;
       green=(green*alpha+pixels[j+1]*prev)/total;
       blue=(blue*alpha+pixels[j+2]*prev)/total;
       alpha=total;
      }
      pixels[j]=red;pixels[j+1]=green;pixels[j+2]=blue;pixels[j+3]=255*alpha;
     }
    }
   }
  }
 }
}
