// The forest outside the modelled property is illustrative.
// Positions in metres, in the hotel's coordinate system, before the scene scale.
export function woods(T, parent) {
  const {sin,cos,abs,min,max,PI,hypot,sqrt,atan2} = Math, tau=2*PI;
  const clamp=t=>min(1,max(0,t)), fade=t=>clamp(t)**2*(3-2*clamp(t));
  let seed=873922;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const pos=new Float32Array(89500*9),rgb=new Float32Array(89500*9);let offset=0;
  const normal=new Float32Array(pos.length);
  const materials=new Map(),layers=[];
  function color(hex){
    if(!materials.has(hex))materials.set(hex,new T.Color(hex).toArray());
    return materials.get(hex);
  }
  const tone=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const vertex=(p,c)=>{
    pos[offset]=p[0];rgb[offset++]=c[0];
    pos[offset]=p[1];rgb[offset++]=c[1];
    pos[offset]=p[2];rgb[offset++]=c[2];
  };
  function tri(a,b,c,ca,cb=ca,cc=ca){
    vertex(a,ca);vertex(b,cb);vertex(c,cc);
  }
  // Give adjacent faces a common sky response, while keeping the ridges
  // of individual branch fans perceptible at low sun angles.
  function round(start,x,y,z,r,h,up=.26) {
    for(let i=start;i<offset;i+=3){
      const vx=(pos[i]-x)/r,vy=(pos[i+1]-y)/h+up,vz=(pos[i+2]-z)/r;
      const scale=1/max(.001,hypot(vx,vy,vz));
      normal[i]=vx*scale;normal[i+1]=vy*scale;normal[i+2]=vz*scale;
    }
  }
  function finish(name,far=false){
    if(offset>pos.length)throw Error('Forest batch exceeded its vertex allocation');
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos.slice(0,offset),3));
    g.setAttribute('color',new T.BufferAttribute(rgb.slice(0,offset),3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const nn=g.attributes.normal.array;
    for(let i=0;i<offset;i+=3){
      if(!(normal[i]||normal[i+1]||normal[i+2]))continue;
      const dx=normal[i]+nn[i]*.14,dy=normal[i+1]+nn[i+1]*.14,dz=normal[i+2]+nn[i+2]*.14;
      const len=max(.001,hypot(dx,dy,dz));
      nn[i]=dx/len;nn[i+1]=dy/len;nn[i+2]=dz/len;
    }
    normal.fill(0,0,offset);
    const m=new T.MeshStandardMaterial({roughness:.96,vertexColors:true,side:T.DoubleSide});
    m.name='Raya '+name;m.userData.environment=true;
    const o=new T.Mesh(g,m);o.name=m.name;
    o.userData.environment=true;o.userData.noShadow=far;
    parent.add(o);layers.push(o);offset=0;
  }

  // Rounded lawn perimeter and landscape heights. Contours immediately outside
  // the lawn are smooth, then become steeper towards the wooded ravines.
  const X=-5.5,Z=-9,A=46.43,B=38.95;
  function ground(x,z){
    const t=clamp((x+38)/34);
    return 3.35*clamp((z+16-17*t)/(16-9*t));
  }
  function track(z){
    const t=z-29.9;
    return [-20.25+.609*t+2.55*sin(t*.097),3.12+2.74*max(0,1-t/9)**2];
  }
  function altitude(x,z,d){
    const upper=ground(x,z);
    const relief=.45*sin(x*.057+z*.035)+.29*sin(z*.128-.47)
      +.22*sin(x*.139-z*.082)+.21*cos(.071*x-.079*z);
    const hill=clamp((z-Z+25)/79);
    const grade=(.218-.112*hill+.042*cos(x*.061+z*.04))*d*fade((d+4)/34);
    let y=upper+relief*(1.9+min(d,85)*.111)*fade(d/21)-grade;
    if(z>29.9){
      const [rx,w]=track(z);
      y+=(3.35-y)*(1-fade((abs(x-rx)-w-2)/11))*(1-fade((z-65)/24));
    }
    return y;
  }
  // An outward normal offset of the exact rounded rectangular ground plan.
  function contour(a,d){
    const c=cos(a),s=sin(a),cx=abs(c),sz=abs(s),r=s<0?12:15;
    let dist=min((A+d)/cx,(B+d)/sz);
    if(cx*dist>A-r&&sz*dist>B-r){
      const dot=cx*(A-r)+sz*(B-r), cross=cx*(B-r)-sz*(A-r);
      dist=dot+sqrt(max(0,(r+d)**2-cross**2));
    }
    const x=X+c*dist,z=Z+s*dist;
    return [x,altitude(x,z,d),z];
  }
  const lawn=color(0x96a654),forestFloor=color(0x445627),farFloor=color(0x354f3e);
  function point(p,d,a){
    const [x,y,z]=p;
    const v=.87+sin(x*.31)*.045+cos(z*.15)*.042+.14*rnd();
    const green=mix(mix(lawn,forestFloor,fade(d/9)),farFloor,fade((d-4)/37));
    return {p,c:tone(green,v),a};
  }
  // Exact shared edge, including the two different corner radii.
  const rows=[-47.95,-47.81,-47.4,-46.54,-45.14,-43.1,-40.2,-37.4,-35.95];
  for(let z=-34;z<=14;z+=2)rows.push(z);
  rows.push(14.95,18,21.5,24.5,26.8,28.32,29.28,29.79,29.95);
  let inner=[];
  for(const z of rows){
    const r=z<Z?12:15,cut=max(0,abs(z-Z)-B+r),w=A-r+sqrt(max(0,r*r-cut*cut));
    for(let i=0;i<=48;i+=(z===rows[0]||z===rows.at(-1))?1:48){
      const x=X+(2*i/48-1)*w;
      inner.push(point([x,ground(x,z),z],0,(atan2(z-Z,x-X)+tau)%tau));
    }
  }
  inner.sort((a,b)=>a.a-b.a);
  function join(u,v){
    let i=0,j=0;
    while(i<u.length||j<v.length){
      const a=u[i%u.length],b=v[j%v.length];
      if(j>=v.length||(i<u.length&&(u[i+1]?.a??u[0].a+tau)<(v[j+1]?.a??v[0].a+tau))){
        const c=u[++i%u.length];tri(a.p,c.p,b.p,a.c,c.c,b.c);
      }else{
        const c=v[++j%v.length];tri(a.p,c.p,b.p,a.c,c.c,b.c);
      }
    }
  }
  for(const d of [2.4,6,12,20,29,39,51,65,81,98,116,132]){
    const outer=Array.from({length:112},(_,i)=>{
      const a=i/112*tau;
      return point(contour(a,d),d,a);
    });
    join(inner,outer);inner=outer;
  }
  // Both entry lanes merge just outside the original forecourt and curve into the trees.
  let previous;
  for(let i=0;i<=38;i++){
    const z=29.88+i*.955,[x,w]=track(z),y=3.394-.06*max(0,z-61)**1.32;
    const row=[-w-.18,-w,w,w+.18].map(off=>[x+off,y,z]);
    if(previous)for(let k=0;k<3;k++){
      const c=color(k===1?0xbcb4a2:0xe6d9c0);
      tri(previous[k],row[k],row[k+1],c);tri(previous[k],row[k+1],previous[k+1],c);
    }
    previous=row;
  }
  finish('hillside');

  // Branch clusters grow in offset tiers. Each one has its own apex, irregular
  // margins and a shadowed underside so the silhouette breaks up at low angles.
  const pines=[0x28482e,0x325442,0x38582b,0x355d44,0x3e613f,0x395636];
  const oaks=[0x688748,0x859d55,0x648042,0x5d8050,0x4c7040,0x507845,0x78914d,0x416746];
  const under=color(0x3a5746),bark=color(0x604934),haze=color(0x476259);
  function plume(x,y,z,w,h,base,count,sylvan,underneath=true){
    const start=offset;
    const turn=rnd()*tau,axis=.77+rnd()*.36;
    const tip=[x+w*(rnd()-.5)*.49,y+h,z+w*(rnd()-.5)*.49];
    const belly=[x,y-h*(sylvan?.16:.71),z];
    const crown=tone(base,1.21+.23*rnd()),dark=tone(base,.35);
    let first,last;
    for(let k=0;k<=count;k++){
      const a=turn+tau*(k+(rnd()-.5)*.32)/count,L=w*(.78+.38*rnd());
      const b=k===count?first:[x+L*cos(a),y+h*(rnd()-.5)*.38,z+L*sin(a)*axis];
      if(!first)first=b;
      if(last){
        const edge=tone(base,(sylvan?.75:.65)+rnd()*.34);
        tri(tip,b,last,crown,edge,edge);
        if(underneath)tri(last,b,belly,edge,edge,dark);
      }
      last=b;
    }
    round(start,x,y,z,w,h,sylvan?.42:.33);
  }
  function trunk(x,y,z,h){
    const w=h*.02;
    let last;
    const apex=[x,y+.79*h,z];
    for(let i=0;i<=4;i++){
      const b=[x+cos(i*PI*.5)*w,y-.44,z+sin(i*PI*.5)*w];
      if(last)tri(last,apex,b,bark);
      last=b;
    }
  }
  function pine(x,y,z,h,r,c,quality){
    const n=[3,4,6][quality];
    const angle=rnd()*tau,lean=rnd()*.09*h;
    for(let i=0;i<n;i++){
      const t=i/n,w=r*(1-.79*t),j=i*2.39+angle;
      const base=y+h*(.15+.81*t);
      const x1=x+cos(angle)*lean*t+cos(j)*w*.12,z1=z+sin(angle)*lean*t+sin(j)*w*.12;
      plume(x1,base,z1,w,min(h*(.5-.22*t),h+y-base),tone(c,.72+t*.55),[5,6,8][quality],true,quality>0);
      if(quality===2||(quality===1&&z<28))
        fan(x1,base,z1,w,min(h*(.5-.22*t),h+y-base),tone(c,.75+t*.54),quality===2?6:5);
    }
  }
  const ico=new T.IcosahedronGeometry(1,0).getAttribute('position').array;
  function lobe(x,y,z,r,h,c) {
    const start=offset;
    const yaw=rnd()*tau,sc=sin(yaw),cc=cos(yaw);
    for(let i=0;i<ico.length;i+=9){
      const k=.805+.16*rnd();
      for(let j=0;j<9;j+=3){
        const a=ico[i+j],b=ico[i+j+1],d=ico[i+j+2],S=1+.168*sin(a*13.53+b*19.7+d*12.01+yaw);
        vertex([x+(cc*a+sc*d)*r*S,y+b*h*S,z+(cc*d-sc*a)*r*S],tone(c,k*(.89+.4*b)));
      }
    }
    round(start,x,y,z,r,h);
  }
  // An independent generator ensures changing foliage density never moves
  // a tree into the camera track. Upper masses of leaflets fan out in
  // alternating directions and wrap the crown with uneven, scalloped edges.
  let twigSeed=113;
  function twig(){twigSeed=(Math.imul(twigSeed,1664525)+1013904223)>>>0;return twigSeed/4294967296}
  function sprays(x,y,z,r,h,c,n) {
    const yaw=twig()*tau;
    for(let k=0;k<n;k++){
      const a=yaw+k*2.39996+.42*twig(),b=(k+twig())/n*1.14-.16,t=sqrt(1-b*b);
      const u=x+r*cos(a)*t*.88,v=y+b*h*.95,w=z+r*sin(a)*t*.88;
      const base=tone(c,(.8+.51*b)*(.78+twig()*.56));
      const size=r*(.17+twig()*.19);
      const peak=[u+size*.22,v+size*.69,w],end=[u,v-size*.64,w+size*.18];
      let prev,first;
      const from=offset;
      for(let j=0;j<=4;j++){
        const f=a+j*PI/2,L=size*(.81+.45*twig());
        const point=j===4?first:[u+cos(f)*L,v+(twig()-.46)*L*.82,w+sin(f)*L];
        if(!first)first=point;
        if(prev){
          tri(peak,point,prev,tone(base,1.44),base,base);
          if(j===1||j===4)tri(end,prev,point,tone(base,.63),base,base);
        }
        prev=point;
      }
      round(from,u,v,w,size,size,.45);
    }
  }
  // Lateral fir boughs angle down from the stem and curl back up slightly
  // at their tips. A darker, overlapping lower tier hides the interior.
  function fan(x,y,z,r,h,c,count) {
    const yaw=twig()*tau;
    for(let i=0;i<count;i++){
      const a=yaw+tau*(i+twig()*.49)/count,l=r*(.96+twig()*.24);
      const dx=cos(a)*l,dz=sin(a)*l,b=y+h*(.12*twig()-.09);
      const root=[x+dx*.17,y+h*.63,z+dz*.17];
      const tip=[x+dx,b,z+dz];
      const tint=tone(c,.87+.4*twig()),bright=tone(tint,1.19);
      const from=offset;
      for(let j=-1;j<=1;j+=2){
        const edge=[x+dx*.75+j*.35*dz,b-h*.10,z+dz*.75-j*.35*dx];
        if(j===1)tri(root,tip,edge,bright,tint,tone(tint,.71));
        else tri(root,edge,tip,bright,tone(tint,.71),tint);
      }
      round(from,x,y,z,r,h,.51);
    }
  }
  function hardwood(x,y,z,h,r,c,quality){
    const n=[3,4,6][quality],start=rnd()*tau;
    // Large crown and smaller, asymmetrical lobes.
    if(quality){
      lobe(x,y+h*.57,z,r*.96,h*.487,c);
      if(z<16)sprays(x,y+h*.57,z,r*.96,h*.487,c,6);
    }
    else plume(x,y+h*.54,z,r*.97,h*.425,c,6,false,false);
    for(let i=0;i<n;i++){
      const t=i/n,a=start+2.39996*i;
      const w=r*(.43+.31*rnd()),l=r*(.71-.31*t);
      const u=x+cos(a)*l,v=y+h*(.38+.39*t),f=z+sin(a)*l,H=h*(.239+.08*rnd());
      if(quality===2||(quality&&i%2===0))lobe(u,v,f,w,H,tone(c,.73+.56*t));
      else plume(u,v,f,w,H,tone(c,.68+.53*t),[4,5,6][quality],false,quality>0);
      if(quality)sprays(u,v,f,w,H,tone(c,.85+.48*t),quality===2?(z<13?7:4):z<-36?6:2);
      else if(i===2 && z<60)sprays(u,v,f,w,H,c,2);
    }
  }
  for(const [d,spacing,quality] of [
    [3.7,5.25,2],[9.2,5.64,2],[15.4,6.1,1],[21,6.9,1],[28,7.15,1],[35,8.35,1],
    [43,8.5,0],[51,8.63,0],[60,9.3,0],[69.5,9.88,0],[79,10.12,0],[89,10.7,0],
    [100,11.45,0],[112,12.2,0],[124,13,0]
  ]){
    const n=Math.round((4*(A+B)-23+tau*d)/spacing),phase=rnd();
    for(let k=0;k<n;k++){
      const a=tau*(k+phase+(rnd()-.5)*.84)/n;
      const off=d+(rnd()-.5)*spacing*.92;
      const [x,y,z]=contour(a,off);
      const [rx,rw]=track(z);
      if(z>29.5&&z<64&&abs(x-rx)<rw+1.39)continue;
      const high=sin(x*.16+z*.184)*.17+cos(z*.084-x*.078)*.17;
      const isPine=rnd()<.42+high;
      const w=spacing*(.58+.37*rnd())*(isPine?.64:1.07)*(quality===0?.81:1);
      let h=(isPine?8.3:7.6)*(.74+.74*rnd()+high*.5)+min(3.2,d*.04);
      if(z<-36){
        // Keep the panorama over the lower lawn open.
        const end=min(9+5*fade((-z-70)/22),4.3+max(0,-z-43)*.31);
        h=min(h,end*(.7+.3*rnd()));
      }else if(z>28){
        const maxH=2.8+12.5*fade((z-30)/50)+6*fade((abs(x)-19)/13);
        h=min(h,min(16.85,maxH)*(.6+.4*rnd()));
      }
      const moss=pick(isPine?pines:oaks);
      const col=mix(mix(color(moss),under,fade((d-8)/54)*.59),haze,fade((d-42)/96)*.63);
      const hue=tone(col,.72+.45*rnd());
      if(quality>0)trunk(x,y,z,h);
      if(isPine)pine(x,y,z,h,w,hue,quality);
      else hardwood(x,y,z,h,w,hue,quality);
    }
    if(d===35)finish('trees');
  }
  finish('forest',true);
  return layers;
}
