// Fine finishes for the hotel. Units and placement follow hotel.js, including
// the two different sill depths on the road and panoramic elevations.
export function architecture(T,parent){
  let seed=817;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const batch=new Map(),pi=Math.PI;
  let ox=0,oz=0,d=1;
  function face(x,z,sign=1){ox=x;oz=z;d=sign}
  function quad(c,a,b,e,f,lo=1,hi=lo){
    if(!batch.has(c)) batch.set(c,{p:[],v:[]});
    const {p,v}=batch.get(c);
    function point([x,y,z],value){p.push(ox+d*x,y,oz+d*z);v.push(value,value,value)}
    point(a,lo);point(b,lo);point(e,hi);point(e,hi);point(f,hi);point(a,lo);
  }
  function panel(c,x,y,z,w,h,lo,hi){
    let u=x-w/2,v=x+w/2,l=y-h/2,t=y+h/2;
    quad(c,[u,l,z],[v,l,z],[v,t,z],[u,t,z],lo,hi);
  }
  const grey=0x48544f, iron=0x222e30, gold=0xb9a280, stone=0xd4c0a2,
        chalk=0xeee7db, silver=0xa9b8b2, sky=0x8baab1, tree=0x35565a;
  // Laid brick in the approach road. Ends follow the photographed flower bed
  // and fade back into the original path. No tiles extend into the beds.
  const path=[[-15.1,21.76],[-14.45,19.86],[-13.43,18.38],[-12.25,16.98],[-10.4,15.46],[-8.9,14.78],[-7.38,14.58],[-5.95,14.96],[-4.82,15.74],[-3.98,17.01],[-3.4,18.88]];
  function edge(x){
    const j=path.findIndex(([u])=>u>=x);
    if(j<1)return 19.8;
    const [u,a]=path[j-1],[v,b]=path[j];
    return a+(b-a)*(x-u)/(v-u);
  }
  for(let i=0;i<41;i++){
    const z=10.605+.199*i,v=z+.19;
    for(let j=0;j<52;j++){
      const x=-19.73+.394*j+.197*(i%2),u=x+.384;
      if(u>.02+(z-10.6)*.347)continue;
      if(v>Math.min(edge(x),edge(u))-.075)continue;
      const t=.954+.093*rand(),y=3.381;
      quad(0xdacdbb,[x,y,z],[x,y,v],[u,y,v],[u,y,z],.935*t,t);
    }
  }
  // Individually set stones around the curved perimeter and expansion joints.
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],L=Math.hypot(u-x,v-z);
    const count=Math.ceil(L/.64),dx=(u-x)/L,dz=(v-z)/L;
    for(let j=0;j<count;j++){
      const xyz=(a,w,h)=>[x+dx*a-dz*w,h,z+dz*a+dx*w];
      const l=L*j/count+.011,r=L*(j+1)/count-.011,t=.75+.28*rand();
      quad(0xcac0ad,xyz(l,-.138,3.519),xyz(l,.127,3.519),xyz(r,.127,3.519),xyz(r,-.138,3.519),t,t*.9);
      quad(0xb7aa96,xyz(r,-.15,3.368),xyz(l,-.15,3.368),xyz(l,-.138,3.519),xyz(r,-.138,3.519),t*.48,t);
    }
  }
  // Narrow glazing highlights and reflected branches on the darker rooms.
  // The reflective layer falls behind the existing blinds and mullions.
  const pitch=30.4/11,radius=(pitch-.213)/2;
  for(const rear of [false,true]){
    face(rear?30.4:0,rear?-7.37:8.67,rear?-1:1);
    const depth=rear?1.18:.33;
    for(let i=0;i<11;i++){
      const x=(i+.5)*pitch;
      for(const [j,y] of (rear?[.19,3.35,6.426]:[3.94,7.011]).entries()){
        const h=rear?2.034:1.53,idx=i+j*13;
        if(idx%5!==0){
          const tint=idx%3===0?0x344c50:idx%3===1?0x293d3d:0x1d343a;
          const val=(.67+rand()*.45)*(rear?.8:1);
          let l=y+.47*h;
          for(let k=0;k<12;k++){
            const a=x-1.17+.195*k,b=a+.195;
            const r=y+h*(.456+.089*Math.sin(k*1.6+i)+.09*rand()),top=y+h-.063;
            quad(tint,[a,l,.103],[b,r,.103],[b,top,.103],[a,top,.103],val*3.35,val*.98);
            quad(tree,[a,l-.09,.103],[b,r-.09,.103],[b,r,.103],[a,l,.103],.21*val,.53*val);
            l=r;
          }
          for(const s of [-1,1]){
            const a=x+s*(.29+rand()*.18);
            panel(sky,a,y+.725*h,.115,.039+.042*rand(),h*.404,.29*val,.77*val);
            panel(tree,a+.056,y+.72*h,.115,.014,h*.399,.32*val,.96*val);
          }
        }
        for(const s of [-1,1]){
          const u=x+s*(radius-.015);
          quad(stone,[u,y-.05,.06],[u,y-.05,depth-.037],[u,y+h,depth-.037],[u,y+h,.06],.58,.89);
          panel(iron,x+s*.036,y+1.037,.203,.033,.15);
          panel(silver,x+s*.09,y+1.076,.224,.128,.021,.41,.82);
        }
        if(rear){
          // Return of the handrail into the reveals and the slender fascia
          // below the slab. The thin lip gives a proper dropped shadow line.
          for(const s of [-1,1]){
            let u=x+s*1.217;
            quad(iron,[u,y+.972,.14],[u,y+.972,1.1],[u,y+1.034,1.1],[u,y+1.034,.14],.51,1.07);
            quad(gold,[u-.024,y+1.043,.14],[u-.024,y+1.043,1.1],[u+.024,y+1.043,1.1],[u+.024,y+1.043,.14],.59,1.23);
          }
          panel(stone,x,y-.288,1.18,pitch-.227,.027,.31,1.02);
          if(j<2){
            const soffit=j===0?2.989:6.067;
            quad(stone,[x-1.256,soffit,.07],[x+1.256,soffit,.07],[x+1.256,soffit,1.135],[x-1.256,soffit,1.135],.47,.85);
            panel(stone,x,soffit-.218,.024,2.526,.411,.86,.37);
          }
        }else{
          panel(stone,x,y-.198,.026,2.493,.114,1.01,.57);
          panel(grey,x,y+h+.036,.055,2.478,.04,.48,.83);
        }
      }
      // Smooth inner plaster return on the arched fanlight.
      const pt=(a,z)=>[x+(radius-.018)*Math.cos(a*pi/36),8.42+(radius-.018)*Math.sin(a*pi/36),z];
      for(let k=0;k<36;k++)quad(chalk,pt(k+1,.077),pt(k,.077),pt(k,depth-.035),pt(k+1,depth-.035),.65,.99);
    }
  }
  face(-4.4,8.02);
  // Layers of the reflected forecourt in the reception doors. A pair of
  // pivot shoes, the narrow metal capping strip and recessed steel frame.
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.873,side=i===0||i===3;
    const w=side?.625:.68;
    const s=x-w/2,t=x+w/2,z=side?.196:.178;
    const a=4.529-.069*x,b=a-.069*w;
    quad(tree,[s,a,z],[t,b,z],[t,4.984,z],[s,4.984,z],1.53,.39);
    quad(0x2d3e42,[s,4.015,z],[t,3.948,z],[t,b,z],[s,a,z],.43,1.28);
    quad(0x627774,[s,3.58,z],[t,3.58,z],[t,3.948,z],[s,4.015,z],.39,.96);
    for(let k=0;k<5;k++)panel(k===2?sky:tree,s+.041+.131*k,4.791,z+.011,k===2?.019:.033,.357,.94,.31);
    panel(iron,x,5.066,.221,.785,.033);
    panel(silver,x,5.032,.221,.75,.013,.26,.84);
    if(!side)for(const y of [3.58,4.913]){
      panel(grey,x+Math.sign(x)*.392,y,.231,.081,.136);
      panel(silver,x+Math.sign(x)*.398,y,.241,.021,.108,.54,1.23);
    }
  }
  panel(iron,0,5.479,.278,3.64,.073);
  panel(silver,0,5.491,.29,3.59,.015,.51,.89);
  // The thin rolled lip on the arch and the exposed steel connectors.
  const pt=(k,r,z)=>[r*Math.cos(pi*k/80),6.548+r*Math.sin(pi*k/80),z];
  for(let j=0;j<80;j++){
    quad(grey,pt(j,2.45,1.279),pt(j,2.467,1.279),pt(j+1,2.467,1.279),pt(j+1,2.45,1.279),.68,1.42);
    quad(iron,pt(j,2.372,1.273),pt(j,2.386,1.273),pt(j+1,2.386,1.273),pt(j+1,2.372,1.273),.41,.93);
  }
  for(const k of [0,20,40,60,80]){
    const [x,y]=pt(k,2.419,0);
    for(const z of [.818,1.282]){
      panel(grey,x,y,z,.067,.067,.61,1.19);
      panel(silver,x,y,z+.013,.026,.026,.57,.98);
    }
  }
  // Buds and arcing, finer terminal shoots above the mature ivy. Keep a
  // clear opening in front of the metalwork and the full entrance mark.
  for(const [x0,y0,height,s,phase] of [[-2.67,6.1,3.39,1,1.13],[-3.15,7.4,2.85,1,1.39],[-3.64,5.54,2.96,1,3.1],[-3.99,4.7,2.38,1,2.1],[-2.63,8.7,1.15,1,2.0],[3.25,6.06,3.37,-1,1.04],[3.82,5.1,2.55,-1,3.21],[2.65,4.7,2.11,-1,1.65]]){
    const n=Math.floor(height*9);
    for(let j=0;j<n;j++){
      const t=j/n,y=y0+t*height;
      const stem=q=>x0+s*(.19*Math.sin(q*7+phase)+.055*Math.cos(q*19+phase)+.091*q);
      const x=stem(t),u=stem((j+1)/n),v=y+height/n,z=1.575+.067*Math.sin(t*7);
      quad(0x847638,[x-.009,y,z],[x+.009,y,z],[u+.009,v,z],[u-.009,v,z],.58,.83);
      for(const sign of [-1,1]){
        const theta=.67+.94*rand(),size=(.112+.101*rand())*(1-.41*t);
        const point=(a,b,h)=>[x+size*(a*sign*Math.sin(theta)+b*Math.cos(theta)),y+size*(a*Math.cos(theta)-sign*b*Math.sin(theta)),z+h*size];
        const c=rand()<.52?0x9cae32:0x839727;
        quad(c,point(0,0,0),point(.44,.35,.085),point(1,0,.15),point(.54,0,.31),.48,1.42);
        quad(c,point(0,0,0),point(.54,0,.31),point(1,0,.15),point(.43,-.34,.08),.65,.91);
      }
    }
  }
  for(const [color,{p,v}] of batch){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(v,3));
    g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({color,side:T.DoubleSide,vertexColors:true});
    const mesh=new T.Mesh(g,m);mesh.name='Hotel finishing details';parent.add(mesh);
  }
}
