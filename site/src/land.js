/** A small cutaway of the Sveta Gora hillside. Dimensions are illustrative. */
export function land(T, parent) {
  let state = 20719;
  const rand = () => ((state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296);
  const {sin, cos, sqrt, abs, max, min, atan2, hypot, PI} = Math, tau = PI * 2;
  const choose = a => a[Math.floor(rand()*a.length)];
  const colors = new Map(), shade = (h,k=1) => {
    if(!colors.has(h)) colors.set(h,new T.Color(h).toArray());
    const v=colors.get(h); return [v[0]*k,v[1]*k,v[2]*k];
  };
  // One non-indexed mesh per surface type. Lighting variation is baked into the leaves.
  const beds=[];
  let pos=[],rgb=[];
  function vertex(p,c){pos.push(p[0],p[1],p[2]); rgb.push(c[0],c[1],c[2]);}
  function tri(a,b,c,ca,cb=ca,cc=ca){vertex(a,ca);vertex(b,cb);vertex(c,cc);}
  function quad(a,b,c,d,ca,cb=ca,cc=ca,cd=ca){
    tri(a,b,c,ca,cb,cc);tri(a,c,d,ca,cc,cd);
  }
  function finish(name, twoSided=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));
    g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({roughness:.94,vertexColors:true,side:twoSided?T.DoubleSide:T.FrontSide});
    m.name='Raya '+name;
    const mesh=new T.Mesh(g,m); mesh.name=name;parent.add(mesh);
    pos=[];rgb=[];
  }
  function bridge(low,high,c0,c1=c0){
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      quad(low[i],high[i],high[j],low[j],c0,c1,c1,c0);
    }
  }
  const point=(x,y,z,angle,r)=>[x+r*cos(angle),y,z+r*sin(angle)];
  const ring=(x,y,z,r,n)=>Array.from({length:n},(_,i)=>point(x,y,z,tau*i/n,r));
  function rod(x,z,y,h,r,tip,t,n=7){
    const b=ring(x,y,z,r,n),a=ring(x,y+h,z,tip,n);
    bridge(b,a,shade(t,.62),shade(t,1.08));
    for(let i=1;i<n-1;i++)tri(a[0],a[i+1],a[i],shade(t));
  }
  const sphere=new T.IcosahedronGeometry(1,0).getAttribute('position').array;
  const smooth=new T.IcosahedronGeometry(1,1).getAttribute('position').array;
  function crown(x,y,z,rx,ry,rz,hue,k=1,fine=false,rough=.12){
    const g=fine?smooth:sphere,phase=rand()*6.28,ca=cos(phase),sa=sin(phase);
    for(let i=0;i<g.length;i+=9){
      const f=k*(.91+.18*rand());
      for(let j=0;j<9;j+=3){
        const vx=g[i+j],vy=g[i+j+1],vz=g[i+j+2];
        const w=1+rough*sin(17*vx+4*vy-24*vz+phase);
        vertex([x+(ca*vx*rx-sa*vz*rz)*w,y+vy*ry*w,z+(sa*vx*rx+ca*vz*rz)*w],
          shade(hue,f*(.77+.35*vy+.09*vx)));
      }
    }
  }
  // Layered pinaceous branch fans have a curved central stem and lifted spray tips.
  function fir(x,z,h,w,pale=false){
    const floor=height(x,z);
    const leaves=pale?[0x395f54,0x456f60,0x59866b,0x719772]:[0x254828,0x365a2d,0x426b2d,0x527932];
    rod(x,z,floor,h,.018*h,.006,0x6a4830,9);
    beds.push([x,z,w*1.13]);
    let levels=h>10?13:h>7?10:7;
    for(let j=0;j<levels;j++){
      const t=j/levels, y=floor+h*(.18+t*.79),count=j>levels-3?5:7;
      const len=w*(1-.89*t)*(.93+rand()*.14);
      const phase=rand()*tau;
      crown(x,y,z,len*.61,h*.107,len*.61,leaves[1],.83);
      for(let k=0;k<count;k++){
        const a=phase+tau*(k+.22*rand())/count;
        const L=len*(.77+rand()*.43);
        const dir=(t,off,up)=>[x+L*(cos(a)*t-sin(a)*off),y+L*(up-.121*sin(t*3.1)+.037*t*t),z+L*(sin(a)*t+cos(a)*off)];
        const tint=choose(leaves), v=.85+j/levels*.42;
        for(let b=0;b<3;b++){
          const base=b*.26, B=.28*(1-base)+.015;
          const root=dir(base-.01,0,-.08);
          const tip=dir(base+.39,0,.068+rand()*.094);
          const crest=dir(base+.17,0,.14);
          const side1=dir(base+.26,B,.02),side2=dir(base+.26,-B,.025);
          const dark=shade(tint,v*.58), mid=shade(tint,v), lit=shade(tint,v*1.42);
          for(const flank of [side1,side2]){
            tri(root,crest,flank,dark,lit,mid);
            tri(crest,tip,flank,mid,lit,mid);
            tri(root,flank,tip,dark,mid,lit);
            // Alternate upturned branchlets along the edge of each spray.
            const side=flank===side1?1:-1;
            const sprig=dir(base+.32,side*B*1.11,.095+rand()*.052);
            const spur=dir(base+.22,side*B*.53,.043);
            tri(crest,flank,sprig,mid,dark,lit);
            tri(crest,sprig,spur,mid,lit,dark);
          
          }
        }
      }
    }
    for(let i=0;i<22;i++){
      const a=i*2.39,y=floor+h*(.875+.006*i),width=h*(.04-.00178*i);
      const root=[x,y-.041*h,z],tip=point(x,y+.002*h,z,a,width);
      const left=point(x,y-.016*h,z,a+.68,width*.55),right=point(x,y-.016*h,z,a-.68,width*.55);
      tri(root,left,tip,shade(leaves[0]),shade(leaves[2]),shade(leaves[3]));
      tri(root,right,tip,shade(leaves[1]),shade(leaves[2]),shade(leaves[3]));
    }
  }
  const clamp=t=>min(1,max(0,t)),lerp=(a,b,t)=>a+(b-a)*t;
  // The spruce beside reception is seen nearly life-size in the first
  // camera move. Whorled branches have a bare rib near the trunk and a
  // fringe of pendant shoots, with lime-green new tips catching the sun.
  function spruce(x,z,h,w){
    const floor=height(x,z),levels=13;
    beds.push([x,z,w*1.13]);
    rod(x,z,floor,h,h*.017,.014,0x684d34,11);
    // Keep the landscape seed in step with the lower-detail conifer.
    // Each level draws 2 shape values and a 21-value crown. A bough has
    // 12 more samples. Fine needles use their own generator.
    let seed=5471;
    const twig=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const firGreen=[0x304f33,0x35592c,0x486727,0x3e6132,0x2d5236];
    for(let j=0;j<levels;j++){
      const t=j/levels,phase=tau*rand(),count=j>levels-3?5:7;
      const r=w*(.98-.83*t)*(.95+rand()*.1)*(j===0?.81:1);
      const origin=floor+h*(.182+.793*t);
      const joints=Array.from({length:7},()=>[rand(),rand(),rand()]);
      for(let k=0;k<count;k++){
        const [angle,base,swing]=joints[k];
        const a=phase+tau*(k+.3*angle)/count,c=cos(a),s=sin(a);
        const y=origin+h*(base-.5)*.021,L=r*(.74+.37*rand());
        const hue=firGreen[Math.floor(rand()*firGreen.length)];
        const rise=.005+.119*t+.096*(rand()-.5);
        const strength=.94+.30*t+.29*(rand()-.5);
        const tufts=Array.from({length:8},rand);
        function shoot(q,off=0,dy=0){
          const across=off+L*.12*(swing-.5)*sin(q*PI);
          const up=q*rise-.051*sin(q*PI)+.033*q**5;
          return [x+L*q*c-across*s,y+L*up+dy,z+L*q*s+across*c];
        }
        let last;
        const wood=shade(0x563e29,.75),shade0=shade(hue,.56*strength);
        for(let l=0;l<=5;l++){
          const q=l*.2,B=(.014+.048*L)*(1.02-q);
          const row=[shoot(q,-B),shoot(q,0,B*.88),shoot(q,B)];
          if(last){
            const light=shade(hue,(.8+.52*q)*strength),base=l===1?wood:shade0;
            quad(last[0],last[1],row[1],row[0],base,light,light,base);
            quad(last[1],last[2],row[2],row[1],light,base,base,light);
          }
          last=row;
        }
        for(let l=0;l<tufts.length;l++){
          for(const side of [-1,1]){
            const q=.058+l*.117+twig()*.054;
            const width=(.089+.154*L)*(1-.66*q)*(.64+.55*twig());
            const drop=(.141+L*.159)*(.53+.89*tufts[l])*(1-q*.31);
            const q1=q+.083+twig()*.117;
            const start=shoot(q,0,.01);
            const mid=shoot(q1-.059,side*width*.64,-drop*.21);
            const edge=shoot(q1,side*width,-drop*.42);
            const top=shoot(q1+.016,side*width*.70,.037+twig()*.106);
            const end=shoot(q1+.03,side*width*1.07,-drop*(.75+twig()*.57));
            const light=shade(hue,strength*(.78+twig()*.64)),tip=shade(0x769446,strength*(.86+twig()*.7));
            const dark=shade(hue,strength*(.43+.22*twig()));
            tri(start,mid,top,dark,light,light);
            tri(start,edge,mid,shade0,dark,light);
            tri(mid,edge,top,light,shade0,tip);
            tri(mid,end,edge,dark,shade0,light);
            // Feathered margins and the dangling secondary branchlets.
            for(let u=0;u<5;u++){
              const v=(u+.25)*.185,b=lerp(q,q1,v);
              const root=shoot(b,side*width*v,-drop*.4*v);
              const spur=shoot(b+.034,side*width*(v+.188),-drop*.16*v);
              const fringe=shoot(b+twig()*.107,side*width*(v+.13+twig()*.22),
                u===1||u===4 ? .083+twig()*.12 : -drop*(.71+.5*twig()));
              tri(root,spur,fringe,dark,light,u===4?tip:light);
            }
          }
        }
      }
    }
    // Compact vertical leader with short, ascending twigs.
    for(let i=0;i<64;i++){
      const t=i/64,a=i*2.39,y=floor+h*(.824+.17*t),L=h*(.038-.035*t);
      const tip=point(x,y+.10+twig()*.09,z,a,L),A=point(x,y,z,a-.42,L*.66),B=point(x,y,z,a+.42,L*.66);
      const stem=[x,y-.16,z],p=shade(0x284322),q=shade(0x42682e),r=shade(0x749441);
      tri(stem,A,tip,p,q,r);tri(stem,tip,B,p,r,q);
      tri(A,B,tip,p,q,r);
    }
  }
  // Raise the upper forecourt while leaving the north lawn and the west gate at grade.
  function height(x,z){
    const t=clamp((x+38)/34);
    const top=lerp(0,8,t),bottom=lerp(-16,1,t);
    return 3.35*clamp((z-bottom)/(top-bottom));
  }
  const xc=-5.5,zc=-9;
  const depth=38.95,hw=46.43;
  function width(z){
    const rad=z<zc?12:15;
    const dz=max(0,abs(z-zc)-depth+rad);
    return hw-rad+sqrt(max(0,rad*rad-dz*dz));
  }
  // The cut edge is built up in sheets, rising at the forecourt.
  const rowZ=[-47.95,-47.81,-47.4,-46.54,-45.14,-43.1,-40.2,-37.4,-35.95];
  for(let i=-34;i<=14;i+=2)rowZ.push(i);
  rowZ.push(14.95,18,21.5,24.5,26.8,28.32,29.28,29.79,29.95);
  const xParts=48;
  const grid=rowZ.map(z=>Array.from({length:xParts+1},(_,i)=>{
    const x=xc+(2*i/xParts-1)*width(z);
    return [x,height(x,z),z];
  }));
  const border=[...grid[0],...grid.slice(1,-1).map(l=>l[xParts]),
    ...grid.at(-1).slice().reverse(),...grid.slice(1,-1).reverse().map(l=>l[0])];
  const rim=(y,s,weight=0)=>border.map(([x,grade,z])=>[xc+(x-xc)*s,y+grade*weight,zc+(z-zc)*s]);
  let last=rim(-1.52,1.016);
  for(let i=0;i<last.length;i++)tri([xc,-1.52,zc],last[i],last[(i+1)%last.length],shade(0xc2ae92));
  for (const [y,s,weight,col] of [
    [-1.34,1.023,0,0xe2c8a9],[-.65,1.023,0,0xe8cdae],[-.54,1.022,0,0xffefd7],
    [-.53,1.015,0,0xf4debf],[-.44,1.015,0,0xb7a080],[-.36,1.019,0,0xe4c59c],
    [-.26,1.019,1,0xf2d9b8],[-.19,1.018,1,0xffedce],[-.18,1.004,1,0xffefd7],
    [-.06,1.004,1,0xc0ad7b],[0,1,1,0x939c56]
  ]){const next=rim(y,s,weight);bridge(last,next,shade(col));last=next;}
  finish('Carved ivory plinth');
  // Level paving polygons, a graded section of the western drive and its parking edge.
  const shape=(pts,y,tint)=>{
    const poly=pts.map(([x,z])=>new T.Vector2(x,z));
    const v=pts.map(([x,z])=>[x,y,z]);
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(poly,[]))tri(v[c],v[b],v[a],shade(tint));
  };
  function kerb(points,y,w,h,tint){
    for(let i=1;i<points.length;i++){
      const [x0,z0]=points[i-1],[x1,z1]=points[i],L=hypot(x1-x0,z1-z0);
      if(!L)continue;
      const dx=w/2*(z1-z0)/L,dz=w/2*(x0-x1)/L;
      const v=[[x0+dx,y+h,z0+dz],[x1+dx,y+h,z1+dz],[x1-dx,y+h,z1-dz],[x0-dx,y+h,z0-dz]];
      quad(v[3],v[2],v[1],v[0],shade(tint));
      if(h>.025)bridge(v.map(([x,,z])=>[x,y,z]),v,shade(tint,.81),shade(tint,.94));
    }
  }
  const westZ=[-36,-34,-32,-30,-28,-26,-24,-22,-20,-18,-16,-14,-12,-10,-8,-6,-4,-2,0,2,4,6,8,10,12,14,16,18,20,22,24,26,28,29.9];
  const westX=z=>z<-10?-47.9:-47.9+(z+10)**1.62*.0655;
  const westW=z=>2.64+.91*clamp((z+14)/14);
  let prev;
  for(const z of westZ){
    const x=westX(z),w=westW(z);
    const section=[-w-.21,-w,w,w+.21].map(d=>[x+d,height(x+d,z)+.042,z]);
    if(prev) for(let j=0;j<3;j++)
      quad(prev[j],section[j],section[j+1],prev[j+1],shade(j===1?0xb8b3a5:0xe9dabc));
    prev=section;
  }
  const island=[[-14.3,29.9],[-15.1,26.2],[-15.28,23.76],[-15.10,21.76],[-14.45,19.86],[-13.43,18.38],[-12.25,16.98],[-10.4,15.46],[-8.9,14.78],[-7.38,14.58],[-5.95,14.96],[-4.82,15.74],[-3.98,17.01],[-3.4,18.88]];
  const approach=[[-25.9,29.9],[-32.15,21],[-34.34,16.3],[-34.65,13.47],[-34.28,11.55],[-33.11,9.9],[-31.2,8.33],[-27.8,7.15],[-23.2,6.6],[-9,7.6],[-9,8.3],[.08,8.3],[.45,10.7],[1.37,12.77],[3.25,13.7],[7.25,14.4],[15.1,15.92],[22.35,17.17],[29.3,18.08],[31.97,17.8],[34.1,16.5],[35.57,16.5],[37.7,18.4],[37.7,21.4],[36.3,23.3],[33.5,25.08],[28.7,26.65],[25.4,27.25],[-3.4,18.88],...island.slice(0,-1).reverse()];
  shape(approach,3.368,0xd7cbb7);
  kerb(approach.slice(0,10),3.35,.24,.14,0xe2d6c3);
  kerb(approach.slice(12,28),3.35,.26,.16,0xe7d9be);
  kerb(island,3.35,.28,.15,0xf4ddbd);
  // A continuous cream-coloured threshold at the two front doors.
  shape([[-8.86,8.44],[-.03,8.44],[-.03,10.58],[-8.86,10.58]],3.379,0xece1cf);
  for(let i=0;i<=6;i++){
    const x=-8.66+i*1.41;
    kerb([[x,9.3],[x,10.58]],3.38,.025,.004,0xc3b4a1);
  }
  shape([[-28.3,7.2],[-9,7.4],[-8.7,10.5],[-29.6,8.8]],3.376,0xecdfcd);
  // Angled parking spaces follow the drive rather than the edge of the model.
  const near=(i,d=0)=>[-4.5+2.41*i-d*.18,18.81+.378*i+d];
  shape([near(0),near(12),near(12,5.08),near(0,5.08)],3.387,0xafa99a);
  for(let i=0;i<=12;i++)kerb([near(i,.06),near(i,4.92)],3.388,.087,.009,0xf4e8cc);
  kerb([near(0,5),near(12,5)],3.37,.28,.15,0xded1b7);
  // West gate apron at lawn height.
  shape([[-46.2,-31.2],[-42.86,-31.2],[-42.86,-24.6],[-46.2,-24.6]],.06,0xd5ccbc);
  for(let i=0;i<5;i++){
    const z=-18.25-i*2.35;
    kerb([[-51.1,z],[-49.32,z]],.05,.08,.008,0xf1eddd);
  }
  finish('Entrance and service road',true);
  // Two clipped topiaries under the entrance arch.
  for(const x of [-6.39,-2.41]){
    rod(x,8.61,3.35,.64,.146,.207,0xfff9ec,9);
    rod(x,8.61,3.94,.09,.221,.226,0xf8efe4,9);
    rod(x,8.61,4.02,.37,.036,.027,0x775135);
    crown(x,4.41,8.61,.337,.359,.337,0x658228,1,true,.045);
  }
  // The two different conifers in the arrival photograph.
  spruce(3.21,12.02,11.38,3.25);
  fir(23.95,12.63,7.15,2.77,true);
  fir(35.62,-14.53,8.26,2.88);
  fir(-45.87,-40.85,7.91,2.14,true);
  finish('Entrance evergreens',true);
  const green=[0x47692d,0x709039,0x58762e,0x769138,0x648432,0x83a03c,0x425e25];
  const white=[0xfff6d2,0xf7edd1,0xfff9dd],roses=[0xc82f3c,0xdb5451,0xf88e81];
  function tree(x,z,h,r,tint=choose(green)){
    const y=height(x,z);
    rod(x,z,y-.14,h*.76,h*.027,.06,0x715432);
    beds.push([x,z,r*1.35]);
    crown(x,y+h*.68,z,r*.85,r*1.08,r*.85,tint,.86,true,.16);
    for(let i=0;i<14;i++){
      const a=i*2.399,t=i/14,l=r*(.53+.27*rand())*sqrt(1-t*t),b=r*(.42+.18*rand());
      crown(x+cos(a)*l,y+h*.55+r*1.3*t,z+sin(a)*l,b,b*(1.12+.32*rand()),b,tint,(.72+.48*t)*(.77+rand()*.41),false,.14);
    }
  }
  // Petals and folded outer leaves replace the round blossom masses near
  // the entrance. Like each crown, a flower consumes 21 colour samples.
  function flower(x,y,z,r,hue,sample){
    const phase=sample()*tau,center=[x,y,z],base=[x,y-r,z];
    for(let i=0;i<5;i++){
      const a=i*tau/5+phase,b=.5+sample()*.52;
      const v=point(x,y+r*b,z,a,r*(.77+.39*sample()));
      const l=point(x,y+r*.24,z,a-.61,r*.74),u=point(x,y+r*.33,z,a+.56,r*.68);
      const edge=shade(hue,1.35+.46*sample()),inner=shade(hue,.56+.42*sample());
      tri(center,l,v,inner,edge,edge);tri(center,v,u,inner,edge,inner);
      tri(base,v,l,shade(hue,.44),edge,inner);
    }
  }
  function shrub(x,z,r,h=r*1.4,tint=choose(green),flowers=null){
    const y=height(x,z);
    beds.push([x,z,r*1.24]);
    crown(x,y+h*.37,z,r,h*.61,r,tint,.96,false,.14);
    for(let i=0;i<3;i++){
      const a=i*tau/3;
      crown(x+cos(a)*r*.54,y+h*(.47+rand()*.19),z+sin(a)*r*.54,r*.52,h*.46,r*.51,tint,.95+rand()*.29);
    }
    if(flowers)for(let i=0;i<5;i++){
      const a=2.39*i,b=sqrt(i/5)*.84;
      const u=x+cos(a)*r*b,H=y+h*(1.005-b*b*.29)+.075*rand(),v=z+sin(a)*r*b,c=choose(flowers);
      if(z>8&&x<25&&x>-16)flower(u,H,v,.127*r,c,rand);
      else crown(u,H,v,r*.23,r*.22,r*.23,c,1.2);
    }
  }
  // Flower ribbons edge the kidney-shaped island opposite the main doors.
  const gardenBed=island.map(([x,z])=>new T.Vector3(x,3.35,z));
  const scallop=new T.CatmullRomCurve3(gardenBed);
  const mound=(t,r)=>.039+(.16+.48*clamp((t-.36)*5)*clamp((1-t)*5))*Math.sin(PI*clamp(r/2.95));
  const edgePoint=(t,r,dy=0)=>{
    const A=scallop.getPointAt(t),v=scallop.getTangentAt(t);
    return [A.x-v.z*r,A.y+mound(t,r)+dy,A.z+v.x*r];
  };
  let soilSeed=719;
  const petal=()=>((soilSeed=Math.imul(soilSeed,1103515245)+12345>>>0)/4294967296);
  // Four rosettes use the same samples as the four distant shrub crowns.
  function borderPlant(x,z,r,h,tint,blossoms,t,offset){
    const y=height(x,z)+mound(t,offset)-.06;
    beds.push([x,z,r*1.24]);
    for(let i=0;i<4;i++){
      const direction=i*2.39+rand()*.21;
      const spread=i===0?.42:.34+.16*rand();
      const growth=i===0?1:.91+.14*rand();
      const u=x+r*cos(direction)*spread,v=z+r*sin(direction)*spread;
      const low=[u,y-.022,v];
      for(let j=0;j<20;j++){
        const a=j*2.399+direction,b=rand(),H=h*(.51+.64*b)*growth;
        const R=r*(.31+.46*(1-b));
        const end=point(u,y+H,v,a,R),fold=point(u,y+H*.75,v,a+.46,R*.81);
        tri(low,fold,end,shade(tint,.42),shade(tint,1.4),shade(tint,.92+b*.76));
      }
    }
    for(let i=0;i<5;i++){
      const a=i*2.39,R=sqrt(i/5)*r*.82;
      const u=x+cos(a)*R,v=z+sin(a)*R,H=y+h*(1+.29*rand());
      const c=choose(blossoms);
      tri([u-.018,y,v],[u+.018,y,v],[u,H,v],shade(tint,.68));
      flower(u,H,v,.139*r,c,rand);
    }
  }
  // Dark mulch, drifts of silver foliage, red geraniums and pink blooms.
  for(let i=0;i<76;i++){
    const t=i/76,u=(i+1)/76;
    for(let k=0;k<5;k++){
      const a=.1+k*.57,b=a+.57;
      quad(edgePoint(t,a),edgePoint(t,b),edgePoint(u,b),edgePoint(u,a),
        shade(0x66442d,.73+petal()*.5),shade(0x63472f),shade(0x705038),shade(0x77523c));
    }
  }
  for(let i=0;i<112;i++)for(let row=0;row<4;row++){
    const t=.42+.55*(i+petal())/112,off=.29+row*.47+petal()*.14;
    const [x,y,z]=edgePoint(t,off,.013);
    const color=row===1||row===3?0xa9b696:0x537929;
    for(let k=0;k<6;k++){
      const a=k*2.39+petal(),r=.062+petal()*.13;
      tri([x,y,z],point(x,y+r*.84,z,a,r),point(x,y+r*.69,z,a+1.1,r*.79),shade(color,.74),shade(color,1.6),shade(color,1.12));
    }
    if(row===0||row===2&&i%2===0)flower(x,y+.135+petal()*.08,z,.051+petal()*.037,row===0?0xd02c35:0xe67897,petal);
  }
  for(let i=0;i<30;i++){
    const t=.98*(i+.5)/30,[x,,z]=edgePoint(t,.84),v=scallop.getTangentAt(t);
    borderPlant(x,z,.42,.27,0xafb77a,i>16?roses:white,t,.84);
    if(i%2===0)borderPlant(x-v.z*.84,z+v.x*.84,.64,.38,0x557c33,i%4?white:roses,t,1.68);
  }
  tree(-11.1,23.84,1.26,.89,0x718f30);
  shrub(-9.1,21.86,.88,.79,0x587b57);shrub(-11.91,24.3,1.04,.87);
  for(let i=0;i<19;i++){
    const x=1.46+1.53*i,z=10.6+x*.114+rand()*.42;
    if(abs(x-3)<1.5||abs(x-24)<1.5)continue;
    shrub(x,z,.92+rand()*.5,1.11+.69*rand(),choose(green),i%7===0?white:null);
  }
  for(const [x,z,r,h] of [[-33.8,7.15,.85,1.44],[-32.61,6.69,.99,1.2],[-33.89,6.13,.77,.94],[-29.14,6.31,.83,1.23],[-27.55,5.57,.82,1.1],[.85,10.48,.93,1.34],[4.4,11.43,1.12,1.18],[26.54,14.55,1.24,2.01]]){
    shrub(x,z,r,h,choose(green),white);
  }
  // The park borders stop clear of the lawn and the outdoor wedding deck.
  for(const [x,z,h,r] of [
    [-43.1,-44.5,2.77,1.17],[-36.3,-44.4,2.7,1.26],[-31,-44.65,3.5,1.21],[-24.52,-45,3.07,1.15],[-18,-44.71,4.9,2.03],
    [4.1,-43.04,6.01,2.84],[10.49,-44.77,7.9,2.42],[16.4,-41.71,7.3,3.22],[21.21,-39.15,9.43,3.83],
    [25.28,-35.61,6.5,2.84],[31.23,-34.49,8.7,3.63],[34.66,-30.79,7.21,2.92],[37,-26.91,9.64,3.81],
    [36.7,-20.4,6.63,2.65],[37.16,-12.1,7.32,2.41],[36.89,-6,5.71,2.8],[36.64,-1.7,7.47,2.63],
    [36.4,4.37,5.44,2.56],[35.76,9.28,5.38,2.35],[-49.45,3.48,5.62,2.13],
    [-44.32,9.53,7.42,2.9],[-41.28,13.43,5.11,2.38],[-39.7,18.32,6.84,2.57],[-36.61,22.72,4.77,2.33],
  ])tree(x,z,h,r);
  for(let i=0;i<38;i++){
    const x=-44.43+i*2.09;
    const z=-45.44+max(0,x-1.6)*.418+rand()*.89;
    shrub(x,z,1.37+.39*rand(),1.14+.6*rand(),choose(green),i%6===1?white:null);
  }
  for(let i=0;i<22;i++){
    const z=-30+i*1.98;
    shrub(35+rand()*2.2,z,1.65+.74*rand(),1.64+rand()*1.23);
  }
  for(let i=0;i<12;i++){
    const x=1.93+2.32*i;
    shrub(x,-9.6,.87+rand()*.58,.73+rand()*.46,choose(green),i%3===0?white:null);
  }
  for(let i=0;i<15;i++){
    const [x,z]=near(i*.76+.74,5.87);
    shrub(x,z,1.05+.2*rand(),1.23+.46*rand());
  }
  for(let i=0;i<9;i++)shrub(-47+i*1.8,6+i*2.26,1.52,1.25+.81*rand());
  // Rear path lights and compact forecourt uplights.
  for(const [x,z] of [[1,-10.51],[6.85,-10.81],[13.2,-10.49],[21.4,-10.5],[28.68,-10.4],[2.21,13.1],[9.1,14.22],[18.6,15.77],[28.65,17.1],[-32.77,7.48],[-13.95,21.14],[-9.87,18.66]]){
    const y=height(x,z);
    rod(x,z,y,.48,.082,.081,0x383221);
    crown(x,y+.51,z,.129,.124,.129,0xffebbd,1.52,false,.02);
  }
  // Wispy meadow plantings follow the existing curve of the garden.
  // Leave the grass in front of the terrace and the aisle open.
  for(let i=0;i<220;i++){
    const t=i/220,x=-41+t*71,z=-43.7+max(0,x-1.6)*.418+rand()*.78;
    const y=height(x,z),h=.16+rand()**2*.46,stem=choose([0x60843e,0x809844,0x8eae56,0x4c7739]);
    for(let q=0;q<7;q++){
      const a=q*2.4+rand(),r=.14+rand()*.29;
      const base=point(x,y,z,a,r*.35);
      const tip=point(x,y+h*(.62+rand()*.78),z,a,r);
      tri(base,tip,point(x,y,z,a+1.23,r*.43),shade(stem,.66),shade(stem,1.71),shade(stem,.77));
    }
    if(i%11<5)for(let k=0;k<4;k++){
      const a=rand()*tau,p=point(x,y+h,z,a,.23*rand()),color=shade(i%2?0xfff0c4:0xd497a3,1.3);
      for(let b=0;b<5;b++)tri(p,point(p[0],p[1]+.09,p[2],b*tau/5,.113),point(p[0],p[1]+.09,p[2],(b+1)*tau/5,.113),color);
    }
  }
  finish('Sveta Gora woodland and island garden',true);
  // Tone the turf at tree roots and building contacts without a separate opacity texture.
  const turfPoint=([x,y,z])=>{
    let occlusion=0;
    for(let j=0;j<beds.length;j++){
      const b=beds[j],a=x-b[0],d=z-b[1],r=b[2]*1.76;
      if(abs(a)>r||abs(d)>r)continue;
      occlusion=max(occlusion,1-(a*a+d*d)/(r*r));
    }
    const dist=max(0,abs(x-10.7)-19.8,abs(z)-8.55);
    occlusion=max(occlusion,1-dist*.44);
    const stripe=.104*cos((x+z*.48)*.84);
    return shade(0x96b059,(.958+.075*rand()+stripe+.037*sin(x*.32+z*.22))*(1-.64*occlusion));
  };
  const tones=grid.map(row=>row.map(turfPoint));
  for(let j=1;j<grid.length;j++)for(let i=0;i<xParts;i++){
    const a=grid[j-1],b=grid[j],c=tones[j-1],d=tones[j];
    quad(a[i],b[i],b[i+1],a[i+1],c[i],d[i],d[i+1],c[i+1]);
  }
  finish('Upper driveway and lower lawns');
}
