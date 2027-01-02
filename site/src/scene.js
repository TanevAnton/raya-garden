import {Vector3} from 'three';
// A camera pose is azimuth, elevation, horizontal field at focus (metres),
// target in the model's survey frame, camera distance and title offset.
const PI=Math.PI;
export const home=[2.975,.287,132,-8.3,3.85,-10.1,127,1];
export const views=[
  [-.42,.09,31.7,-4.1,7.24,8.2,24,1.04],
  [3.53,.1,23,-30.14,2.6,-20.4,11.28,.7],
  [3.06,.105,15,-38.54,2.31,-35.89,9.1,1.08]
];
export const angles=[home,[.123,.29,112,-6,5.04,3,111,0],[-1.099,PI/2-.0001,116,-5.5,1.85,-9,295,0]];
export const targets=[[14,10.45,-6],[-21.45,7.92,-11.3],[-33.12,4.2,-32.95]];
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function cameraView(camera,state,w,h,immersive=false,fit=0,anchor=.5){
 const [a,e,span,x,y,z,d,t]=state;
 const aspect=w/h,scale=immersive?0:t,mobile=aspect<.94;
 let shift=mobile?0:(aspect<1.17?.125:.145)*scale;
 let drop=mobile?.609+.016*scale:.521+.018*scale;
 const width=span*(mobile?(.734+Math.max(0,aspect-.68)*.48):1);
 let height=Math.max(width/aspect,span*(e>1.3?.99:.48));
 // The photo is displayed with object-fit:cover. Blend to that same
 // horizontal and vertical crop while approaching the photo's viewpoint.
 if(fit>0){
   const ratio=Math.max(1,1.5/aspect);
   const targetShift=.145*t+(ratio-1)*(.5+.145*t-anchor);
   height+=(span/Math.max(1.5,aspect)-height)*fit;
   shift+=(targetShift-shift)*fit;
   drop+=(.513-drop)*fit;
 }
 camera.aspect=aspect;
 camera.fov=Math.atan2(height*.5,d)*360/PI;
 camera.position.set(x+Math.sin(a)*Math.cos(e)*d,y+Math.sin(e)*d,z+Math.cos(a)*Math.cos(e)*d);
 camera.lookAt(x,y,z);
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 camera.projectionMatrix.elements[8]=-shift*2;
 camera.projectionMatrix.elements[9]=drop*2-1;
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 const horizon=drop-Math.tan(e)*d/height;
 return {horizon,width:height*aspect,depth:d,height,shift,drop,aspect};
}

