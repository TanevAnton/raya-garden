// Two linked, independently posed rings. Each stone has a closed crown,
// girdle and pavilion. Small stones and claws share a single draw per finish.
export function wedding(T) {
  const pi=Math.PI,tau=2*pi;
  const gold=(color,roughness=.15)=>new T.MeshStandardMaterial({
    color,roughness,metalness:.965,envMapIntensity:1.55
  });
  const honey=gold(0xffcc79,.16),polish=gold(0xffdf9b,.115);
  const relief=gold(0xac672a,.26),silk=gold(0xebb15e,.31);
  const rhodium=gold(0xf5ebd6,.13);
  const diamond=new T.MeshPhysicalMaterial({
    vertexColors:true,metalness:.14,roughness:.052,side:T.DoubleSide,
    clearcoat:.88,clearcoatRoughness:.035,envMapIntensity:1.5,
    emissive:0xd9eeff,emissiveIntensity:.125,ior:2.41
  });
  const pair=new T.Group();
  pair.name='Interlinked wedding bands';
  const bevel=new T.Group(),engaged=new T.Group();
  pair.add(bevel,engaged);
  bevel.name='Comfort fit · yellow gold';
  engaged.name='Round brilliant · pavé shoulders';
  function mesh(parent,g,m){
    const y=new T.Mesh(g,m);parent.add(y);return y;
  }
  function lathe(parent,profile,material,sides=120){
    const lathe=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),sides);
    lathe.rotateX(pi/2);
    return mesh(parent,lathe,material);
  }
  function edge(parent,r,t,z,m,N=108){
    const rim=mesh(parent,new T.TorusGeometry(r,t,6,N),m);
    rim.position.z=z;
    return rim;
  }
  // The deep relief and raised, polished chamfers break up the reflection
  // on the satin-finished gold shank.
  lathe(bevel,[
    [.939,-.147],[.974,-.147],[1.002,-.145],[1.024,-.134],
    [1.035,-.121],[1.039,-.108],[1.040,-.094],[1.032,-.089],
    [1.032,-.082],[1.043,-.078],[1.051,-.047],[1.055,0],
    [1.051,.047],[1.043,.078],[1.032,.082],[1.032,.089],
    [1.040,.094],[1.039,.108],[1.035,.121],[1.024,.134],
    [1.002,.145],[.974,.147],[.939,.147],[.921,.143],[.911,.134],
    [.905,.12],[.899,.085],[.894,.04],[.893,0],[.894,-.04],
    [.899,-.085],[.905,-.12],[.911,-.134],[.921,-.143],[.939,-.147]
  ],honey);
  lathe(bevel,[[1.044,-.074],[1.0485,-.06],[1.052,-.047],[1.055,-.026],
    [1.056,0],[1.055,.026],[1.052,.047],[1.0485,.06],[1.044,.074]],silk);
  for(const s of [-1,1]){
    edge(bevel,1.033,.0065,s*.085,relief);
    edge(bevel,1.039,.0046,s*.101,polish);

  }
  lathe(engaged,[
    [.788,-.083],[.822,-.084],[.841,-.08],[.856,-.069],[.865,-.05],
    [.871,-.026],[.873,0],[.871,.026],[.865,.05],[.856,.069],[.841,.08],
    [.822,.084],[.788,.083],[.77,.079],[.758,.068],[.752,.048],[.749,0],
    [.752,-.048],[.758,-.068],[.77,-.079],[.788,-.083],[.822,-.084]
  ],polish);
  for(const s of [-1,1])edge(engaged,.859,.0055,s*.064,honey);

  // The small repeated settings use identical materials. Concatenate their
  // transformed vertices to keep the mobile draw count independent of stone count.
  const batches=new Map();
  function batch(g,m,M){
    let pack=batches.get(m);
    if(!pack){pack={p:[],n:[],c:[],i:[]};batches.set(m,pack)}
    const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
    const start=pack.p.length/3,vec=new T.Vector3(),normal=new T.Matrix3().getNormalMatrix(M);
    for(let i=0;i<p.count;i++){
      vec.fromBufferAttribute(p,i).applyMatrix4(M);pack.p.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(n,i).applyNormalMatrix(normal);pack.n.push(vec.x,vec.y,vec.z);
      if(c)pack.c.push(c.getX(i),c.getY(i),c.getZ(i));
    }
    const idx=g.index;
    for(let i=0;i<(idx?idx.count:p.count);i++)pack.i.push(start+(idx?idx.getX(i):i));
  }
  const polar=(r,a,z)=>new T.Vector3(r*Math.cos(a),r*Math.sin(a),z);
  // A cool internal reflection beneath each warm gold shoulder. Use discrete
  // face colours since these millimetre details are also drawn without WebGL.
  function brilliant(macro=false){
    const pos=[],rgb=[];
    const shades=[0xf8ffff,0x8299b6,0xc0e1fc,0xfffcf4,0x344964,0xffffff,0x90a7c7,0xffe6bc].map(n=>new T.Color(n));
    const face=(a,b,c,k)=>{
      const color=shades[k%8];
      for(const pt of [a,b,c]){
        pos.push(pt.x,pt.y,pt.z);rgb.push(color.r,color.g,color.b)
      }
    };
    // The solitaire is also seen close up. Subdivide the flat crown into
    // pavilion reflections with alternating dark arrows and bright kite cuts.
    const facet=(p,q,r,k,level=1)=>{
      if(!macro)return face(p,q,r,k);
      const u=p.clone().lerp(q,.53),v=q.clone().lerp(r,.42),w=r.clone().lerp(p,.66);
      const f=level===1?face:(a,b,c,n)=>facet(a,b,c,n,1);
      f(p,u,w,k);f(q,v,u,k+3);f(r,w,v,k+1);f(u,v,w,k+5)
    };
    const table=new T.Vector3(0,0,.331),tip=new T.Vector3(0,0,-.8);
    for(let i=0;i<8;i++){
      const a=i*pi/4,d=pi/8,l=polar(.56,a,.331),r=polar(.56,a+2*d,.331);
      const star=polar(.788,a+d,.195),g=polar(1,a,.022),h=polar(1,a+d,.022),j=polar(1,a+2*d,.022);
      if(macro){
        const left=polar(.272,a+d*.76,.331),right=polar(.272,a+d*1.24,.331);
        const point=polar(.49,a+d,.331),edge=l.clone().lerp(r,.5);
        face(table,left,right,i%2?4:1);face(left,point,right,i%2?1:4);
        facet(table,l,left,2*i+3);facet(table,right,r,2*i+2);
        face(l,point,left,i+1);face(right,point,r,i+5);
        face(l,edge,point,0);face(r,point,edge,5);
      }else face(table,l,r,3*i+5);
      facet(l,star,r,3*i+2,2);
      facet(l,g,star,5*i+4,2);facet(star,g,h,2*i+1);
      facet(star,h,j,2*i+2);facet(star,j,r,5*i+3,2);
      for(let k=0;k<2;k++){
        const s=a+k*d,v=polar(1,s,.022),w=polar(1,s+d,.022);
        const b=polar(1,s,-.022),c=polar(1,s+d,-.022);
        const x=polar(.69,s+d/2,-.26);
        face(v,b,c,3);face(v,c,w,0);
        face(b,x,c,i+2*k);face(b,tip,x,5*i+k);face(x,tip,c,i+2*k+3);
      }
    }
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    shape.computeVertexNormals();return shape;
  }
  const gem=brilliant(),bead=new T.SphereGeometry(1,10,7),
    rail=new T.TorusGeometry(.90,.091,5,14),claw=new T.CylinderGeometry(.015,.021,1,9,1);
  const settingAt=(a,r,tilt=0)=>{
    const mat=new T.Matrix4().makeRotationZ(a);
    mat.multiply(new T.Matrix4().makeRotationY(pi/2-tilt));
    return mat.setPosition(polar(r,a,0));
  };
  function at(g,m,basis,x=0,y=0,z=0,s=1,spin=0){
    const tr=new T.Matrix4().makeTranslation(x,y,z);
    if(spin)tr.multiply(new T.Matrix4().makeRotationZ(spin));
    tr.scale(new T.Vector3(s,s,s));batch(g,m,basis.clone().multiply(tr))
  }
  function grip(from,to,basis,m,weight){
    const axis=to.clone().sub(from),q=new T.Quaternion();
    q.setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());
    const matrix=new T.Matrix4().compose(from.clone().lerp(to,.5),q,new T.Vector3(weight,axis.length(),weight));
    batch(claw,m,basis.clone().multiply(matrix));
  }
  const center=1.42;
  for(const s of [-1,1])for(let i=0;i<10;i++){
    const a=center+s*(.285+.133*i),frame=settingAt(a,.892);
    at(rail,rhodium,frame,0,0,-.009,.062);
    at(gem,diamond,frame,0,0,0,.054,.72*i);
    for(const n of [-1,1])at(bead,honey,frame,n*.046,s*.046,-.016,.0164)
  }
  const head=settingAt(center,1.052,.18);
  at(brilliant(true),diamond,head,0,0,0,.207,.185);
  at(rail,polish,head,0,0,-.064,.168);
  at(rail,honey,head,0,0,-.137,.103);
  for(let i=0;i<6;i++){
    const a=tau*i/6+pi/6,foot=polar(.071,a,-.209),hip=polar(.212,a,-.013),top=polar(.181,a,.032);
    grip(foot,hip,head,polish,1.06);
    grip(hip,top,head,rhodium,.96);
    at(bead,rhodium,head,hip.x,hip.y,hip.z,.019);
    at(bead,rhodium,head,top.x,top.y,top.z,.021);
  }
  for(const [m,a] of batches){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));
    if(a.c.length)g.setAttribute('color',new T.Float32BufferAttribute(a.c,3));
    g.setIndex(a.i);mesh(engaged,g,m)
  }
  bevel.position.set(-.555,-.112,0);
  engaged.position.set(.596,.083,.045);
  bevel.rotation.set(-.876,0,.285,'ZXY');
  engaged.rotation.set(.49,0,-.225,'ZXY');
  engaged.updateMatrix();
  pair.userData.detail=[
    new T.Vector3().setFromMatrixPosition(head).applyMatrix4(engaged.matrix),
    polar(.89,center+.64,0).applyMatrix4(engaged.matrix)
  ];
  return pair;
}
