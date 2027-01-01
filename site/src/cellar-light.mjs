// Bake the light on the tasting counter once. Positions and distances are cm.
// Each sample casts the bottle, its neck, and glass towards the same softbox.
// A second, much dimmer source shines through the red wine onto the wood.
export function lightMap(createCanvas,model){
 const {heel,foot,size}=model.userData.counter;
 const n=832, canvas=createCanvas(n,n),ctx=canvas.getContext('2d');
 const pixels=ctx.createImageData(n,n),data=pixels.data;
 const sat=x=>Math.min(1,Math.max(0,x));
 const ease=t=>t*t*(3-2*t);
 const fall=x=>Math.exp(-x*x);
 let seed=2784;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5}
 const samples=88;
 const rays=Array.from({length:samples},(_,i)=>{
   const a=i*2.39996323,r=Math.sqrt((i+.5)/samples);
   const dx=.79+.3*r*Math.cos(a),dz=-.46+.33*r*Math.sin(a);
   return [dx,dz,1/(dx*dx+dz*dz)]
 });
 function block(x,z,dx,dz,inv,lo,hi,r2){
   const t=Math.max(lo,Math.min(hi,(x*dx+z*dz)*inv));
   const u=x-dx*t,v=z-dz*t;
   return u*u+v*v<r2;
 }
 for(let j=0;j<n;j++){
   const z=((j+.5)/n-.5)*size;
   const band=rand()*3.8;
   for(let i=0;i<n;i++){
     const x=((i+.5)/n-.5)*size;
     const radius=Math.hypot(x,z);
     if(radius>size*.49)continue;
     const dx=x-heel.x,dz=z-heel.z,u=x-foot.x,v=z-foot.z;
     const b=Math.hypot(dx,dz),g=Math.hypot(u,v);
     let shade=0,stem=0,red=0;
     for(let k=0;k<samples;k++){
       const [p,q,t]=rays[k];
       if(block(dx,dz,p,q,t,0,18.8,15.8)||block(dx,dz,p,q,t,18.8,21,10.6)||block(dx,dz,p,q,t,21,30.5,2.95))shade++;
       if(block(u,v,p,q,t,0,9.5,.075))stem++;
       if(block(u,v,p,q,t,11.4,13.55,16.75))red++;
     }
     shade/=samples;stem/=samples;red/=samples;
     // Low raking light on satin-finished walnut. Fine fibres follow the grain.
     const y=z+.24*Math.sin(.28*x+.49*z)+.045*Math.sin(.87*x+z*1.59)+x*.051;
     const fibre=2.8*Math.sin(20.1*y+Math.sin(4.05*y))+
        1.65*Math.sin(13*y+3*Math.sin(2.2*y))+.88*Math.cos(4.3*y);
     const grain=band+fibre+rand()*11;
     const key=fall((x+4.4)/13)*fall((z-.4)/8.2);
     const bounce=fall((x-5.3)/8)*fall((z-2.45)/5.5);
     const beam=fall((z+2.6+.24*x)/3.3)*fall((x+5.1)/9);
     const light=(.83*key+.52*bounce+.25*beam)*(1-.89*shade)*(1-.36*stem)*(1-.44*red);
     // A narrow occlusion band at each contact and a wider soft falloff.
     const occlusion=(1-.64*fall(b/5.15))*(1-.98*fall(Math.max(0,b-3.68)/.44))*
       (1-.37*fall(g/4.5))*(1-.65*fall((g-3.59)/.22))*(1-.65*fall(g/.91));
     const pool=(1-.65*shade)*(1-.77*stem);
     const amber=(fall((g-3.84)/.13)*(.52+.48*Math.cos(Math.atan2(v,u)*3-.9))+
       .54*fall((g-2.94)/.28)+.5*fall((g-1.6)/.49))*pool;
     const ruby=1.07*fall((v-.86+.33*u)/1.33)*fall((u-3.8)/3.3)+
       .7*fall((g-3.14)/.31)*fall((u-2.2)/2.9)+.55*red;
     const t=(j*n+i)*4;
     const micro=(1+.024*grain);
     data[t]=(14+97*light+(light+.08)*grain)*occlusion+micro*(76*amber+72*ruby);
     data[t+1]=(5+51*light+(.7*light+.05)*grain)*occlusion+micro*(46*amber+5*ruby);
     data[t+2]=(8+30*light+(.6*light+.05)*grain)*occlusion+micro*(26*amber+6*ruby);
     data[t+3]=255*ease(sat((size*.49-radius)/11.5))*ease(sat((16-Math.abs(z))/8));
   }
 }
 ctx.putImageData(pixels,0,0);
 return canvas;
}
