// Detail layer in metres. Call diningDetails(T, root) after restaurant(T, root).
// Reference views R24 (veranda), R27 (gazebo) and N07 (ironwork and pendants).
export function diningDetails(T,root){
  const {PI,cos,sin}=Math,tau=2*PI;
  const g=new T.Group();g.rotation.y=PI-.31;root.add(g);g.name='RAYA · terrace and pavilion details';
  const V=new T.Group(),D=new T.Group();
  V.position.set(26.55,0,.34);D.position.set(18.9,0,16.68);D.rotation.y=-Math.atan(.2);
  g.add(V,D);
  const iron=0x202723,brass=0xb08a4d,trim=0x4d4a3e,soil=0x35281d,glow=0xffecc0;
  let seed=91013;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stacks=new Map([[V,new Map()],[D,new Map()]]);
  let group=V;
  function face(col,a,b,c,d){
    const map=stacks.get(group);
    if(!map.has(col))map.set(col,[]);
    const ar=map.get(col); ar.push(...a,...b,...c);if(d)ar.push(...a,...c,...d);
  }
  const radial=(x,y,z,r,a)=>[x+r*sin(a),y,z+r*cos(a)];
  function lathe(col,x,z,path,n=12){
    for(let i=0;i<n;i++){
      const side=(j,k)=>radial(x,path[j][0],z,path[j][1],tau*(i+k)/n);
      for(let j=1;j<path.length;j++)face(col,side(j-1,0),side(j-1,1),side(j,1),side(j,0));
    }
  }
  // Narrow bent strips seen broadside.
  function scroll(col,n,w,at,curve){
    let A,B;
    for(let k=0;k<=n;k++){
      const [x,y]=curve(k/n),[x0,y0]=curve(k/n-.001),[x1,y1]=curve(k/n+.001);
      const f=w/Math.max(.00001,Math.hypot(x1-x0,y1-y0)),dx=(y1-y0)*f,dy=(x0-x1)*f;
      const C=at(x+dx,y+dy),D=at(x-dx,y-dy);
      if(k)face(col,A,B,D,C); A=C;B=D;
    }
  }
  // Galvanised cross lattice clipped exactly to the elliptical soffits.
  for(const side of [0,1]) for(let bay=0;bay<3;bay++){
    const w=side?10.28/3:4;
    const at=(u,h)=>side?[12.079,h,10.28-w*bay-u]:[bay*w+u,h,10.359];
    const y=u=>5.54+1.013*Math.sqrt(Math.max(0,1-(2*u/w-1)**2));
    for(let k=0;k<32;k++){
      const u=w*k/32,v=w*(k+1)/32;
      face(iron,at(u,y(u)),at(v,y(v)),at(v,y(v)+.051),at(u,y(u)+.051));
    }
    for(const dir of [-1,1])for(let i=-9;i<32;i++){
      const x0=i*w/22;
      const x=h=>dir===1?x0+(h-5.54):w-x0-(h-5.54);
      let prev=null;
      for(let k=0;k<=36;k++){
        const h=5.54+k*1.387/36,u=x(h),inFrame=u>.05&&u<w-.05&&h>y(u);
        if(!!prev!==inFrame||k===36){
          if(prev){
            const hi=k===36?h:h-.018;
            face(trim,at(prev[0]-.011,prev[1]),at(prev[0]+.011,prev[1]),at(x(hi)+.011,hi),at(x(hi)-.011,hi));
          }
          prev=inFrame?[u,h]:null;
        }
      }
    }
  }
  // Black tapered wire cages surrounding the suspended brass lamp rings.
  for(let i=0;i<4;i++){
    const x=1.5+3*i,z=7.77;
    lathe(iron,x,z,[[5.32,.236],[5.365,.254],[5.378,.241]],20);
    lathe(iron,x,z,[[5.939,.465],[6.003,.465],[6.003,.441]],24);
    for(let j=0;j<20;j++){
      const p=(a,h,r)=>radial(x,h,z,r,tau*j/20+a);
      face(iron,p(-.021,5.35,.245),p(.021,5.35,.245),p(.015,5.97,.46),p(-.015,5.97,.46));
      if(j%5===0){
        face(glow,p(-.049,5.535,.32),p(.049,5.535,.32),p(.049,5.73,.32),p(-.049,5.73,.32));
        face(trim,p(-.021,5.99,.45),p(.021,5.99,.45),p(.07,6.21,.033),p(-.07,6.21,.033));
      }
    }
  }
  // Fine pinnate fronds against the illuminated terrace glazing.
  const greens=[0x304c24,0x405e25,0x719038,0x516f31,0x879941];
  function palm(x,y,z,s){
    lathe(0x865434,x,z,[[y,.19*s],[y+.455*s,.298*s],[y+.51*s,.298*s],[y+.51*s,.257*s]]);
    lathe(soil,x,z,[[y+.49*s,.266*s],[y+.49*s,.006*s]]);
    for(let i=0;i<13;i++){
      const a=i*2.399,d=(.5+.52*rand())*s,h=(.88+.53*rand())*s;
      const p=(t,u=0,v=0)=>[x+d*t*t*sin(a)+u*cos(a),y+.48*s+h*t*(2-1.08*t)+v,z+d*t*t*cos(a)-u*sin(a)];
      for(let j=0;j<12;j++){
        const t=j/12,q=(j+1)/12;
        face(greens[1],p(t,-.014*s),p(t,.014*s),p(q,.013*s),p(q,-.013*s));
        if(j>=3)for(const l of [-1,1]){
          const len=s*(.12+.128*sin(t*PI));
          face(greens[(i+j+(l+1))%5],p(t),p(t+.095,l*len,-.17*s*rand()),p(q-.008));
        }
      }
    }
  }
  for(const x of [.64,5.45,11.38])palm(x,3.407,9.43,.93);
  palm(11.39,3.407,5.3,1.15);
  palm(13.54,3.425,2.38,.88);
  // Woven chair rails, both above and below each seat's curved wood cap.
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)for(const dir of [-1,1]){
    const x=1.5+3*i,z=2.72+j*2.89+dir*.96;
    const f=(t,y)=>[x+.29*t,y,z+dir*(.041+.045*(1-t*t))];
    for(let k=0;k<8;k++){
      const a=k/4-1,b=a+.25;
      face(iron,f(a,4.291),f(b,4.291),f(b,4.319),f(a,4.319));
      face(0x8c5c37,f(a,4.319),f(b,4.319),f(b,4.369),f(a,4.369));
      face(iron,f(a,3.88),f(a+.07,3.88),f(a+.07,4.29),f(a,4.29));
    }
  }
  group=D;
  const x=29.5*Math.sqrt(1.04),z=.02*1.64,r=1.30*1.64,h=y=>.34+(y-.11)*1.64;
  const at=(angle,height,rad)=>radial(x,height,z,rad,angle);
  // Return curls nest in the 18 existing crown arches, each on a vertical
  // tangent. Tiny forged leaves sit at the base of the curtain stays.
  lathe(iron,x,z,[[h(1.933),r+.019],[h(1.985),r+.019]],72);
  lathe(trim,x,z,[[h(1.956),r+.023],[h(1.965),r+.023]],72);
  for(let i=0;i<18;i++){
    const a=(i+.5)*tau/18;
    const map=(u,v)=>at(a+u/r,h(2.011)+v,r+.008);
    for(const s of [-1,1])scroll(iron,16,.008,map,t=>{
      const b=t*2.34*PI-.21,R=.081*(1-.79*t);
      return [s*(.133+R*cos(b)),.042+R*sin(b)];
    });
    face(iron,map(-.012,0),map(-.012,.194),map(.012,.194),map(.012,0));
    face(trim,map(0,.239),map(-.028,.194),map(0,.159),map(.028,.194));
  }
  // Ball finial and two opposing forged tendrils.
  for(const s of [-1,1])scroll(iron,22,.012,(u,v)=>[x+u,h(2.9)+v,z],t=>{
    const a=PI-t*2.56*PI,R=.094*(1-t*.76);
    return [s*(.094+R*cos(a)),R*sin(a)-.03*t];
  });
  for(let i=0;i<6;i++){
    const a=(i-.5)*PI/3,[cx,,cz]=at(a,0,r);
    for(const y of [.91,1.82,1.944]){
      const R=y===.91?.099:.086;
      lathe(iron,cx,cz,[[h(y)-.074,R*.71],[h(y)-.045,R],[h(y)+.045,R],[h(y)+.066,R*.72]],10);
      lathe(brass,cx,cz,[[h(y)-.016,R+.008],[h(y)+.016,R+.008]],10);
    }
    const p=(u,v)=>[cx+.069*sin(a)+u*cos(a),h(.91)+v,cz+.069*cos(a)-u*sin(a)];
    for(const s of [-1,1]){
      scroll(iron,13,.019,p,t=>[s*.174*sin(t*PI)*(1-.4*t),.435*t]);
      for(let j=0;j<6;j++){
        const t=j/7,u=s*.174*sin(t*PI)*(1-.4*t),v=.435*t;
        face(iron,p(u,v),p(u+s*.07,v+.025),p(u+s*.099,v+.12),p(u+s*.017,v+.074));
      }
    }
  }
  // The white garden trellis behind the rightmost drape is visible from
  // the lawn on the final approach. Leave the opening to the deck clear.
  const plane=(u,y)=>[32.339,y,u];
  for(const z of [-3.35,-1.92,-.49,.94]){
    lathe(0xbcb89f,32.339,z,[[.34,.056],[1.535,.056],[1.614,.009]],8);
    if(z>.9)continue;
    for(const y of [.49,1.38])face(0xbcb89f,plane(z,y),plane(z+1.43,y),plane(z+1.43,y+.063),plane(z,y+.063));
    for(let i=-4;i<8;i++)for(const s of [-1,1]){
      const u=.18*i,V=Math.max(u,.026),W=Math.min(u+.83,1.403);
      if(W<=V)continue;
      const p=(v,delta)=>plane(z+v,.54+(s<0?.84:0)+s*(v-u)+delta);
      face(0xd0cbb6,p(V,-.013),p(W,-.013),p(W,.013),p(V,.013));
    }
  }
  for(const [parent,map] of stacks) for(const [color,arr] of map){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(arr,3));
    geom.computeVertexNormals();
    const m=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.72,emissive:color===glow?0xffbe71:0});
    m.name=parent===V?'Veranda furnishings':'Pergola ironwork';
    const mesh=new T.Mesh(geom,m);mesh.name=m.name;parent.add(mesh);
  }
}
