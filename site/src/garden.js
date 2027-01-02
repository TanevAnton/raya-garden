// Summer dining garden in metres. The back wall is z = 0. The line of
// gazebos follows the diagonal deck, opening onto the lawn at its centre.
export function garden(T, parent) {
  const {sin,cos,PI}=Math, tau=2*PI;
  const surfaces=[];
  function finish(color,metalness=0,roughness=.82,emissive=0x000000) {
    const m={color,metalness,roughness,emissive,p:[]};
    surfaces.push(m);return m;
  }
  const iron=finish(0x302d28,.25,.49), dark=finish(0x1e2221,.28,.52), edge=finish(0x585648,.25,.48),
    gold=finish(0xb59054,.46,.39), timber=finish(0x69412a),
    wood=[0x543d2f,0x5a4335,0x6d4e39,0x4c382a].map(c=>finish(c)),
    linen=finish(0xfff8e9), shade=finish(0xecddc7), folds=finish(0xfffcf6),
    basket=finish(0x6c523f), seat=finish(0x463832), ivory=finish(0xfff6cf,.01,.5,0xc1894d),
    porcelain=finish(0xfffdfa),merlot=finish(0x892932),silver=finish(0x99a9ad,.35,.3),
    shadeWhite=finish(0xe4ddcd),flax=finish(0xdac8a9),taupe=finish(0x3e322a),
    leaf=finish(0x466526), top=finish(0x859338), moss=finish(0x29441e), rose=finish(0xc8444f),
    pink=finish(0xf5a299), tea=finish(0xffe6bc),
    greens=[0x2d512d,0x36592d,0x46652e,0x5e772e,0x648134,0x738a37,0x849e42].map(c=>finish(c)),
    lawn=finish(0x829342), grass=finish(0x8a9b48), bark=finish(0x4a3929);
  // Keep the millwork in a deck-aligned coordinate system. One conversion
  // at the end places the completed meshes relative to the restaurant wall.
  const scale=1.64, floor=.11, deckTop=.34, angle=Math.atan(.2);
  const c=cos(angle),s=sin(angle), atX=x=>x/(scale*c);
  const toWorld=([x,y,z])=>[(c*x-s*z)*scale,deckTop+(y-floor)*scale,7+(s*x+c*z)*scale];
  const surface=(x,y,z)=>[(c*x+s*(z-7))/scale,(y-deckTop)/scale+floor,(-s*x+c*(z-7))/scale];
  let seed=3849;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tri=(m,a,b,c)=>m.p.push(...a,...b,...c);
  const q=(m,a,b,c,d)=>m.p.push(...a,...b,...c,...a,...c,...d);
  function radial(x,y,z,r,a){ return [x+r*sin(a),y,z+r*cos(a)] }
  function frame(x,z,a){
    const c=cos(a),s=sin(a);
    return (u,y,v=0)=>[x+c*u+s*v,y,z-s*u+c*v];
  }
  function box(m,x,y,z,w,h,d,a=0){
    const at=frame(x,z,a),u=w/2,v=d/2,b=y-h/2,t=y+h/2;
    const A=at(-u,b,-v),B=at(u,b,-v),C=at(u,b,v),D=at(-u,b,v);
    const E=at(-u,t,-v),F=at(u,t,-v),G=at(u,t,v),H=at(-u,t,v);
    q(m,A,B,C,D);q(m,E,H,G,F);q(m,C,B,F,G);q(m,D,C,G,H);q(m,A,D,H,E);q(m,B,A,E,F);
  }
  // Slim tubular ironwork with a perpendicular cross section.
  function rod(m,a,b,r,n=4){
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    if(axis.lengthSq()<1e-10)return;
    axis.normalize();
    const u=new T.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize();
    const v=new T.Vector3().crossVectors(axis,u);
    let p0,p1;
    for(let i=0;i<=n;i++){
      const s=tau*i/n, d=u.clone().multiplyScalar(r*cos(s)).addScaledVector(v,r*sin(s));
      const aa=[a[0]+d.x,a[1]+d.y,a[2]+d.z],bb=[b[0]+d.x,b[1]+d.y,b[2]+d.z];
      if(i)q(m,p0,aa,bb,p1);p0=aa;p1=bb;
    }
  }
  function curve(m,n,r,p){
    let a=p(0);
    for(let i=1;i<=n;i++){const b=p(i/n);rod(m,a,b,r);a=b}
  }
  function pot(m,x,y,z,r,s,h,n=10){
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n;
      const A=radial(x,y,z,r,a),B=radial(x,y,z,r,b),C=radial(x,y+h,z,s,b),D=radial(x,y+h,z,s,a);
      q(m,A,B,C,D);tri(m,D,C,[x,y+h,z]);tri(m,B,A,[x,y,z])
    }
  }
  function bud(m,x,y,z,r,h=r){
    for(let i=0;i<5;i++){
      let a=radial(x,y,z,r,i*tau/5),b=radial(x,y,z,r,(i+1)*tau/5);
      tri(m,a,b,[x,y+h,z]);tri(m,b,a,[x,y-h,z])
    }
  }
  // Two folded leaf faces flank a raised centre vein. Vary direction
  // separately from the landscape seed to preserve sightlines down the path.
  let gardenSeed=123;
  const jitter=()=>((gardenSeed=Math.imul(gardenSeed,1664525)+1013904223>>>0)/4294967296);
  function leaflet(x,y,z,a,r,h,w){
    const s=sin(a),c=cos(a),at=(t,v,d)=>[x+r*s*t+w*c*v,y+h*t+d,z+r*c*t-w*s*v];
    const base=at(0,0,0),point=at(1,0,0),k=Math.floor(jitter()*5);
    tri(greens[k],base,at(.43,-1,-w*.48),point);
    tri(greens[k+1],base,point,at(.42,1,-w*.47));
  }
  function flowerHead(x,y,z,a,r,m){
    const at=frame(x,z,a);
    for(let i=0;i<5;i++){
      const petal=(l,s,d)=>at(r*s*sin(l*PI/5),y+r*s*cos(l*PI/5),d*r);
      q(m,at(0,y,0),petal(2*i-1,.61,.41),petal(2*i,1,.71),petal(2*i+1,.61,.41));
    }
    tri(tea,at(0,y+r*.25,r*.35),at(-r*.22,y-r*.21,r*.35),at(r*.22,y-r*.21,r*.35));
  }
  function climber(x,z,a,h,r,branches,base,blossom){
    const point=t=>radial(x,base+h*t,z,r*(1+.28*cos(t*PI*7)),a+t*PI*2.85);
    curve(moss,8,.0075,point);
    for(let i=0;i<branches;i++){
      const t=i/branches,[px,py,pz]=point(t),theta=a+t*PI*2.85;
      for(const s of [-1,1]){
        const l=.044+.067*jitter();
        leaflet(px,py,pz,theta+s*1.03,l,.025-.131*jitter(),.046);
      }
      if(blossom&&i%4===0){
        const p=radial(px,py,pz,.047,theta);
        flowerHead(...p,theta,.053+jitter()*.039,[pink,rose,tea][i%3]);
      }
    }
  }
  function flowers(x,y,z,s=1){
    pot(timber,x,y-.14*s,z,.087*s,.15*s,.125*s,7);
    bud(moss,x,y,z,.22*s,.137*s);
    for(let i=0;i<10;i++){
      const a=tau*i/10, xx=x+.16*s*cos(a),zz=z+.16*s*sin(a);
      bud(i%3?leaf:top,xx,y-.015*s,zz,.084*s,(.11+.09*random())*s);
      bud([rose,pink,tea][i%3],xx,y+(.07+.07*random())*s,zz,.055*s);
    }
    bud(pink,x,y+.125*s,z,.085*s)
  }
  // Round linen tables with individual place settings and bentwood dining chairs.
  function supper(x,y,z,r,chairs,rotation){
    pot(timber,x,y,z,r*.25,r*.16,.47,7);
    pot(shade,x,y+.215,z,r+.028,r,.255,14);
    pot(linen,x,y+.468,z,r+.005,r+.006,.021,14);
    flowers(x,y+.535,z,.39);
    for(let i=0;i<chairs;i++){
      const a=rotation+i*tau/chairs;
      const [cx,,cz]=radial(x,0,z,r+.152,a),at=frame(cx,cz,a);
      // Fluted plate with a flat centre. A folded napkin and stemware
      // catch the light when the camera drops to eye level.
      const V=.29*r+.152;
      for(let j=0;j<8;j++){
        const plate=(l,t,h)=>at(t*sin(l*PI/4),y+h,-V+t*cos(l*PI/4));
        const l=plate(j,.088,.503),u=plate(j+1,.088,.503);
        tri(porcelain,l,u,at(0,y+.49,-V));
        q(flax,l,plate(j,.077,.491),plate(j+1,.077,.491),u);
      }
      const nap=at(.017,y+.583,-V-.021);
      tri(folds,at(-.068,y+.504,-V+.051),at(.064,y+.505,-V+.041),nap);
      tri(flax,at(.064,y+.505,-V+.041),at(.033,y+.506,-V-.049),nap);
      for(const j of [-1,1]){
        q(silver,at(j*.113,y+.491,-V+.077),at(j*.113,y+.491,-V-.069),
          at(j*.113+.013,y+.491,-V-.069),at(j*.113+.013,y+.491,-V+.077));
      }
      const glass=(l,t,h)=>at(.104+t*sin(l*PI/3),y+h,-V-.105+t*cos(l*PI/3));
      q(silver,at(.099,y+.49,-V-.105),at(.109,y+.49,-V-.105),
          at(.109,y+.548,-V-.105),at(.099,y+.548,-V-.105));
      for(let k=0;k<6;k++){
        tri(k%2?silver:folds,glass(k,.029,.603),glass(k+1,.029,.603),glass(0,0,.535));
        tri(merlot,glass(k,.023,.592),glass(k+1,.023,.592),glass(0,0,.592));
      }
      box(seat,cx,y+.271,cz,.301,.045,.30,a);
      const backPoint=(u,h)=>at(.148*u,y+h,.136+.077*(h-.26)+.025*(1-u*u));
      for(let l=0;l<4;l++){
        const u=(l-2)/2,v=u+.5;
        const h=t=>.565+.031*(1-t*t);
        q(basket,backPoint(u,.332),backPoint(v,.332),backPoint(v,h(v)),backPoint(u,h(u)));
        q(iron,backPoint(u,h(u)),backPoint(v,h(v)),backPoint(v,h(v)+.02),backPoint(u,h(u)+.02));
        for(let k=0;k<3;k++){
          const strip=(x,d)=>at(.148*x,y+d,.14+.077*(d-.26)+.025*(1-x*x));
          const lo=.362+.071*k;
          q(taupe,strip(u,lo),strip(v,lo),strip(v,lo+.018),strip(u,lo+.018));
        }
      }
      for(const j of [-1,1]){
        for(const k of [-1,1])rod(iron,at(j*.14,y,k*.132),at(j*.121,y+.262,k*.12),.018);
        rod(iron,at(j*.144,y+.264,.135),at(j*.149,y+.582,.151),.015);
        rod(iron,at(j*.144,y+.41,.133),at(j*.153,y+.398,-.114),.012);
        rod(iron,at(j*.153,y+.398,-.114),at(j*.14,y+.25,-.11),.012);
      }
    }
  }
  // Gathered fabric wings. The folds tighten around the gold waist band.
  function curtain(x,z,a,span){
    const at=frame(x,z,a), rows=[[.126,.178],[.454,.153],[.917,.075],[1.405,.235],[1.848,span]];
    function fold(i,t){
      const [y,w]=rows[i];
      return at(.022+w*t,y+.014*cos(t*PI*7),.018+.044*sin(t*PI*7)*(i===2?.28:1)+.036*sin(i*1.55));
    }
    for(let j=0;j<4;j++)for(let k=0;k<8;k++){
      const u=k/8,v=(k+1)/8;
      q(k%3?folds:shadeWhite,fold(j,u),fold(j,v),fold(j+1,v),fold(j+1,u))
    }
    box(iron,...at(.066,.919,.018),.108,.039,.081,a);
    q(gold,at(.027,.915,.064),at(.113,.915,.064),at(.113,.923,.064),at(.027,.923,.064));
    tri(gold,at(.087,.923,.072),at(.126,.781,.069),at(.137,.790,.067));
    tri(taupe,at(.131,.8,.072),at(.107,.728,.078),at(.158,.736,.075));
  }
  // Delicate wrought-iron scrolls are cut from flat strips. Continue each
  // curve at a constant width, including where the scroll doubles back.
  function ribbon(m,at,N,r,point){
    let A,B;
    for(let i=0;i<=N;i++){
      const p=point(i/N),l=point(Math.max(0,i-1)/N),n=point(Math.min(N,i+1)/N);
      const dx=n[0]-l[0],dy=n[1]-l[1],f=r/Math.hypot(dx,dy);
      const C=at(p[0]-dy*f,p[1]+dx*f,p[2]),D=at(p[0]+dy*f,p[1]-dx*f,p[2]);
      if(i)q(m,A,B,D,C);
      A=C;B=D;
    }
  }
  function garland(x,z,a,w,fancy){
    const at=frame(x,z,a);
    const f=t=>at((t-.5)*w,1.446+.382*Math.sqrt(Math.max(0,1-(2*t-1)**2)));
    curve(iron,14,.019,f);
    if(fancy){
      const half=w*.5;
      ribbon(iron,at,18,.018,t=>[(t-.5)*w,1.455+.457*Math.sqrt(Math.max(0,1-(2*t-1)**2)),.037]);
      ribbon(dark,at,8,.014,t=>[(t-.5)*w,1.955,.06]);
      for(const s of [-1,1]){
        // Tangential curl returning toward each curtain tie.
        ribbon(iron,at,13,.008,t=>{
          const a=t*2.18*PI,r=.107*(1-.82*t);
          return [s*(half-.123+r*cos(a)),1.815+r*sin(a),.067];
        });
        ribbon(dark,at,10,.008,t=>{
          const a=PI+t*2.12*PI,r=.078*(1-.76*t);
          return [s*(half-.294+r*cos(a)),1.858+r*sin(a),.069];
        });
        ribbon(iron,at,7,.009,t=>[s*(half-.17*sin(PI*t)),1.063+t*.704,.057]);
        for(let k=0;k<6;k++){
          const p=(u,v)=>at(s*(half-.036+u),1.187+.073*k+v,.072);
          q(k%2===1?edge:iron,p(.025,0),p(.05,.061),p(-.016,.091),p(-.012,.045));
        }
      }
    }else{
      for(let i=0;i<10;i++){
        const p=f(i/10),r=f((i+1)/10);
        let c=at((i/10-.45)*w,1.895);
        rod(iron,p,c,.009);rod(iron,c,r,.009)
      }
    }
  }
  function hanging(x,z){
    for(const s of [-1,1])rod(iron,[x,1.867,z],[x+s*.104,1.478,z],.009);
    flowers(x,1.454,z,.87);
    for(let k=0;k<8;k++){
      const a=k*PI/4,p=radial(x,1.457,z,.124,a);
      for(let j=0;j<6;j++){
        const l=a+j*.38-.9;
        const u=radial(...p,.044*jitter(),l);
        leaflet(...u,l,.096+.07*jitter(),.174-.348*jitter(),.049);
      }
      const [u,,v]=radial(...p,.081,a);
      for(let m=0;m<4;m++){
        const p=radial(u,1.453-.039*m,v,.022*cos(m*1.5),a);
        leaflet(...p,a+(m%2?.9:-.9),.064,-.074,.039);
      }
      flowerHead(u,1.473+jitter()*.133,v,a,.046+jitter()*.041,[rose,pink,tea][k%3]);
    }
  }

  // The split in the row allows the large mature pine through the deck.
  const half=1.985/scale;
  for(const [index,centre] of [4.1,8,17,21,25].entries()){
    const x=atX(centre),z=0;
    supper(x,floor,z,.45,6,PI/6);
    for(let j=0;j<4;j++){
      const a=j*PI/2,at=frame(x,z,a),r=half-.058;
      box(iron,...at(0,1.908,r),2*r+.06,.062,.047,a);
      const post=at(-r,floor,r);
      box(iron,post[0],1.026,post[2],.062,1.832,.062);
      pot(edge,post[0],floor,post[2],.081,.067,.153,7);
      const ridge=at(0,2.426,0);
      for(let k=0;k<8;k++){
        const d=half/4,u=k*d-half;
        const A=at(u,1.979,half),B=at(u+d,1.979,half);
        const mid=at((u+d*.5)*.57,2.15,half*.57);
        const left=at(u*.57,2.176,half*.57),right=at((u+d)*.57,2.176,half*.57);
        tri(linen,A,B,mid);tri(linen,A,mid,left);tri(linen,B,right,mid);
        tri(linen,left,mid,ridge);tri(linen,mid,right,ridge);
        q(linen,at(u,1.914,half),at(u+d,1.914,half),B,A);
        tri(linen,at(u,1.914,half),at(u+d/2,1.874,half),at(u+d,1.914,half))
      }
      rod(shade,at(-half,1.98,half),ridge,.013);
      if(j%2===0||(j===1&&[1,4].includes(index))||(j===3&&[0,2].includes(index))){
        const end=at(0,0,r);
        garland(end[0],end[2],a,2*r,false);
        for(const sign of [-1,1]){
          const p=at(sign*r,0,r);curtain(p[0],p[2],a+(sign>0?PI:0),.55);
          // Narrow iron trellis between the white curtain and the corner post.
          const x=sign*(r-.151),stem=(u,y)=>at(x+u,y,r+.083);
          for(const d of [-.114,.114]){
            q(iron,stem(d-.01,.124),stem(d+.01,.124),stem(d+.01,1.924),stem(d-.01,1.924));
          }
          for(let k=0;k<7;k++){
            const y=.124+k*.251;
            for(const h of [-1,1]){
              q(iron,stem(-.114*h,y),stem(.114*h,y+.225),stem(.114*h,y+.251),stem(-.114*h,y+.026));
            }
          }
        }
        if(j===2||j===0)hanging(end[0],end[2]);
      }
    }
    bud(gold,x,2.452,z,.043,.08);
    rod(dark,[x,2.402,z],[x,1.82,z],.01);
    bud(ivory,x,1.78,z,.062,.09);
  }
  // Twin six-sided gazebos with a curved iron cupola and scalloped canopy.
  for(const centre of [0,29.5]){
    const x=atX(centre),z=.02,r=1.30,n=6;
    supper(x,floor,z,.53,8,0);
    const at=(a,y,R)=>radial(x,y,z,R,a);
    for(let i=0;i<n;i++){
      const a=i*tau/n,corner=a-PI/n,p=at(corner,.11,r);
      box(iron,p[0],1.055,p[2],.057,1.89,.057,corner);
      pot(edge,p[0],.11,p[2],.076,.054,.145,7);
      const e=at(a,0,r*cos(PI/n));
      garland(e[0],e[2],a,2*r*sin(PI/n),true);
      curtain(p[0],p[2],a,.344);curtain(p[0],p[2],a-tau/n+PI,.338);
      climber(p[0],p[2],corner,.986,.053,15,.937,true);
      const arc=frame(e[0],e[2],a);
      for(let k=0;k<20;k++){
        const t=(k+.5)/20,u=(t-.5)*r;
        const b=arc(u,1.455+.457*Math.sqrt(1-(2*t-1)**2),.061);
        leaflet(...b,a+(k%2?1.19:-1.19),.115,.127*jitter()-.086,.034+jitter()*.021);
        if(k%5===3)flowerHead(...b,a,.044+jitter()*.021,k%2?tea:pink);
      }
      if(i%2!==0)hanging(e[0],e[2]);
      // Stretched ivory silk dips slightly between the radial frame ribs.
      const dome=(u,t,fold=0,border=0)=>at(u,1.973+.672*Math.pow(t,.4)+.065*t**9-
          .074*sin(PI*t)**2+.027*fold*sin(PI*t)+border,r*(1-t));
      const levels=[0,.035,.114,.245,.47,.71,.893,1];
      for(let j=1;j<levels.length;j++)
        rod(iron,dome(corner,levels[j-1],1,.009),dome(corner,levels[j],1,.009),.016);
      for(let k=0;k<6;k++){
        const u=corner+tau*k/(6*n),v=corner+tau*(k+1)/(6*n);
        const A=dome(u,0),B=dome(v,0);
        const silk=(l,t)=>dome(corner+tau*l/(6*n),t,l%2===0?.34:-.52);
        for(let j=1;j<levels.length-1;j++){
          const p=levels[j-1],s=levels[j];
          q(k%2?linen:folds,silk(k,p),silk(k+1,p),silk(k+1,s),silk(k,s));
        }
        tri(linen,silk(k,.893),silk(k+1,.893),dome(corner,1));
        const left=at(u,1.924,r),right=at(v,1.924,r);
        q(linen,left,right,B,A);
        tri(shadeWhite,left,at((u+v)/2,1.879,r),right);
        rod(iron,A,B,.025);
      }
    }
    for(let i=0;i<18;i++){
      curve(iron,5,.011,t=>at((i+t)*tau/18,2.012+.104*sin(t*PI),r*.997));
    }
    curve(iron,30,.021,t=>at(t*tau,2.00,r+.01));
    pot(iron,x,2.649,z,.169,.043,.119,9);
    bud(gold,x,2.772,z,.045,.059);
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      curve(iron,6,.007,t=>at(a,2.736+.172*t,.058*sin(t*PI)+.011));
    }
    bud(gold,x,2.902,z,.019,.036);
  }
  // Raised boardwalk. The dark fascia also shows in the joints between planks.
  const west=-2.24, east=32.4, front=2.25, back=-3.65;
  const level=y=>floor+(y-deckTop)/scale;
  const board=(m,x,z,w,d,b,t)=>box(m,x/scale,level((b+t)/2),z/scale,w/scale,(t-b)/scale,d/scale);
  const woodTone=()=>wood[Math.floor(random()*4)];
  board(dark,(west+east)/2,(front+back)/2,east-west,front-back,.012,.287);
  for(let i=0;i<195;i++){
    const w=(east-west)/195;
    // The casing conceals the ends of the deck boards. Only their top faces show.
    const b=(x,z)=>[x/scale,floor,z/scale],x0=west+i*w+.0045,x1=x0+w-.009;
    q(woodTone(),b(x0,back),b(x0,front),b(x1,front),b(x1,back));
  }
  for(const z of [back-.02,front+.02])for(let i=0;i<2;i++)
    board(wood[3],(west+east)/2,z,east-west+.08,.047,.034+.138*i,.165+.138*i);
  for(const x of [west-.02,east+.02])
    board(wood[2],x,(front+back)/2,.048,front-back,.038,.328);

  // Cool mown strip, flush with the surrounding landscape, below the dining terraces.
  for(let i=0;i<11;i++){
    const a=34*i/11,b=34*(i+1)/11;
    const end=x=>7+.2*x+2.42;
    q(i%2?grass:lawn,surface(a,.012,2.205),surface(a,.012,end(a)),
      surface(b,.012,end(b)),surface(b,.012,2.205));
  }
  // Timber paths join the middle opening and the right entrance onto the lawn.
  function path(x0,x1,toZ){
    const l=surface(x0,.075,2.22),r=surface(x1,.075,2.22);
    const v=toZ/scale;
    const lastL=[l[0],l[1],v],lastR=[r[0],r[1],v];
    const n=Math.ceil((v-r[2])*scale/.16);
    const lerp=(a,b,t)=>a.map((p,i)=>p+t*(b[i]-p));
    q(dark,[l[0],l[1]-.008,l[2]],[lastL[0],l[1]-.008,v],
      [lastR[0],l[1]-.008,v],[r[0],l[1]-.008,r[2]]);
    for(let i=0;i<n;i++){
      q(woodTone(),lerp(l,lastL,i/n),lerp(l,lastL,(i+.953)/n),
        lerp(r,lastR,(i+.953)/n),lerp(r,lastR,i/n));
    }
    const mid=(l[0]+r[0])*.5*scale;
    board(wood[1],mid,back-.28,(r[0]-l[0])*scale+.15,.52,.025,.202);
    board(wood[2],mid,back-.29,(r[0]-l[0])*scale+.2,.56,.201,.226);
    return mid;
  }
  const crossing=path(11.98,13.59,back-.15);
  path(29.08,30.74,back-.15);
  board(wood[3],crossing,front+.2,2.09,.39,.015,.142);
  board(wood[2],crossing,front+.2,2.13,.415,.143,.171);
  for(const x of [crossing-1,crossing+1]){
    for(const z of [front+.46,front-.59]){
      rod(iron,[x/scale,level(.02),z/scale],[x/scale,level(.89),z/scale],.022);
    }
    rod(gold,[x/scale,level(.89),(front-.59)/scale],[x/scale,level(.89),(front+.46)/scale],.024);
  }
  const shape=new T.IcosahedronGeometry(1,0);
  const ico=shape.attributes.position.array;
  shape.dispose();
  function cloud(m,x,y,z,rx,ry,rz){
    const a=random()*tau,S=sin(a),C=cos(a);
    for(let i=0;i<ico.length;i+=3){
      m.p.push(x+(ico[i]*rx*C+ico[i+2]*rz*S),y+ico[i+1]*ry,z+(ico[i+2]*rz*C-ico[i]*rx*S));
    }
  }
  function globe(x,z,base=.012){
    const y=level(base);
    x/=scale;z/=scale;
    rod(iron,[x,y,z],[x,y+.17,z],.019);
    pot(edge,x,y+.122,z,.038,.054,.03,6);
    cloud(ivory,x,y+.218,z,.087,.087,.087);
  }
  for(const x of [-1.94,1.9,5.95,9.96,12.85,15.77,19.5,23.9,27.78,31.89])globe(x,back+.12,deckTop);
  for(const x of [-1.81,2.3,6.37,crossing-1.08,crossing+1.08,15.06,19.15,23.25,27.26,31.77])globe(x,front+.54);
  for(const x of [13,26.86]){
    const p=surface(x,0,3.8);
    globe(p[0]*scale,p[2]*scale);
  }

  // Rounded clusters follow the deck edges with a break at the centre steps.
  function shrub(u,v,r,h,tone,blossom=false){
    const x=u/scale,z=v/scale,y=level(.025),w=r/scale,H=h/scale;
    cloud(greens[tone],x,y+.46*H,z,w,.55*H,w);
    for(let j=0;j<7;j++){
      const a=tau*j/7,dx=.65*w*sin(a),dz=.65*w*cos(a);
      cloud(greens[tone+(j%2)],x+dx,y+(.42+random()*.2)*H,z+dz,w*.49,H*.41,w*.47);
      if(blossom){
        bud(j%4===0?tea:j%3===0?pink:rose,x+1.12*dx,y+(.83+random()*.15)*H,z+1.12*dz,w*.13);
      }
    }
  }
  for(let i=0;i<27;i++){
    const x=-1.24+1.27*i;
    if(Math.abs(x-crossing)<1.9)continue;
    // Keep the draped entrance to the end gazebo clear. The border becomes
    // low garden roses at the boardwalk instead of a wall of clipped shrubs.
    const height=x>24.9?.48:1;
    shrub(x,front+1.08+.22*sin(x*.69),(.59+.24*random())*(x>24.9?.8:1),
      height*(.52+random()*.52),2+i%3,i%4===1);
    if(x>21){
      for(let j=0;j<12;j++){
        const [u,,v]=radial(x/scale,level(.2),(front+1.08+.22*sin(x*.69))/scale,
          .32+.17*jitter(),j*2.39);
        const h=level(.225+.326*jitter()),a=2.39*j;
        const base=level(.017);
        q(moss,[u-.008,base,v],[u+.008,base,v],[u+.008,h,v],[u-.008,h,v]);
        q(leaf,[u,base,v-.008],[u,base,v+.008],[u,h,v+.008],[u,h,v-.008]);
        for(let k=0;k<4;k++)leaflet(u,h-.074,v,a+PI*k/2,.095+jitter()*.066,.097-.13*jitter(),.053);
        flowerHead(u,h,v,a,.048+.048*jitter(),[tea,pink,rose][j%3]);
      }
    }
  }
  for(let i=0;i<9;i++){
    const a=PI*.5*i/8;
    shrub(30.24+3.18*sin(a),back-1.15-3.18*cos(a),.83,.77+random()*.5,2+i%3,i%2===0);
  }
  // Clipped hedges and island beds between the restaurant and the pavilions.
  for(const [x,z,r,h] of [[4,3.09,.67,.91],[5.3,3.23,.71,1.03],[6.56,3.69,.67,1.05],[7.63,3.98,.65,.82],
    [9.56,3.61,.83,1.09],[10.49,4.14,.91,.91],[15.2,4.06,1.1,.94],[16.4,4.8,1.15,1.19],
    [17.36,5.67,1.08,.96],[18.55,5.7,1.05,1.02],[23.53,5.21,1.24,1.06],[24.7,5.57,.96,.93],
    [26.04,5.7,.73,.77],[27.87,6.2,.89,.73],[28.24,7.63,.65,.67]]){
    const p=surface(x,0,z);
    shrub(p[0]*scale,p[2]*scale,r,h,1+Math.floor(random()*4),x<8||x>23);
  }
  function topiary(x,z,h){
    const p=surface(x,0,z),r=.56;
    pot(greens[2],p[0],level(.027),p[2],r,r*.83,h/scale,10);
    for(let i=0;i<17;i++){
      const a=i*2.39,y=level(.38+(h-.68)*i/16);
      cloud(greens[2+i%3],p[0]+.39*cos(a),y,p[2]+.39*sin(a),.21,.34,.21);
    }
    cloud(greens[4],p[0],level(h),p[2],r*.91,.15,r*.91);
    for(let i=0;i<200;i++){
      const a=i*2.399,y=level(.1+(h-.14)*jitter());
      const [u,,v]=radial(p[0],y,p[2],r*(1-.12*y),a);
      leaflet(u,y,v,a,.062+jitter()*.076,.099-.188*jitter(),.056);
    }
  }
  topiary(15.23,5.93,2.22);
  topiary(26.63,7.12,1.94);

  // Airy Scots pine. Separate branch fans keep the terrace visible through the crown.
  function pine(u,v,h,w){
    const x=u/scale,z=v/scale,H=h/scale,y=level(.02);
    pot(bark,x,y,z,.139,.028,H,9);
    for(let l=0;l<7;l++){
      const fraction=l/7;
      const branchCount=8-l%2;
      for(let k=0;k<branchCount;k++){
        const a=tau*(k/branchCount+.41*l);
        const dst=(.86+.25*random())*w/scale*(1-.63*fraction**2);
        const rise=y+H*(.4+.55*fraction+random()*.048);
        const y0=rise+(.5-fraction)*.052*H;
        const tip=radial(x,rise,z,dst*.84,a);
        rod(bark,[x,y0,z],tip,.027);
        for(let i=0;i<6;i++){
          const t=.31+i*.127;
          const p=radial(x,rise+(.055*H*t*t)+.06*random(),z,dst*t,a+(i%2?.13:-.13));
          const size=(.26+.1*random())*dst*(1.14-.42*t);
          cloud(greens[Math.floor(random()*3)+Math.floor(l/5)],...p,size,size*.8,size*.92);
        }
      }
    }
    cloud(greens[3],x,y+H,z,.43,.69,.48);
  }
  function sapling(u,v,h,w){
    const x=u/scale,z=v/scale,H=h/scale,y=level(.02),W=w/scale;
    pot(bark,x,y,z,.073,.018,H*.92,7);
    for(let i=0;i<10;i++){
      const a=2.399*i,base=radial(x,y+(.58+.039*i)*H,z,W*(.65-.042*i),a);
      rod(bark,[x,y+H*.29,z],base,.019);
      cloud(greens[2+i%3],...base,W*.55,W*.73,W*.54);
      for(let j=0;j<3;j++){
        const p=radial(base[0],base[1]+W*.37,base[2],W*.38,a+j*2.13);
        cloud(greens[3+j],...p,.34*W,.42*W,.34*W);
      }
    }
  }
  pine(atX(13)*scale,.24,10.48,3.04);
  sapling(atX(13.71)*scale,-2.16,4.27,1.34);
  sapling(34.85,-1.62,5.3,1.35);
  sapling(33.11,-4.13,4.89,1.63);
  sapling(27.5,-5.37,4.21,1.27);
  for(const {color,metalness,roughness,emissive,p} of surfaces){
    if(!p.length)continue;
    for(let i=0;i<p.length;i+=3){
      const [x,y,z]=toWorld([p[i],p[i+1],p[i+2]]);
      p[i]=x;p[i+1]=y;p[i+2]=z;
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness,roughness,emissive,side:T.DoubleSide}));
    mesh.name='Summer garden · '+color.toString(16);
    parent.add(mesh);
  }
}
