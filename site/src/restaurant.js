// Plan coordinates are approximate metres, Y up. Restaurant axes face the city.
import * as T from 'three';
import {garden} from './garden.js';
export const bend=Math.PI-0.31;
export function restaurant(T,root) {
  const block=new T.Group();
  block.rotation.y=bend;root.add(block);
  const terrace=new T.Group();block.add(terrace);
  terrace.position.set(18.9,0,9.68);
  garden(T,terrace);

  const {PI,sin,cos}=Math, tau=2*PI;
  const mat=(color,emissive=0,metalness=.01)=>new T.MeshStandardMaterial({color,emissive,roughness:.7,metalness,side:T.DoubleSide});
  const stone=mat(0xece2cf), cap=mat(0xfff8ea), concrete=mat(0xb9ae9c), side=mat(0xb1aa98),glass=mat(0x445752,0x0c1312,.18), grey=mat(0x887f73),timber=mat(0x775434),
  metal=mat(0x272d2c,0,.24), slate=mat(0x575955,0,.3), aluminum=mat(0xc0c0b9,0,.4), warm=mat(0xc99560,0x713b09), glow=mat(0xffcb70,0xffac38), roof=mat(0xa6a198),
  hedge=mat(0x587735),moss=mat(0x889f48),turf=mat(0x718437), fabric=mat(0xfffbec), brass=mat(0xaa804f), indigo=mat(0x273546,0,.26), panel2=mat(0x354452,0,.24);
  const cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,8),leaf=new T.IcosahedronGeometry(1,0), up=new T.Vector3(0,1,0);
  let group=block;
  const mesh=(g,m,x,y,z,w=1,h=1,d=1)=>{
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);group.add(o);return o;
  };
  const B=(m,x,y,z,w,h,d)=>mesh(cube,m,x,y,z,w,h,d);
  // Cut stone faces, glazed edges and blades are modelled as thin sheets.
  // Batch by parent so the frames still turn round the stair as a unit.
  const sheets=new Map();
  function face(m,a,b,c,d){
    if(!sheets.has(group))sheets.set(group,new Map());
    const pile=sheets.get(group);
    if(!pile.has(m))pile.set(m,[]);
    const p=pile.get(m);p.push(...a,...b,...c);
    if(d)p.push(...a,...c,...d);
  }
  function panel(m,x0,x1,y0,y1,z){
    face(m,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);
  }
  const glazed=mat(0x586964,0,.24),silver=mat(0xdac6a9),mid=mat(0x818e86),
    oak=mat(0x513423),cork=mat(0xa98258),bronze=mat(0x62523b),ivory=mat(0xffecd4),
    blooms=[0xc14b5a,0xe09692,0xffedc1].map(n=>mat(n)),leaves=[0x304624,0x597531,0x809747].map(n=>mat(n));
  let state=9836;
  const ran=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const slab=(m,a,b,c,d,lo,hi)=>B(m,(a+b)/2,(lo+hi)/2,(c+d)/2,b-a,hi-lo,d-c);
  function polygon(m,points,lo,hi){
    const sh=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    const o=mesh(new T.ExtrudeGeometry(sh,{depth:hi-lo,bevelEnabled:false}),m,0,lo,0);
    o.rotation.x=-PI/2;
  }
  function line(m,a,b,r=.04){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),delta=v.clone().sub(u);
    const mid=u.lerp(v,.5),o=mesh(cube,m,mid.x,mid.y,mid.z,r,delta.length(),r);
    o.quaternion.setFromUnitVectors(up,delta.normalize());return o;
  }
  function pegs(x,y,z,r,h,m=metal){return mesh(cyl,m,x,y+h/2,z,r,h,r)}
  function palm(x,y,z,s=1){
    pegs(x,y,z,.33*s,.65*s,brass);
    pegs(x,y+.64*s,z,.06*s,.84*s,timber);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      const o=mesh(leaf,i%2?hedge:moss,x+.41*s*sin(a),y+(1.46+i%3*.16)*s,z+.41*s*cos(a),.16*s,.091*s,.72*s);
      o.rotation.order='YXZ';o.rotation.y=a;o.rotation.x=-.26-i%3*.23;
    }
  }
  // The straight seam at the lobby cuts obliquely across this wing.
  const shape=[[6.36,-10.03],[8.48,-14.17],[38.63,-14.17],[38.63,-.5],[10.67,5.75]];
  polygon(stone,shape,-.18,6.83);polygon(roof,shape,6.83,6.98);
  slab(stone,11,38.63,-3,1.12,-.12,6.87);
  slab(roof,10.97,38.69,-3,1.18,6.88,7.01);
  slab(stone,8.48,38.63,-14.32,-14.08,6.74,7.13);
  slab(stone,38.44,38.73,-14.32,1.13,6.75,7.13);
  slab(side,8.56,38.72,-14.29,-14.12,3.35,3.59);
  for(let i=0;i<12;i++){
    const x=10.4+i*2.35;
    if(i===2||i===7) continue;
    B(slate,x,5.12,-14.22,1.39,1.46,.11);
    B(i%4===0?warm:glass,x,5.14,-14.29,1.19,1.19,.06);
    B(cap,x,4.41,-14.31,1.52,.11,.26);
    B(aluminum,x,5.1,-14.34,.045,1.31,.05);
  }
  slab(concrete,13.8,17.2,-14.27,-14.2,3.35,6.13);
  for(const x of [14.82,16.18]) B(timber,x,4.56,-14.32,1.33,2.41,.11);
  B(grey,15.46,6,-14.96,4.45,.17,1.61);
  for(let j=0;j<4;j++)B(metal,15.46,4+j*.48,-14.398,2.58,.04,.05);
  for(let i=0;i<5;i++){
    const z=-12.3+i*2.53;
    B(slate,38.68,4.95,z,.12,1.75,1.52);B(i%2?glass:warm,38.758,4.95,z,.05,1.58,1.36);
    B(aluminum,38.8,5,z,.04,.045,1.36);B(cap,38.8,4.03,z,.25,.12,1.71);
    B(concrete,38.67,1.55,z,.08,1.63,1.55);B(glass,38.75,1.58,z,.09,1.39,1.34);
  }
  // Two distinct solar arrays separated by the service walkway.
  function bank(x,z,n,q){
    const p=new T.Group();block.add(p);p.position.set(x,7.28,z);p.rotation.x=-.039;group=p;
    B(aluminum,0,-.055,0,n*1.16+.1,.08,q*1.89+.08);
    for(let i=0;i<n;i++)for(let j=0;j<q;j++)
      B((i+j)%3?indigo:panel2,(i-.5*(n-1))*1.16,0,(j-.5*(q-1))*1.89,1.105,.056,1.83);
    for(const a of [-1,1]){
      B(slate,a*(n*.58-.2),-.109,0,.115,.085,q*1.82);
      for(const b of [-1,0,1])B(slate,a*(n*.58-.2),-.205,b*(q*.89-.15),.104,.34,.11);
    }
    group=block;
  }
  for(const x of [12,15.5,19,22.5])bank(x,-7.03,2,5);
  for(const x of [27.9,31.1,34.3,36.8])bank(x,-7.65,x>36?1:2,x<35?5:3);
  for(const x of [25.2,33.2]){B(stone,x,7.56,-3.93,.75,1.32,.68);B(slate,x,8.24,-3.93,.89,.16,.82)}
  // Glazed dining room, with the longer sliding window wall toward the lawn.
  slab(grey,12,26.8,1,6.47,-.15,6.79);slab(roof,12,26.8,1.16,6.61,6.79,6.9);
  slab(stone,12,26.8,6.35,10.65,0,3.25);
  slab(cap,12.1,27.1,6.39,10.74,6.55,6.89);
  slab(cap,12.1,27,6.2,10.78,3.1,3.36);
  for(let i=0;i<6;i++){
    const x=13.38+i*2.43;
    for(const y of [1.71,4.98]){
      B(i===1||i===4?warm:glass,x,y,10.62,2.35,2.76,.11);
      B(slate,x-.04,y,10.693,.045,2.75,.066);
      B(concrete,x-1.025,y-.387,10.677,.202,1.654,.041);
      B(brass,x-1.037,y-.384,10.709,.034,1.638,.018);
      B(glow,x,y+1.23,10.71,2.16,.037,.039);
      B(metal,x-1.2,y,10.72,.091,2.91,.12);
      B(slate,x,y+.55,10.73,2.42,.057,.12);
      B(metal,x,y-1.24,10.73,2.42,.08,.14);
    }
    B(stone,x-1.2,1.65,10.81,.16,3.3,.16);
  }
  // Three iron arches along the upper dining terrace. Each has a woven corner screen.
  const veranda=new T.Group();veranda.position.set(26.55,0,.34);block.add(veranda);group=veranda;
  B(stone,6,3.19,5.14,12.04,.28,10.28);B(turf,6,3.36,5.14,11.98,.09,10.19);
  B(fabric,6,6.88,5.14,12.3,.14,10.59);B(slate,6,6.765,5.14,12.34,.12,10.56);
  // Warm ceiling boards and a dark frame behind the upper terrace.
  for(let i=0;i<38;i++){
    const z=.23+i*.263;
    face(i%5===1?fabric:stone,[.05,6.69,z],[11.95,6.69,z],[11.95,6.69,z+.25],[.05,6.69,z+.25]);
  }
  B(stone,6,4.99,.91,12,3.37,.17);
  B(concrete,6,1.6,2.14,12,3.14,4.55);B(slate,6,1.62,4.42,11.98,2.73,.19);
  B(turf,6,.086,6.67,12,.106,7.73);
  for(let j=0;j<3;j++){
    const x=4*j;
    B(metal,2+x,4.97,1.04,3.79,2.95,.11);
    for(let i=0;i<3;i++){
      const u=x+.16+1.24*i;
      panel(i===j?warm:glass,u,u+1.18,3.62,5.85,1.10);
      panel(silver,u,u+1.18,5.92,6.33,1.10);
      panel(oak,u,u+.1,3.62,5.85,1.12);
      panel(brass,u+.135,u+.18,4.42,5.01,1.13);
    }
    B(stone,x,4.97,1,.28,3.3,.52);
  }
  // Recessed ashlar wall beneath the glass terrace, including the return
  // beside the stairs. The joints follow alternating courses.
  B(grey,6,1.57,6.47,11.88,2.89,3.69);
  const limestone=[0xe9d5b6,0xe7d8c6,0xffedce,0xcab596,0xd7bd9e,0xe8cda7,0xf5dfbd].map(n=>mat(n));
  function ashlar(a,b,z){
    let y=.15;
    for(let k=0;k<12;k++){
      const y1=y+[.27,.19,.24,.25][k%4],cap=y1-.016;
      for(let x=a;x<b-.03;){
        let w=Math.min(b-x,.44+.47*ran());
        if(b-x-w<.23)w=b-x;
        const p=x+.009,q=x+w-.009,t=z+.01+ran()*.043,tone=limestone[Math.floor(ran()*7)];
        const c=[p+.017,cap,t],d=[q-.02,cap-.009*ran(),t];
        face(tone,[p,y,t],[q,y+.006,t],d,c);
        face(stone,c,d,[q,y1-.005,z],[p,y1-.005,z]);
        face(concrete,[q,y+.006,t],[q+.009,y,z],[q+.009,y1-.006,z],d);
        x+=w;
      }
      y=y1;
    }
  }
  ashlar(.06,11.94,8.315);
  const flank=new T.Group();veranda.add(flank);
  flank.position.set(11.94,0,8.315);flank.rotation.y=PI/2;group=flank;
  ashlar(0,3.84,0);group=veranda;
  B(oak,6,.255,8.374,11.94,.18,.11);
  B(oak,6,2.976,8.402,11.94,.113,.144);
  for(let i=0;i<26;i++){
    const z=8.45+i*.07;
    face(i%4?cork:timber,[0,3.033,z],[11.95,3.033,z],[11.95,3.033,z+.065],[0,3.033,z+.065]);
  }
  for(let i=0;i<6;i++){
    const x=1+i*2;
    B(bronze,x,2.443,8.442,.225,.418,.188);
    B(glow,x,2.44,8.548,.165,.29,.066);
    B(metal,x,2.626,8.489,.278,.068,.25);
    B(brass,x,2.26,8.489,.226,.063,.20);
    B(oak,x,.936,8.515,1.825,.10,.26);
    for(let j=-1;j<2;j++)B(timber,x+j*.44,.65,8.435,.072,.57,.11);
    for(let j=0;j<4;j++)panel(j%2?oak:timber,x-.88,x+.88,1.02+j*.084,1.09+j*.084,8.405);
  }
  function arches(x,z,a,w){
    const frame=new T.Group();veranda.add(frame);frame.position.set(x,0,z);frame.rotation.y=a;group=frame;
    for(let j=0;j<=3;j++){
      B(metal,j*w,3.48,0,.143,6.96,.14);
      B(metal,j*w,3.37,0,.21,.23,.21);B(metal,j*w,.29,0,.24,.58,.23);
      if(j===3)continue;
      let center=j*w+w*.5;
      for(let k=0;k<14;k++){
        const point=k=>[center-w*.5*cos(k*PI/14),5.54+1.013*sin(k*PI/14),.02];
        line(metal,point(k),point(k+1),.093);
      }
      for(let k=1;k<27;k++){
        const t=k/27,y=5.54+1.013*Math.sqrt(1-(2*t-1)**2);
        panel(metal,j*w+w*t-.015,j*w+w*t+.015,y,6.727,.046);
      }
      // Narrow diamonds of the upper iron grille are clipped at the uprights.
      for(let k=0;k<24;k++){
        const u=j*w+w*k/24,v=u+w/24;
        for(const [a,b] of [[6.55,6.746],[6.746,6.55]])
          face(slate,[u,a,.055],[v,b,.055],[v,b+.029,.055],[u,a+.029,.055]);
      }
      B(glow,center,6.924,.118,w-.14,.036,.101);
      B(metal,center,6.794,.108,w,.119,.08);
      B(slate,center,3.428,.04,w,.131,.15);
      B(metal,center,3.025,0,w,.093,.132);
      // Sliding glass has open centre panels and a darker glass kick plate.
      // Break up the reflection along the joints to keep the dining room visible.
      const gate=a!==0&&j===2;
      for(let k=0;k<4;k++){
        const u=j*w+w*k/4,v=u+w/4;
        if(gate&&k<2)continue;
        panel(k%2?glazed:mid,u+.017,v-.017,3.55,3.858,.011);
        panel(silver,u+.017,v-.017,3.843,3.858,.018);
        panel(glazed,u+.017,u+.034,3.56,6.58,-.06);
        panel(aluminum,u+.034,u+.048,3.56,6.58,-.059);
        if(!(k%3)){
          panel(glazed,u+.04,v-.02,5.77,6.58,-.08);
          panel(mid,u+.047,v-.031,5.57,5.77,-.08);
          for(let l=0;l<2;l++){
            const s=u+.09+l*.099;
            face(l?mid:aluminum,[s,5.58,-.068],[s+.04,5.58,-.068],[s+.55,6.54,-.068],[s+.51,6.54,-.068]);
          }
        }
      }
      B(slate,center,4.067,.01,.037,1.033,.061);
      B(metal,gate?center+.25*w:center,4.581,.058,(gate?w*.5:w)-.106,.047,.061);
      panel(brass,gate?center:j*w+.064,(j+1)*w-.064,4.59,4.61,.093);
    }
    for(const y of [3.53,4.42,5.54,6.63,6.97]){
      if(a!==0&&y<5.54){
        B(metal,w,y,0,2*w,.073,.12);
        B(metal,w*2.75,y,0,.5*w,.073,.12);
      }else B(metal,w*1.5,y,0,3*w+.05,.073,.12);
    }
  }
  arches(0,10.28,0,4);arches(12,10.28,PI/2,10.28/3);
  group=veranda;
  // Four pendant lamps, carried on brass hoops over the dining room.
  function chandelier(x,z){
    const at=(a,h,r)=>[x+r*sin(a),h,z+r*cos(a)];
    B(metal,x,6.163,z,.035,1.099,.035);
    for(let i=0;i<16;i++){
      const a=i*PI/8,b=a+PI/8;
      face(brass,at(a,5.71,.41),at(b,5.71,.41),at(b,5.77,.41),at(a,5.77,.41));
      face(glow,at(a,5.701,.41),at(b,5.701,.41),at(b,5.704,.365),at(a,5.704,.365));
      if(i%4===0){
        const [u,,v]=at(a,5.72,.39);
        line(bronze,at(a,6.16,0),at(a,5.73,.39),.02);
        B(brass,u,5.677,v,.049,.107,.049);
        mesh(leaf,glow,u,5.578,v,.063,.085,.063);
      }
    }
    mesh(leaf,silver,x,5.596,z,.092,.146,.092);
  }
  function hangingBasket(x,z){
    pegs(x,2.127,z,.18,.194,timber);
    pegs(x,2.285,z,.224,.053,bronze);
    mesh(leaf,leaves[0],x,2.365,z,.351,.246,.337);
    for(let i=0;i<12;i++){
      const a=i*tau/12,s=sin(a),c=cos(a);
      if(i%4===0)line(metal,[x,2.99,z],[x+.19*s,2.315,z+.19*c],.017);
      const u=x+.267*s,v=z+.267*c;
      for(let j=0;j<3;j++){
        const h=2.411-.135*j+(i%3)*.039,d=.25+.06*ran();
        face(leaves[(i+j)%3],[u-.098*c,h-.033,v+.098*s],[u+.115*s,h-d,v+.115*c],
          [u+.098*c,h-.033,v-.098*s],[u-.048*s,h+.13,v-.048*c]);
      }
      if(i%2)mesh(leaf,blooms[i%3],u,2.45+.145*ran(),v,.095,.089,.092);
    }
  }
  // Segmented, arching feather palms around the lower patio.
  function fronds(x,z){
    pegs(x,.1,z,.301,.726,bronze);pegs(x,.766,z,.322,.082,timber);
    pegs(x,.836,z,.106,.639,oak);
    for(let i=0;i<13;i++){
      const a=i*2.39,c=cos(a),s=sin(a),h=i>7?.92:.694,d=i>7?.56:.91;
      const pt=(t,w=0,o=0)=>[x+d*t*s+w*c,1.32+h*(1-(1-1.566*t)**2)+o,z+d*t*c-w*s];
      for(let k=0;k<8;k++){
        const t=k/8,l=.04+.205*sin(PI*(t+.024));
        const lo=pt(t),hi=pt(t+.125);
        face(moss,lo,pt(t,.019,-.02),pt(t+.125,.019,-.02),hi);
        for(const v of [-1,1]){
          face(leaves[(k+i)%3],lo,pt(t+.19,v*l,-.093),hi);
        }
      }
    }
  }
  function cafe(x,y,z){
    B(fabric,x,y+.77,z,1.36,.083,.82);pegs(x,y,z,.068,.74);
    for(let i=-1;i<=1;i+=2){
      B(metal,x,y+.44,z+i*.74,.56,.11,.51);
      B(timber,x,y+.69,z+i*.96,.55,.49,.066);
      for(const j of [-1,1])B(metal,x+j*.19,y+.225,z+i*.74,.066,.45,.17);
      for(let j=0;j<3;j++)panel(cork,x-.227,x+.227,y+.538+j*.11,y+.577+j*.11,z+i*1.001);
      B(brass,x,y+.816,z+i*.244,.423,.013,.27);
      const X=x+.315*i,Z=z+.188*i;
      face(stone,[X-.012,y+.813,Z],[X+.012,y+.813,Z],[X+.012,y+.919,Z],[X-.012,y+.919,Z]);
      for(let j=0;j<6;j++){
        const at=(l,r,h)=>[X+sin(l*PI/3)*r,y+h,Z+cos(l*PI/3)*r];
        face(j%2?ivory:aluminum,at(j,.012,.909),at(j+1,.012,.909),at(j+1,.061,1.015),at(j,.061,1.015));
      }
      face(ivory,[x-.15,y+.825,z+i*.334],[x+.15,y+.825,z+i*.334],[x,y+.951,z+i*.234]);
      face(side,[x+.15,y+.825,z+i*.334],[x+.035,y+.825,z+i*.151],[x,y+.951,z+i*.234]);
    }
    pegs(x,y+.81,z,.091,.15,brass);mesh(leaf,moss,x,y+1.02,z,.136,.14,.132);
  }
  for(let i=0;i<4;i++){
    const x=1.5+3*i;
    for(let j=0;j<3;j++)cafe(x,3.425,2.72+j*2.89);
    const lower=new T.Group();veranda.add(lower);group=lower;
    lower.position.set(x,.16,9.335);lower.rotation.y=PI/2;
    cafe(0,0,0);group=veranda;
    chandelier(x,7.77);
    B(metal,x,6.64,5.22,.11,.14,10.13);
    B(glow,x,2.988,9.1,.251,.069,.235);
    if(i<3){
      hangingBasket(3.43+4*i,9.836);
      fronds(1.46+4*i,10.27);
    }
  }
  // Exterior open-riser steel stair from the restaurant entrance.
  B(metal,13.02,3.32,2.87,2.16,.19,1.78);
  for(let i=0;i<18;i++){
    const z=9.91-.332*i,y=.188*(i+1);
    B(slate,13.02,y,z,1.99,.105,.35);
    panel(i%3?brass:silver,12.143,13.897,y+.015,y+.049,z+.179);
    for(let j=0;j<4;j++){
      const v=z-.116+j*.072;
      face(cork,[12.159,y+.054,v],[12.159,y+.054,v+.057],[13.88,y+.054,v+.057],[13.88,y+.054,v]);
    }
    if(i%3===0||i===17)for(const x of [12.07,13.97])B(metal,x,y+.46,z,.058,1.04,.058);
  }
  for(const x of [12.07,13.97]){
    for(const y of [-.08,.46,.99])line(metal,[x,.17+y,10],[x,3.42+y,4.03],y<0?.145:.084);
    for(const y of [.22,.68,.81])line(slate,[x,.17+y,10],[x,3.42+y,4.03],.019);
    line(oak,[x,1.218,10],[x,4.47,4.03],.068);
    B(oak,x,4.459,3,.064,.061,2.09);
    for(const y of [3.649,3.979,4.219])B(slate,x,y,3,.039,.037,2.1);
    B(metal,x,4.39,3, .087,.085,2.19);
    B(metal,x,2.16,1.98,.105,4.44,.105);
  }
  group=block;
  slab(grey,13.2,40.5,10.74,11.86,.003,.06);
  for(let j=0;j<43;j++)B(side,13.4+j*.639,.067,11.312,.61,.028,1.08);
  slab(grey,40.48,49.94,10.75,11.92,.016,.063);
  for(let i=0;i<9;i++){
    const x=14.75+i*1.4;
    B(timber,x,.16,10.86,1.38,.29,.45);
    mesh(leaf,i%2?moss:hedge,x,.42,10.89,.8,.41,.35);
  }
  // The grass-topped platform behind reception overlooks the banquet lawn.
  group=root;
  slab(stone,-9.54,.66,-20.4,-8.56,-.1,3.27);
  slab(cap,-9.75,.79,-20.58,-8.49,3.08,3.43);
  slab(turf,-9.64,.73,-20.53,-8.52,3.43,3.51);
  for(let i=0;i<4;i++){
    B(i===3?warm:glass,-8.35+2.55*i,1.53,-20.46,2.41,2.92,.133);
    B(metal,-8.35+2.55*i,2.36,-20.57,2.47,.05,.07);
    B(hedge,-8.35+2.55*i,.31,-20.86,2.47,.58,.77);
    B(concrete,-8.35+2.55*i,.116,-20.86,2.54,.21,.9);
    B(metal,-9.55+2.55*i,1.49,-20.56,.082,2.96,.079);
    B(glass,.715,1.52,-10.15-2.66*i,.16,2.9,2.54);
  }
  for(const [a,b,n] of [[[-9.59,-20.42],[.67,-20.42],6],[[.67,-20.42],[.67,-8.8],7],[[-9.59,-20.42],[-9.59,-15.6],3]]){
    for(let i=0;i<=n;i++)B(metal,a[0]+(b[0]-a[0])*i/n,4.06,a[1]+(b[1]-a[1])*i/n,.055,1.11,.055);
    for(const y of [3.73,4.08,4.53])line(aluminum,[a[0],y,a[1]],[b[0],y,b[1]],.047);
  }
  palm(-.54,3.52,-19.29,1.32);palm(-.44,3.52,-10.23,1.21);
  const gazebo=new T.Group();root.add(gazebo);gazebo.position.set(-5.4,3.52,-15.5);group=gazebo;
  const circle=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
  for(let i=0;i<8;i++){
    const a=PI*i/4;
    line(metal,circle(a,2.5,0),circle(a,2.5,2.65),.071);
    for(let j=0;j<7;j++){
      const point=k=>circle(a,2.5*(1-k/7),2.65+Math.pow(k/7,.57)*1.13+.14*Math.pow(k/7,7));
      line(metal,point(j),point(j+1),.05);
      line(metal,circle(a+j*PI/28,2.5,2.65),circle(a+(j+1)*PI/28,2.5,2.65),.053);
    }
    const a0=a+PI/8;
    pegs(3.26*sin(a0),0,3.26*cos(a0),.21,1,fabric);
    pegs(3.26*sin(a0),1,3.26*cos(a0),.45,.048,fabric);
  }
  pegs(0,3.88,0,.076,.4);mesh(leaf,brass,0,4.29,0,.11,.13,.11);
  // Timber restaurant entry with a pair of carved dark wooden bears.
  const entrance=new T.Group();
  block.add(entrance);group=entrance;entrance.position.set(48.65,0,12.41);
  entrance.rotation.y=1.25;
  const brown=mat(0x513627),chocolate=mat(0x33231c);
  for(const dir of [-1,1]){
    B(brown,dir*1.08,1.133,0,.17,2.26,.19);
    const x=dir*1.85;
    pegs(x,0,0,.61,.34,brown);
    const carved=(a,b,c,u,v,w,m=chocolate)=>mesh(leaf,m,x+a,b,c,u,v,w);
    carved(0,1.15,0,.54,.88,.5);
    carved(0,1.95,.064,.412,.405,.371);
    carved(0,1.87,.39,.231,.193,.173,brown);
    carved(0,1.92,.489,.111,.075,.08,metal);
    for(const s of [-1,1]){
      carved(s*.25,2.24,0,.115,.15,.117);
      carved(s*.227,.53,.074,.21,.33,.287);
      carved(s*.37,1.27,.241,.194,.497,.195).rotation.z=s*.197;
      carved(s*.15,2.02,.37,.04,.05,.043,metal);
    }
  }
  B(chocolate,0,2.27,0,2.62,.16,.41);
  const sign=new T.Shape();
  sign.absarc(0,0,1.035,0,PI,false);sign.closePath();
  mesh(new T.ExtrudeGeometry(sign,{depth:.127,bevelEnabled:false}),stone,0,2.32,-.07);
  mesh(leaf,chocolate,0,2.83,.07,.221,.214,.018);
  B(chocolate,0,2.505,.08,1.09,.075,.041);
  B(timber,0,.052,-.08,2.48,.094,2.19);
  // Fill the small irregular junction between the two wings.
  group=root;
  polygon(stone,[[-8.75,-8.4],[-14,-8.7],[-12.6,-14.94],[-8.7,-17.1]],.01,6.74);
  polygon(roof,[[-8.82,-8.38],[-14.06,-8.7],[-12.6,-14.94],[-8.71,-17.1]],6.74,6.84);
  for(const [parent,pile] of sheets)for(const [m,p] of pile){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.computeVertexNormals();
    parent.add(new T.Mesh(g,m));
  }
}
