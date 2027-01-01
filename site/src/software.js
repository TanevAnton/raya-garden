// Indexed perspective rasterizer for devices which cannot create a WebGL context.
import {Matrix4,Vector3} from 'three';
export function software({position:pos,tint,index:ii,surfaceID,occlusion,ground},lights){
 const a=new Float32Array(pos.length),c=new Float32Array(pos.length),vertex=new Vector3();
 const f=new Float32Array(pos.length/3);
 const [dawn,sun,night]=tint;
 let depth,prev='';
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 return function draw(camera,w,h,look,frame){
  const {light:L,fog,depth:dist,haze}=look,pixels=new Uint32Array(frame.data.buffer);
  if(!depth||depth.length!==w*h)depth=new Float32Array(w*h);
  pixels.fill(0);depth.fill(0);
  const m=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
  const hw=w/2,hh=h/2;
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    const d=x*m[3]+y*m[7]+z*m[11]+m[15],q=1/d;
    a[i]=(1+(x*m[0]+y*m[4]+z*m[8]+m[12])*q)*hw;
    a[i+1]=(1-(x*m[1]+y*m[5]+z*m[9]+m[13])*q)*hh;
    a[i+2]=q;
    const t=.76*haze*smooth((d-dist-12)/88);
    f[i/3]=255*(1-haze*smooth((d-dist-68)/42));
    for(let k=0;k<3;k++){
      const n=i+k;
      c[n]=(dawn[n]*L[0]+sun[n]*L[1]+night[n]*L[2])*(1-t)+fog[k]*t;
    }
  }
  for(let i=0;i<ii.length;i+=3){
    const A=ii[i]*3,B=ii[i+1]*3,C=ii[i+2]*3,az=a[A+2],bz=a[B+2],cz=a[C+2];
    if(az<=0||bz<=0||cz<=0)continue;
    const ax=a[A],ay=a[A+1],bx=a[B],by=a[B+1],cx=a[C],cy=a[C+1];
    const minx=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxx=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
    if(minx>maxx)continue;
    const miny=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxy=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
    if(miny>maxy)continue;
    const u1=bx-ax,v1=by-ay,u2=cx-ax,v2=cy-ay,det=u1*v2-u2*v1;
    if(Math.abs(det)<.01)continue;
    const dx1=v2/det,dx2=-v1/det,dy1=-u2/det,dy2=u1/det,dz1=bz-az,dz2=cz-az;
    const groundTri=ground&&pos[A+1]<3.92&&pos[B+1]<3.92&&pos[C+1]<3.92&&
       Math.max(pos[A+1],pos[B+1],pos[C+1])-Math.min(pos[A+1],pos[B+1],pos[C+1])<.7&&
       (surfaceID[A/3]===2||surfaceID[A/3]===0||surfaceID[A/3]===6);
    const wall=occlusion&&surfaceID[A/3]===5;
    const r=c[A],g=c[A+1],b=c[A+2],r1=c[B]-r,g1=c[B+1]-g,b1=c[B+2]-b,r2=c[C]-r,g2=c[C+1]-g,b2=c[C+2]-b;
    const o=f[A/3],o1=f[B/3]-o,o2=f[C/3]-o;
    for(let y=miny;y<=maxy;y++){
      let v=(minx-ax)*dx1+(y-ay)*dy1,q=(minx-ax)*dx2+(y-ay)*dy2;
      let ix=y*w+minx;
      for(let x=minx;x<=maxx;x++,ix++,v+=dx1,q+=dx2){
        if(v<-.00003||q<-.00003||v+q>1.00003)continue;
        const z=az+v*dz1+q*dz2;
        if(z<=depth[ix])continue;
        depth[ix]=z;
        const V=v*bz/z,Q=q*cz/z;
        if(wall){
          const u=Math.max(0,Math.min(1023,Math.floor((pos[A]+6.2+V*(pos[B]-pos[A])+Q*(pos[C]-pos[A]))*284.444)));
          const h=Math.max(17,Math.min(1006,Math.floor((pos[A+1]-5.58+V*(pos[B+1]-pos[A+1])+Q*(pos[C+1]-pos[A+1]))*284.444)));
          const p=(u+h*1024)*2;
          const up=L[2]+.28*L[1];
          const shade=1-(occlusion[p]*.37+occlusion[p+2*(16*1024-11)+1]*.39*(1-up)+occlusion[p-2*(12*1024-1)+1]*.245*up)/255;
          pixels[ix]=(255<<24)|((Math.min(222,b+V*b1+Q*b2)*shade)<<16)|((Math.min(241,g+V*g1+Q*g2)*shade)<<8)|((Math.min(251,r+V*r1+Q*r2)*shade)|0);
          continue;
        }
        if(groundTri){
          const X=pos[A]+V*(pos[B]-pos[A])+Q*(pos[C]-pos[A]),Z=pos[A+2]+V*(pos[B+2]-pos[A+2])+Q*(pos[C+2]-pos[A+2]);
          const slope=Math.max(0,Math.min(1,(X+38)/34));
          const grade=3.35*Math.max(0,Math.min(1,(Z+16-17*slope)/(16-9*slope)));
          if(Math.abs(pos[A+1]-grade)<.5&&X>-54&&X<42&&Z>-57&&Z<39){
            const ptr=(Math.floor((Z+57)*1024/96)*1024+Math.floor((X+54)*1024/96))*2;
            const sh=(L[0]*ground[ptr]+(L[1]+L[2]*.3)*ground[ptr+1])/255;
            pixels[ix]=((o+V*o1+Q*o2+.001)<<24)|((b+V*b1+Q*b2)*(1-.24*sh)<<16)|((g+V*g1+Q*g2)*(1-.312*sh)<<8)|((r+V*r1+Q*r2)*(1-.344*sh)|0);
            continue;
          }
        }
        pixels[ix]=((o+V*o1+Q*o2+.001)<<24)|((b+V*b1+Q*b2)<<16)|((g+V*g1+Q*g2)<<8)|((r+V*r1+Q*r2)|0);
      }
    }
  }
  if(L[0]>.999)return;
  for(const [x,y,z,brightness,radius] of lights){
    const d=m[3]*x+m[7]*y+m[11]*z+m[15];
    if(d<1)continue;
    vertex.set(x,y,z).project(camera);
    const sx=(1+vertex.x)*hw,sy=(1-vertex.y)*hh;
    if(sx<0||sx>=w||sy<0||sy>=h)continue;
    const r=2*radius*h*dist/(look.height*d),p=brightness*(L[1]*.84+L[2]);
    for(let yy=Math.max(0,Math.floor(sy-r));yy<Math.min(h,sy+r);yy++)
      for(let xx=Math.max(0,Math.floor(sx-r));xx<Math.min(w,sx+r);xx++){
        const j=yy*w+xx;if(depth[j]>1/(d-.28))continue;
        const t=Math.sqrt((xx-sx)**2+(yy-sy)**2)/r;
        if(t>1)continue;
        const intensity=p*smooth((1/depth[j]-d+.28)/.26)*((1-t)**3*.43+1.2*Math.exp(-20*t)+.7*Math.exp(-6*t));
        frame.data[j*4]+=255*intensity;
        frame.data[j*4+1]+=142*intensity;
        frame.data[j*4+2]+=47*intensity;
      }
  }
 }
}
