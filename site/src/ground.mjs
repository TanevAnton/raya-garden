// Site-specific receiver map. Reproject the bake's directional depth buffers
// onto the sloping land grid before quantisation. Sun and sky share two channels.
export function makeGround(){
 const n=1024, step=96/n, size=n*n, shadow=new Float32Array(size*2);
 const clamp=x=>Math.max(0,Math.min(1,x));
 const grade=new Float32Array(size);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i+.5)*step-54,z=(j+.5)*step-57;
   const t=clamp((x+38)/34);
   grade[i+n*j]=3.35*clamp((z+16-17*t)/(16-9*t))+.17;
 }
 function project(view,u,v,res,R,buf,channel,weight){
    for(let j=0,h=0;j<n;j++){
      const z=(j+.5)*step-48;
      for(let i=0;i<n;i++,h++){
        const x=(i+.5)*step-48,y=grade[h];
        const a=Math.round((u.x*x+u.y*y+u.z*z)*res+R/2);
        const b=Math.round((v.x*x+v.y*y+v.z*z)*res+R/2);
        if(a<0||b<0||a>=R||b>=R)continue;
        const d=buf[b*R+a]-(view.x*x+view.y*y+view.z*z);
        if(d<=.12)continue;
        if(channel<2)shadow[2*h+channel]+=weight;
        else {
          const mix=weight*(.25+.75/(1+.23*d));
          shadow[h*2]+=mix;shadow[h*2+1]+=mix;
        }
      }
    }
 }
 function finish(){
   const out=new Uint8Array(2*size);
   for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++)for(let c=0;c<2;c++){
     const a=2*(j*n+i)+c,b=2*n;
     const low=4*shadow[a]+2*(shadow[a+b]+shadow[a-b]+shadow[a+2]+shadow[a-2])+shadow[a+b+2]+shadow[a+b-2]+shadow[a-b+2]+shadow[a-b-2];
     out[a]=Math.round(31*clamp(low/16))*8;
   }
   return out;
 }
 return {project,finish}
}
