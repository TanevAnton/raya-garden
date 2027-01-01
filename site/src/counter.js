// The light map is fixed in world coordinates. The two short reflections
// are distorted virtual images below the counter, foreshortened by the lens.
export const wineView={distance:70.3,elevation:.122,target:-1.07,yaw:.018};
export function counter(T,object,map){
 const {heel,foot,size,lights}=object.userData.counter;
 const surface=new T.Group();
 surface.name='Walnut tasting counter';
 object.add(surface);
 surface.position.y=heel.y+.018;
 map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;
 const layer=texture=>new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
 const plane=new T.Mesh(new T.PlaneGeometry(size,size,16,16),layer(map));
 plane.rotation.x=-Math.PI*.5;plane.renderOrder=-5;
 surface.add(plane);
 const mirrored=[];
 // Satin polish diffuses the strip lights and quickly loses image contrast.
 function image(base,bottle){
   const can=document.createElement('canvas');
   can.width=384;can.height=128;
   const ctx=can.getContext('2d'),img=ctx.createImageData(384,128);
   const blur=(d,r)=>Math.exp(-d*d/(r*r));
   for(let j=0;j<128;j++){
     const y=j/128,fade=(1-y)**3,spread=.024+.205*y;
     for(let i=0;i<384;i++){
       const a=((i+.5)/384-.5)*Math.PI*2;
       const u=Math.sin(a)+.008*Math.sin(1.59*j)+.031*y*Math.sin(7.43*j);
       const key=blur(u+.78,spread+.035)+.37*blur(u+.66,spread+.085);
       const cold=blur(u-.82,spread+.035)+.45*blur(u-.93,spread+.022);
       const rim=blur(Math.abs(u)-.976,spread+.046);
       const l=key*.78+cold*.65+rim*.53;
       const k=(i+384*j)*4,p=img.data;
       if(bottle){
         p[k]=11+116*key+71*cold+51*rim;
         p[k+1]=6+85*key+66*cold+29*rim;
         p[k+2]=8+58*key+78*cold+20*rim;
         p[k+3]=fade*(163-60*y);
       }else{
         p[k]=204+45*key;p[k+1]=159+49*key;p[k+2]=123+60*key;
         p[k+3]=95*fade*l;
       }
     }
   }
   ctx.putImageData(img,0,0);
   const texture=new T.CanvasTexture(can);texture.colorSpace=T.SRGBColorSpace;
   const height=bottle?5.7:3.2;
   const geometry=new T.CylinderGeometry(bottle?3.72:3.55,bottle?3.99:3.68,height,96,1,true,Math.PI);
   const shape=new T.Mesh(geometry,layer(texture));
   shape.position.set(base.x,-height/2,base.z);
   shape.renderOrder=-4;surface.add(shape);
   mirrored.push(shape);
 }
 image(heel,true);image(foot,false);
 return (camera,visible=true)=>{
   // Glints sweep around the curved bowl with the eye. A gentle offset
   // accounts for the off-axis light, with continuous motion on a full turn.
   const c=lights.matrixWorld.elements;
   const azimuth=Math.atan2(camera.position.x-c[12],camera.position.z-c[14]);
   lights.rotation.y=azimuth-.156*Math.sin(azimuth);
   lights.updateMatrixWorld(true);
   surface.visible=visible;
   if(!visible)return;
   for(const shape of mirrored){
     const m=shape.matrixWorld.elements;
     shape.rotation.y=Math.atan2(camera.position.x-m[12],camera.position.z-m[14]);
     shape.updateMatrixWorld(true)
   }
 };
}
