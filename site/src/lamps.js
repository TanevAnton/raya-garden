// The bloom locations are in the same unscaled metre coordinates as the shell.
// Columns, deck lights and pendants deliberately coincide with their fixtures.
export function lamps(T,parent){
  const lights=[], wire=[], glass=[];
  const vec=p=>new T.Vector3(...p);
  const emit=(p,intensity,radius)=>lights.push([...p,intensity,radius]);
  const unit=new T.OctahedronGeometry(1,0);
  const orb=(p,r,h=r)=>{
    const a=unit.attributes.position.array;
    for(let i=0;i<a.length;i+=3)glass.push(p[0]+a[i]*r,p[1]+a[i+1]*h,p[2]+a[i+2]*r);
  };
  // Open-ended wire and diffuser profiles. Endpoints run into their mountings.
  function tube(out,p,q,r,n=4){
    const a=vec(p),b=vec(q),t=b.clone().sub(a).normalize();
    const u=new T.Vector3(Math.abs(t.y)>.9?1:0,Math.abs(t.y)>.9?0:1,0).cross(t).normalize();
    const v=t.clone().cross(u);
    let s0,s1;
    for(let i=0;i<=n;i++){
      const d=u.clone().multiplyScalar(r*Math.cos(i*2*Math.PI/n)).addScaledVector(v,r*Math.sin(i*2*Math.PI/n));
      const l=a.clone().add(d).toArray(),h=b.clone().add(d).toArray();
      if(i)out.push(...s0,...l,...h,...s0,...h,...s1);
      s0=l;s1=h;
    }
  }
  const flex=(a,b,r=.016)=>tube(wire,a,b,r);
  const pendant=(p,start,r,amount,range)=>{
    const [x,y,z]=p;
    flex([x,start,z],[x,y+r*.85,z],.013);
    tube(wire,[x,y+r*.78,z],[x,y+r*1.48,z],.043,5);
    orb(p,r,r*1.2);
    emit(p,amount,range);
  };
  // Vertical fittings on the individual masonry piers. Preserve the existing
  // ground spots at the front. The balcony side receives matching fittings.
  const pitch=30.4/11;
  for(let i=0;i<=11;i++){
    const x=i*pitch+(i===0?.049:i===11?-.049:0);
    emit([x,3.485,9.098],.85,1.73);
    tube(glass,[x-.051,3.489,9.086],[x+.051,3.489,9.086],.026);
    tube(wire,[x,.04,-8.65],[x,.21,-8.65],.088,6);
    orb([x,.223,-8.65],.083,.044);
    emit([x,.25,-8.68],.94,1.9);
    // Warm narrow insets on the face of each arch stop below the spring.
    for(const [z,y] of [[9.012,3.5],[-8.562,.23]]){
      tube(glass,[x,y,z],[x,8.287,z],.015,3);
    }
    if(i===11)continue;
    const cx=(i+.5)*pitch;
    for(const z of [8.878,-7.578]){
      emit([cx,8.845,z],.62,1.53);
      orb([cx,8.843,z],.048,.062);
    }
  }
  // Existing entrance lintel, canopy and door jambs.
  for(const s of [-1,1]){
    emit([-4.4+s*1.29,5.575,8.425],.77,1.68);
    emit([-4.4+s*2.35,6.14,-9.69],.61,1.83);
    const x=-4.4+s*2.31;
    flex([x,3.36,9.13],[x,3.52,9.13],.075);
    orb([x,3.537,9.13],.077,.042);
    emit([x,3.56,9.13],.95,2.1);
  }
  // Approach lights in the landscaped borders (height follows land.js).
  for(const [x,z] of [[1,-10.51],[6.85,-10.81],[13.2,-10.49],[21.4,-10.5],[28.68,-10.4],[2.21,13.1],[9.1,14.22],[18.6,15.77],[28.65,17.1],[-32.77,7.48],[-13.95,21.14],[-9.87,18.66]]){
    const sat=v=>Math.min(1,Math.max(0,v)),t=sat((x+38)/34);
    const top=8*t,bottom=-16+17*t,y=3.35*sat((z-bottom)/(top-bottom))+.51;
    orb([x,y,z],.151,.147);
    emit([x,y,z],.72,1.07);
  }
  const a=Math.PI-.31,C=Math.cos(a),S=Math.sin(a);
  const wing=(u,y,v)=>[u*C+v*S,y,v*C-u*S];
  for(let i=0;i<6;i++)for(const y of [2.94,6.21]){
    const x=13.38+i*2.43;
    emit(wing(x,y,10.76),.67,1.87);
  }
  for(const x of [1.5,4.5,7.5,10.5]){
    emit(wing(26.55+x,5.94,6.64),.8,1.75);
    emit(wing(26.55+x,2.78,7.54),.75,1.6);
  }
  for(const x of [2,6,10])emit(wing(26.55+x,6.82,10.72),.58,1.59);
  // Thin bronze chandelier and individual globes inside the round pergola.
  const hoop=i=>[-5.4+.68*Math.sin(i*Math.PI/6),6.08,-15.5+.68*Math.cos(i*Math.PI/6)];
  for(let i=0;i<12;i++){
    flex(hoop(i),hoop(i+1),.027);
    if(i%3===0)flex([-5.4,7.38,-15.5],hoop(i),.014);
    if(i%2===0){
      const p=hoop(i);p[1]-=.073;
      orb(p,.065,.096);
    }
  }
  emit([-5.4,6,-15.5],.86,2.2);
  // The deck bends a further atan(.2) with respect to the dining room.
  const c=Math.cos(Math.atan(.2)),s=c*.2;
  const deck=(u,y,v)=>wing(18.9+c*u-s*v,y,16.68+s*u+c*v);
  const crossing=12.785*c+(2.22-7)*s;
  for(const x of [-1.81,2.3,6.37,crossing-1.08,crossing+1.08,15.06,19.15,23.25,27.26,31.77]){
    const p=deck(x,.012+.218*1.64,2.79);
    orb(p,.153);
    emit(p,.7,1.06);
  }
  for(const x of [1.9,5.95,9.96,15.77,23.9,31.89]){
    const p=deck(x,.34+.218*1.64,-3.53);
    orb(p,.152);
    emit(p,.49,.95);
  }
  for(const x of [4.1,8,17,21,25]){
    const p=deck(x/c,.34+1.67*1.64,0);
    orb(p,.107,.158);
    emit(p,.65,1.32);
  }
  for(const x of [0,29.5])pendant(deck(x/c,2.99,.0328),4.09,.124,.74,1.49);
  // Five small swags fixed to the fronts of the awnings. The broad opening
  // around the existing mature pine and the stair down to the lawn stays clear.
  for(const spans of [[1.066,4.1/c+1.89,8/c+1.89],[17/c-1.89,21/c-1.89,25/c-1.89,29.5/c-1.066]]){
    for(const x of spans)flex(deck(x,3.31,1.87),deck(x,3.31,2.19),.022);
    for(let i=1;i<spans.length;i++){
      const x0=spans[i-1],len=spans[i]-x0;
      const at=t=>deck(x0+len*t,3.31-.305*4*t*(1-t),2.19);
      for(let j=0;j<12;j++)flex(at(j/12),at((j+1)/12),.012);
      for(let j=1;j<=5;j++){
        const p=at(j/6);
        p[1]-=.119;
        pendant(p,p[1]+.119,.061,j%2?.54:.49,.69);
      }
    }
  }
  for(const [coords,material,name] of [
    [wire,new T.MeshStandardMaterial({color:0x493729,metalness:.43,roughness:.65,side:T.DoubleSide}),'Bronze cords and fixtures'],
    [glass,new T.MeshStandardMaterial({color:0xffe6ad,emissive:0xffaf50,emissiveIntensity:1.65,side:T.DoubleSide}),'Warm fixture']
  ]){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.computeVertexNormals();
    const o=new T.Mesh(geo,material);
    o.name=material.name=name;o.userData.noShadow=true;
    parent.add(o);
  }
  unit.dispose();
  return lights;
}
