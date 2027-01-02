import {restore} from './packing.js';
import {DataTexture,RGFormat,LinearFilter,BufferGeometry,BufferAttribute,Mesh,Points,Scene,ShaderMaterial,WebGLRenderer,DoubleSide,AdditiveBlending,Vector3,Matrix4} from 'three';
import {software} from './software.js';
export function unpack(bytes){
 bytes=restore(bytes);
 const [n,k]=new Uint32Array(bytes,0,2),precisionOrigin=[-4.4,7.3,8.64];
 const surfaceID=new Uint8Array(n),position=new Float32Array(n*3), tint=[0,1,2].map(()=>new Uint8Array(n*3));
 const u=new Uint8Array(bytes,16),s=new Int16Array(bytes,16);
 for(let i=0;i<n;i++)surfaceID[i]=u[i*16+15];
 for(let i=0,j=0;i<n;i++,j+=3)for(let l=0;l<3;l++){
   position[j+l]=surfaceID[i]===4?precisionOrigin[l]+s[i*8+l]/16000:s[i*8+l]/160;
   tint[0][j+l]=u[i*16+6+l];tint[1][j+l]=u[i*16+9+l];tint[2][j+l]=u[i*16+12+l];
 }
 return {position,tint,surfaceID,index:new Uint32Array(bytes,16+16*n,k)};
}
export function gpu(canvas,data,lights){
 const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
 if(!ctx)throw Error('software');
 const renderer=new WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true});
 renderer.setClearColor(0,0);
 const scene=new Scene(),g=new BufferGeometry();
 g.setAttribute('position',new BufferAttribute(data.position,3));
 g.setAttribute('kind',new BufferAttribute(data.surfaceID,1));
 g.setIndex(new BufferAttribute(data.index,1));
 ['morning','sunset','evening'].forEach((a,i)=>g.setAttribute(a,new BufferAttribute(data.tint[i],3,true)));
 const atlas=new DataTexture(data.occlusion||new Uint8Array(2),data.occlusion?1024:1,data.occlusion?1024:1,RGFormat);
 atlas.minFilter=atlas.magFilter=LinearFilter;atlas.needsUpdate=true;
 const garden=new DataTexture(data.ground||new Uint8Array(2),data.ground?1024:1,data.ground?1024:1,RGFormat);
 garden.minFilter=garden.magFilter=LinearFilter;garden.needsUpdate=true;
 const uniforms={groundMap:{value:garden},mount:{value:atlas},lightMix:{value:new Vector3(0,1,0)},mood:{value:new Vector3()},distanceToSite:{value:100},haze:{value:1},pixelScale:{value:1}};
 const vertexShader=`
 attribute vec3 morning,sunset,evening; attribute float kind;
 uniform vec3 lightMix;
 varying vec3 vColor,site; varying float depth,matId;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   depth=-p.z; site=position; matId=kind;
   vColor=morning*lightMix.x+sunset*lightMix.y+evening*lightMix.z;
   gl_Position=projectionMatrix*p;
 }`;
 const fragmentShader=`
 uniform float distanceToSite,haze;
 uniform vec3 mood,lightMix;
 uniform sampler2D mount,groundMap;
 float h2(vec2 xy){
   vec3 p=fract(vec3(xy.xyx)*.1031);
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float field(vec2 xy){
   vec2 i=floor(xy),t=fract(xy);
   t=t*t*(3.-2.*t);
   return mix(mix(h2(i),h2(i+vec2(1.,0.)),t.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.)),t.x),t.y);
 }
 varying vec3 vColor,site; varying float depth,matId;
 void main(){
   float d=depth-distanceToSite;
   float f=smoothstep(12.,100.,d)*haze;
   vec3 base=vColor;
   float footprint=length(fwidth(site));
   vec3 norm=normalize(cross(dFdx(site),dFdy(site))+vec3(.0000001));
   vec3 eye=normalize(cameraPosition-site);
   vec3 bounce=reflect(-eye,norm);
   float closeDetail=1.-smoothstep(.032,.21,footprint);
   if(matId>8.5){
     float glint=pow(max(0.,dot(bounce,normalize(vec3(-.69,.45,.39)))),28.);
     float rim=pow(1.-abs(dot(eye,norm)),3.);
     base+=vec3(.99,.78,.49)*glint*(.16+.2*lightMix.y)+mood*rim*.115;
   } else if(matId>7.5){
     vec2 st=vec2(site.x+.47*site.z,site.y+.18*site.z);
     float folds=sin(31.*st.x+field(2.*st)*.77);
     float warp=field(st*vec2(98.,5.))-.5;
     base*=1.+(.042*folds+.086*warp)*closeDetail;
     base+=vec3(.057,.039,.017)*pow(1.-abs(dot(eye,norm)),2.);
   } else if(matId>6.5){
     vec2 st=vec2(site.x+.72*site.z,site.y+.24*site.z);
     float pores=field(st*113.)-.5;
     float cloud=field(st*2.7)-.5;
     base*=1.+(pores*.063+cloud*.056)*closeDetail;
   } else if(matId>5.5){
     vec2 direction=vec2(.874,-.486);
     vec2 st=vec2(dot(direction,site.xz),dot(direction.yx*vec2(-1.,1.),site.xz))+site.y*vec2(.41,.72);
     st.y+=.036*field(st*vec2(.68,2.4));
     float grain=field(st*vec2(2.4,97.))-.5;
     float rut=field(st*vec2(1.3,25.))-.5;
     base*=1.+(grain*.27+rut*.22)*closeDetail;
     base+=vec3(.061,.039,.017)*pow(1.-abs(dot(eye,norm)),4.);
   } else if(matId>4.5){
     vec2 uv=(site.xy+vec2(6.20,-5.58))/3.60;
     float contact=texture2D(mount,uv).r;
     float projectedShadow=texture2D(mount,uv+vec2(-.011,.016)).g;
     float glow=texture2D(mount,uv+vec2(.0006,-.012)).g;
     float t=lightMix.z+.28*lightMix.y;
     float occlusion=contact*.37+projectedShadow*.39*(1.-t)+glow*.245*t;
     float rough=(h2(floor(site.xy*740.))-.5)*.021+(field(site.xy*105.)-.5)*.018;
     vec2 arch=site.xy-vec2(-4.20,6.32);
     float shade=smoothstep(2.27,2.37,length(arch));
     vec2 crossbar=abs(fract(vec2(arch.x+arch.y,arch.x-arch.y)/.137)-.5);
     float net=1.-smoothstep(.042,.23,min(crossbar.x,crossbar.y));
     base=min(base,vec3(.984,.945,.87))*(1.-occlusion+rough-shade*(net*.096+.06)*lightMix.x);
   } else if(matId>3.5){
     vec3 toEye=normalize(cameraPosition-site);
     vec3 ref=reflect(-toEye,norm);
     float bevel=1.-abs(norm.z);
     float spec=pow(max(0.,dot(ref,normalize(vec3(-.6,.33,1.)))),15.);
     float sheen=.013*field(vec2(site.x*12.,site.y*747.));
     base+=vec3(1.,.96,.89)*(.27*spec*(.24+.76*bevel)+sheen);
     base+=vec3(.045,.054,.072)*smoothstep(.0,.44,ref.y)*(.9-.65*lightMix.z);
   } else if(matId>2.5) {
     vec3 toEye=normalize(cameraPosition-site);
     float view=1.-abs(dot(toEye,norm));
     vec3 refl=reflect(-toEye,norm);
     float az=atan(refl.z,refl.x+.00001);
     float ridge=.037*sin(az*15.)+.012*sin(az*38.)+.008*sin(az*96.);
     float skyline=smoothstep(-.01,.018,refl.y+ridge);
     vec3 env=mix(vec3(.09,.165,.136),mood*(.77+.34*max(refl.y,0.)),skyline);
     float sunDisk=pow(max(0.,dot(refl,normalize(vec3(-.63,.19,.61)))),97.);
     float band=1.-smoothstep(.012,.124,abs(refl.y+ridge));
     vec2 city=vec2(az*131.,refl.y*195.);
     float lamps=step(.803,h2(floor(city)))*max(0.,1.-length(fract(city)-.5)*2.);
     env+=vec3(1.,.693,.37)*(lightMix.y*sunDisk+band*(.17+.77*lamps)*(1.-lightMix.x));
     base=mix(base,env,.073+.382*view*view+.15*lightMix.x);
     base+=vec3(.032,.029,.023)*smoothstep(.84,1.,sin(site.x*5.+site.z*2.));
   } else if(matId>.5) {
     vec2 local=site.xz+site.y*vec2(.72,.26);
     float grain=(field(local*4.6)-.5)*.23+(field(local*17.)-.5)*.32;
     float softness=1.-smoothstep(.055,.34,footprint);
     float detail=(field(local*1.35)-.5)*.21+grain*softness;
     base*=1.+detail*(matId>1.5?.7:1.0)*(1.-smoothstep(.28,1.3,footprint));
   }
   if(site.y<3.96&&abs(norm.y)>.46){
     vec2 uv=(site.xz+vec2(54.,57.))/96.;
     float slope=clamp((site.x+38.)/34.,0.,1.);
     float y0=3.35*clamp((site.z+16.-17.*slope)/(16.-9.*slope),0.,1.);
     float a=1.-smoothstep(.34,.61,abs(site.y-y0));
     vec2 castAmount=texture2D(groundMap,uv).rg;
     float shade=dot(castAmount,vec2(lightMix.x,lightMix.y+.3*lightMix.z));
     base*=1.-vec3(.344,.312,.24)*a*shade;
   }
   vec3 col=mix(base,mood,.76*f);
   float a=1.-smoothstep(68.,110.,d)*haze;
   gl_FragColor=vec4(col*a,a);
 }`;
 const surface=new Mesh(g,new ShaderMaterial({uniforms,vertexShader,fragmentShader,side:DoubleSide}));
 surface.frustumCulled=false;scene.add(surface);
 const dots=new BufferGeometry();
 dots.setAttribute('position',new BufferAttribute(new Float32Array(lights.flatMap(l=>l.slice(0,3))),3));
 dots.setAttribute('params',new BufferAttribute(new Float32Array(lights.flatMap(l=>l.slice(3,5))),2));
 const sprites=new Points(dots,new ShaderMaterial({uniforms,transparent:true,blending:AdditiveBlending,depthWrite:false,
   vertexShader:`attribute vec2 params;uniform float pixelScale;uniform vec3 lightMix;varying float power;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    power=params.x*(lightMix.y*.84+lightMix.z);
    p.z+=.24;gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(pixelScale*params.y/(-p.z)*4.,2.,240.);
   }`,
   fragmentShader:`varying float power;void main(){
    float r=2.*length(gl_PointCoord-.5);float a=pow(max(1.-r,0.),3.)*.43+exp(-20.*r)*1.2+exp(-6.*r)*.7;
    gl_FragColor=vec4(1.,.55,.18,a*power);
   }`
 }));sprites.frustumCulled=false;scene.add(sprites);
 return (camera,w,h,look)=>{
   if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
   uniforms.lightMix.value.fromArray(look.light);
   uniforms.mood.value.fromArray(look.fog).multiplyScalar(1/255);
   uniforms.distanceToSite.value=look.depth;
   uniforms.pixelScale.value=h*look.depth/look.height;
   uniforms.haze.value=look.haze;
   renderer.render(scene,camera)
 }
}
export function cpu(canvas,data,lights){
 const pixel=canvas.getContext('2d',{alpha:true}),draw=software(data,lights);
 let frame;
 return (camera,w,h,look)=>{
   if(!frame||w!==canvas.width||h!==canvas.height){
     canvas.width=w;canvas.height=h;frame=pixel.createImageData(w,h);
   }
   draw(camera,w,h,look,frame);pixel.putImageData(frame,0,0);
 }
}
export function lighting(state,light,cam){
 const sky=[[187,211,211],[238,161,122],[49,71,109]];
 const fog=[0,1,2].map(k=>light[0]*sky[0][k]+light[1]*sky[1][k]+light[2]*sky[2][k]);
 return {...cam,light,fog,haze:Math.max(0,Math.min(1,(1.25-state[1])/.48))}
}
