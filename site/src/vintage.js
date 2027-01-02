// Grand Reserve Rubin 2020, after the Yalovo cellar's own product photographs.
// The display uses centimetres. The tag, rope, wax and glass are separate solids.
export function vintage(T){
  const root=new T.Group(), tau=Math.PI*2;
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  function piece(parent,name,g,material,x=0,y=0,z=0){
    const o=new T.Mesh(g,material);o.name=name;o.position.set(x,y,z);parent.add(o);return o;
  }
  function place(parent,name,x,y,z){
    const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;
  }
  const b=place(root,'Yalovo · Old School Wines',-4.39,-15.27,-1.89);
  const c=place(root,'Lead-free tasting glass',4.45,-15.27,1.77);
  const lights=place(c,'Reflections of the strip lights',0,0,0);
  root.userData.counter={heel:b.position,foot:c.position,size:42,lights};
  const steel=(color,roughness,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  function lathe(parent,name,profile,m,segments=72){
    const p=profile.map(([x,y])=>new T.Vector2(x,y));
    return piece(parent,name,new T.LatheGeometry(p,segments),m);
  }
  function ring(parent,radius,tube,y,m,n=72){
    const o=piece(parent,'Bead',new T.TorusGeometry(radius,tube,8,n),m,0,y,0);
    o.rotation.x=Math.PI/2;return o;
  }
  const bottle=new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.21,metalness:.055,clearcoat:.68,clearcoatRoughness:.115,envMapIntensity:.53});
  // A pair of narrow photographic strip lights gives the shoulder and reflected edges a
  // consistent shape even in the less reflective fallback environments used on phones.
  bottle.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float occlusion; varying float vOcclusion;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vOcclusion=occlusion;');
    shader.fragmentShader='varying float vOcclusion;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 rCard=reflect(-normalize(vViewPosition),normal);
      float yCard=pow(max(0.,1.-rCard.y*rCard.y),1.85);
      float lCard=pow(max(0.,dot(normalize(rCard.xz+vec2(.0001)),vec2(-.964,-.266))),24.);
      float bCard=pow(max(0.,dot(normalize(rCard.xz+vec2(.0001)),vec2(.878,-.478))),34.);
      float hCard=pow(max(0.,dot(rCard,normalize(vec3(-.69,.67,-.38)))),32.);
      outgoingLight+=vec3(.086,.065,.044)*(yCard*lCard+hCard*.63)+vec3(.053,.056,.069)*yCard*bCard;
      outgoingLight*=vOcclusion;
      #include <opaque_fragment>`);
  };
  const vessel=lathe(b,'Blown glass • deep punt',[
    [0,1.96],[.67,1.89],[1.23,1.55],[2.25,.58],[2.88,.18],[3.22,.045],[3.54,.02],[3.74,.073],[3.87,.2],[3.94,.39],[3.973,.74],[3.98,1.16],
    [3.98,1.57],[3.98,2.4],[3.98,5.3],[3.98,8.24],[3.98,8.85],[3.98,9.13],[3.98,9.3],[3.98,11],[3.98,15],[3.98,17.5],[3.98,18.22],[3.967,18.69],[3.897,19.18],[3.79,19.61],[3.62,20.05],[3.39,20.48],[3.115,20.885],[2.34,21.88],[2.04,22.30],[1.85,22.64],
    [1.745,22.94],[1.705,23.3],[1.687,23.75],[1.68,23.88],[1.674,24.07],[1.665,24.28],[1.612,25.39],[1.60,25.9],[1.48,28.46],[1.48,29.8],[0,29.8]
  ],bottle,144);
  // Amber at the heel and green-black where the optical path is longest.
  // Two narrow edge reflections remain visible in the software viewer.
  const gaussian=x=>Math.exp(-x*x);
  function paint(mesh,fn){
    const p=mesh.geometry.attributes.position,arr=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
      const a=Math.atan2(p.getX(i),p.getZ(i));
      arr.set(fn(a,p.getY(i),i),3*i);
    }
    mesh.geometry.setAttribute('color',new T.BufferAttribute(arr,3));
  }
  // Local shadows from the suspended card, sealing wax and cord. Attenuate
  // both diffuse light and reflections where the glass is hidden from the key.
  const ao=[];
  paint(vessel,(a,y,i)=>{
    const x=vessel.geometry.attributes.position.getX(i);
    const front=Math.max(0,Math.min(1,(1.48-Math.abs(a))*3.4));
    const label=gaussian(Math.max(0,Math.abs(x-.42)-3.15)/.36)*gaussian(Math.max(0,Math.abs(y-13.72)-4.62)/.41);
    const wax=gaussian(Math.max(0,Math.hypot(x-.34,(y-20.34)*1.13)-1.51)/.4);
    const cord=gaussian((y-23.9-.065*Math.sin(a+.5))/.13);
    const heelShade=.13+.87*Math.min(1,y/1.49);
    ao.push(heelShade*(1-.73*cord)*(1-front*Math.max(.84*label,.79*wax)));
    const heel=gaussian((y-.77)/.57),neck=gaussian((y-23.35)/2.3);
    const bend=.045*Math.sin(y*.34)+.18*gaussian((y-21)/1.62);
    const copper=(.18+.82*gaussian((y-13)/12))*(.072*gaussian((a+1.24-bend)/.091)+.145*gaussian((a+1.32-bend)/.029));
    const blue=(.25+.75*gaussian((y-17)/8))*(.038*gaussian((a-.58+bend)/.165)+.11*gaussian((a-.65+bend)/.033));
    const edge=gaussian((Math.abs(a)-1.4)/.17),transmission=(.35+.65*edge)*(neck+.82*heel);
    const shoulder=.067*gaussian((y-20.4)/1.28)*gaussian((a+.54)/.49)
      +.22*gaussian((y-20.08)/.42)*gaussian((a+.79)/.14);
    const kick=gaussian((a-1.11)/.064)*gaussian((y-16)/12)*.17;
    return [.006+.072*transmission+copper+.62*blue+shoulder+.56*kick,.006+.027*transmission+.71*copper+.79*blue+.81*shoulder+.73*kick,.009+.011*transmission+.41*copper+blue+.68*shoulder+kick];
  });
  vessel.geometry.setAttribute('occlusion',new T.Float32BufferAttribute(ao,1));
  const heel=steel(0x171217,.28,.18);
  ring(b,3.911,.026,.325,heel);
  ring(b,3.954,.017,.644,heel);
  const foil=steel(0x232226,.39,.45,{envMapIntensity:.7});
  const crown=lathe(b,'Satin black capsule',[
    [1.62,25.52],[1.65,25.52],[1.667,25.55],[1.658,26.12],[1.602,28.31],
    [1.608,28.51],[1.675,28.63],[1.75,28.78],[1.774,28.91],[1.775,29.81],
    [1.762,29.94],[1.695,30.05],[1.649,30.103],[1.609,30.29],[1.55,30.385],[1.44,30.448],[1.39,30.461],[1.2,30.48],[.6,30.512],[0,30.52]
  ],foil,96);
  const capPos=crown.geometry.attributes.position;
  for(let i=0;i<capPos.count;i++){
    const a=Math.atan2(capPos.getX(i),capPos.getZ(i)),y=capPos.getY(i);
    if(y<26)capPos.setY(i,y+.124*Math.sin(a+.28)+.016*Math.sin(a*7));
  }
  const ink=steel(0x100e12,.24,.25);
  ring(b,1.612,.024,28.47,ink);
  ring(b,1.768,.022,29.76,foil);
  ring(b,1.30,.017,30.474,ink);
  // Rolled edges and a fine seam on the foil skirt.
  const seam=steel(0x454043,.34,.31);
  for(const y of [28.67,28.76,29.88])ring(b,y<28.7?1.704:y<28.8?1.745:1.775,.015,y,seam);
  ring(b,1.01,.021,30.492,seam);
  // Cotton rag tag with a blind varnish pass separated from the diffuse ink.
  function tagTexture(){
    const can=document.createElement('canvas'),ctx=can.getContext('2d');
    can.width=1024;can.height=1536;
    let seed=87327;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const mid=512;
    const base=ctx.createLinearGradient(0,0,1024,1100);
    base.addColorStop(0,'#474143');base.addColorStop(.28,'#5e5654');base.addColorStop(.59,'#474142');base.addColorStop(1,'#302c2e');
    ctx.fillStyle=base;ctx.fillRect(0,0,1024,1536);
    for(let i=0;i<54000;i++){
      ctx.fillStyle=random()>.48?'#eeeeee0c':'#0705041f';ctx.fillRect(random()*1024,random()*1536,random()*3.5+1,1+random()*2);
    }
    const black='#131215',white='#fffbec';
    // Split curved white wordmark. Each end letter follows the crown of the arc.
    ctx.save();ctx.translate(mid,237);ctx.scale(1.16,1.08);ctx.fillStyle=white;
    const compose=(str,origin,advance,size)=>{
      for(let j=0;j<str.length;j++){
        const x=origin+j*advance;
        ctx.save();ctx.translate(x,27*x*x/(314*314));ctx.rotate(x*.00048);ctx.scale(.74,1);
        ctx.font=size+'px "Times New Roman",serif';ctx.textAlign='center';ctx.fillText(str[j],0,0,advance*1.27);ctx.restore();
      }
    };
    compose('OLD',-289,74,133);compose('SCHOOL',-44,65,101);
    ctx.beginPath();ctx.moveTo(-324,49);ctx.bezierCurveTo(-176,48,-70,27,0,27);ctx.bezierCurveTo(70,27,176,48,324,49);
    ctx.bezierCurveTo(206,65,104,42,0,42);ctx.bezierCurveTo(-104,42,-206,65,-324,49);ctx.fill();
    ctx.restore();
    const text=(s,y,size,color,weight=400)=>{
      ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial,sans-serif';ctx.textAlign='center';ctx.fillText(s,mid,y);
    };
    text('W   I   N   E   S',338,40,white,700);
    function ellipse(path,x,y,a,b){path.moveTo(x+a,y);path.ellipse(x,y,a,b,0,0,tau);path.closePath()}
    function letterpress(ctx){
      const o=new Path2D();ellipse(o,512,622,344,246);ellipse(o,512,622,242,183);
      o.moveTo(117,1009);o.bezierCurveTo(327,1016,375,903,512,903);o.bezierCurveTo(649,903,697,1016,907,1009);
      o.bezierCurveTo(687,1057,635,999,512,999);o.bezierCurveTo(389,999,337,1057,117,1009);o.closePath();
      ctx.fill(o,'evenodd');return o;
    }
    const gloss=ctx.createLinearGradient(85,521,907,930);
    gloss.addColorStop(0,'#29282c');gloss.addColorStop(.19,black);gloss.addColorStop(.33,'#474346');gloss.addColorStop(.37,'#1c1c1b');gloss.addColorStop(.52,'#211f20');gloss.addColorStop(.74,'#0e0e0e');gloss.addColorStop(1,'#1c1b19');
    ctx.fillStyle=gloss;ctx.shadowColor='#cab99a60';ctx.shadowOffsetY=1.6;ctx.shadowBlur=1;
    const relief=letterpress(ctx);ctx.shadowColor='transparent';ctx.strokeStyle='#09090b';ctx.lineWidth=3.6;ctx.stroke(relief);ctx.translate(0,4);ctx.strokeStyle='#e3cda46b';ctx.lineWidth=2;ctx.stroke(relief);ctx.translate(0,-4);
    const leaf=ctx.createLinearGradient(173,0,830,0);leaf.addColorStop(0,'#cc9e58');leaf.addColorStop(.42,'#ffe9ae');leaf.addColorStop(1,'#e1ac68');
    text('ГРАНД РЕЗЕРВА',1210,74,leaf,700);text('Рубин',1333,80,white,700);text('2020',1449,56,white,600);
    ctx.fillStyle='#fffbec';ctx.fillRect(318,1428,119,4);ctx.fillRect(587,1428,119,4);
    // Slight burnishing along the cut edge and the shadow from the flax cord.
    ctx.strokeStyle='#eccb9c50';ctx.lineWidth=4;ctx.strokeRect(4,4,1016,1528);
    const shadow=ctx.createRadialGradient(520,60,8,520,60,105);
    shadow.addColorStop(0,'#0c0908ee');shadow.addColorStop(1,'#0c090800');
    ctx.fillStyle=shadow;ctx.fillRect(412,0,216,170);
    // punched hole
    ctx.beginPath();ctx.arc(512,61,23,0,tau);ctx.fillStyle='#080809';ctx.fill();
    const tone=new T.CanvasTexture(can);tone.colorSpace=T.SRGBColorSpace;tone.anisotropy=4;
    const mask=document.createElement('canvas');mask.width=512;mask.height=768;
    const m=mask.getContext('2d');m.scale(.5,.5);m.fillStyle='#dfdfdf';m.fillRect(0,0,1024,1536);m.fillStyle='#444';letterpress(m);
    return [tone,new T.CanvasTexture(mask)];
  }
  const [inkMap,plate]=tagTexture();
  const face=steel(0xffffff,.93,0,{map:inkMap,roughnessMap:plate,bumpMap:plate,bumpScale:.006,envMapIntensity:.33,emissive:0xffffff,emissiveMap:inkMap,emissiveIntensity:.18});
  const card=place(b,'Cotton tag',0,14.07,4.027);
  const tag=new T.Shape(),w=3.177,h=4.787,e=.16;
  tag.moveTo(-w+e,-h);tag.lineTo(w-e,-h);tag.quadraticCurveTo(w,-h,w,-h+e);tag.lineTo(w,h-e);tag.quadraticCurveTo(w,h,w-e,h);tag.lineTo(-w+e,h);tag.quadraticCurveTo(-w,h,-w,h-e);tag.lineTo(-w,-h+e);tag.quadraticCurveTo(-w,-h,-w+e,-h);
  const body=new T.ExtrudeGeometry(tag,{bevelEnabled:true,depth:.038,bevelSize:.015,bevelThickness:.013,bevelSegments:2,curveSegments:5});
  const uv=body.attributes.uv,v=body.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+v.getX(i)/(w*2),.5+v.getY(i)/(h*2));
  piece(card,'Letterpress · Гранд резерва',body,[face,steel(0x534744,.83)]);
  card.rotation.z=-.012;
  const brass=steel(0xc49352,.32,.61);
  piece(card,'Antique brass eyelet',new T.TorusGeometry(.191,.052,10,40),brass,0,4.412,.067);
  const thread=[steel(0xca9666,.96),steel(0xefd6ad,.93),steel(0xab7346,.9)];
  function braid(pts,r=.082,loops=13,closed=false){
    const curve=new T.CatmullRomCurve3(pts.map(p=>vec(...p)),closed);
    const n=loops*5,frame=curve.computeFrenetFrames(n,closed),strands=[];
    for(let strand=0;strand<3;strand++){
      const p=[];
      for(let k=0;k<=n;k++){
        const a=tau*(loops*k/n+strand/3),t=curve.getPointAt(k/n);
        t.addScaledVector(frame.normals[k],r*.49*Math.cos(a));t.addScaledVector(frame.binormals[k],r*.49*Math.sin(a));p.push(t);
      }
      strands.push(piece(b,'Twisted flax',new T.TubeGeometry(new T.CatmullRomCurve3(p),n,r*.56,5,false),thread[strand]));
    }
    return strands;
  }
  const around=(r,level)=>Array.from({length:25},(_,i)=>[r*Math.sin(tau*i/25),level+.065*Math.sin(tau*i/25+.5),r*Math.cos(tau*i/25)]);
  braid(around(1.75,24.02),.085,20,true);
  braid([[-.17,24.1,1.75],[.11,23.9,1.85],[.38,24.10,1.85],[.29,24.21,1.71],[.14,24.03,1.69],[.41,23.70,1.81],[.72,23.12,1.75]],.123,5);
  const ropeEnd=[[0,18.46,4.165],[.38,19.27,4.03],[1.06,20.82,3.09],[1.54,21.97,1.96],[1.82,22.81,.52],[1.77,23.12,-.31],[1.30,23.25,-1.24],[.65,23.3,-1.67]];
  braid(ropeEnd.concat([[0,23.32,-1.8]],ropeEnd.slice().reverse().map(([x,y,z])=>[-x,y,z])),.095,35);
  braid([[-.08,18.51,4.07],[.28,18.81,4.22],[-.04,18.94,4.30],[-.22,18.73,4.21],[.066,18.61,4.39],[.018,18.01,4.30]],.145,4);
  // Pressed sealing wax. Its irregular skirt follows the shoulder plane.
  const wax=place(b,'Vermilion wax',0,20.72,3.535);
  wax.rotation.x=-.578;wax.rotation.z=.046;
  const vermilion=new T.MeshPhysicalMaterial({color:0xb91d19,roughness:.36,clearcoat:.25,clearcoatRoughness:.29,emissive:0x5c0201,emissiveIntensity:.31});
  const impress=steel(0x78110e,.44);
  const sealShape=new T.Shape();
  for(let i=0;i<64;i++){
    const a=i/64*tau,t=Math.sin(a);
    const r=1.62+.086*Math.sin(5*a+.6)+.041*Math.cos(8*a)+.035*Math.cos(3*a);
    const x=r*Math.cos(a)*(1-.095*t),y=r*t-.16*(1-Math.cos(4*a))-.02;
    if(i===0)sealShape.moveTo(x,y);else sealShape.lineTo(x,y);
  }
  sealShape.closePath();
  const skirt=new T.ExtrudeGeometry(sealShape,{depth:.19,bevelEnabled:true,bevelSize:.093,bevelThickness:.112,bevelSegments:5});
  const skirtPos=skirt.attributes.position;
  for(let i=0;i<skirtPos.count;i++){
    const x=skirtPos.getX(i),y=skirtPos.getY(i);
    skirtPos.setZ(i,skirtPos.getZ(i)-.083*x*x-.047*y*y);
  }
  skirt.computeVertexNormals();
  const skirtMesh=piece(wax,'Hand poured edge',skirt,vermilion);
  const press=lathe(wax,'Press',[ [0,.068],[1.13,.061],[1.264,.098],[1.36,.163],[1.391,.232],[1.351,.301],[1.29,.34],[1.265,.338],[1.20,.28],[1.16,.268],[.83,.263],[0,.261] ],vermilion);
  press.rotation.x=Math.PI/2;
  piece(wax,'Impressed border',new T.TorusGeometry(1.195,.021,7,85),impress,0,0,.28);
  piece(wax,'Inner edge',new T.TorusGeometry(1.072,.022,6,76),vermilion,0,0,.273);
  const stamp=piece(wax,'Embossed seal',new T.TorusGeometry(.61,.089,12,80),impress,0,.185,.255);
  stamp.scale.set(1.09,.77,1);
  const swoosh=new T.Shape();
  swoosh.moveTo(-.78,-.56);swoosh.bezierCurveTo(-.4,-.54,-.22,-.346,0,-.346);
  swoosh.bezierCurveTo(.29,-.346,.4,-.56,.78,-.56);swoosh.bezierCurveTo(.39,-.64,.18,-.509,0,-.509);
  swoosh.bezierCurveTo(-.19,-.509,-.49,-.64,-.78,-.56);
  piece(wax,'Moustache',new T.ExtrudeGeometry(swoosh,{depth:.052,bevelSize:.012,bevelThickness:.009,bevelSegments:2,curveSegments:15}),impress,0,0,.254);

  // Light through a thin, uneven wax edge. The recessed center stays darker.
  function waxColor(o,local){
    const p=o.geometry.attributes.position;
    o.material=vermilion.clone();
    o.material.vertexColors=true;
    paint(o,(angle,h,i)=>{
      const x=p.getX(i), y=local?h:-p.getZ(i),radius=Math.hypot(x,y);
      const edge=gaussian((radius-1.31)/.089);
      const broad=.69+.16*y-.20*x+.17*edge;
      const gleam=.043*edge*gaussian((x+.93)/.22)*Math.max(0,y);
      return [broad+.35*gleam,broad+6*gleam,broad+4*gleam];
    });
  }
  waxColor(skirtMesh,true);
  waxColor(press,false);

  // The cut crystal is thin and open. A view-dependent pair of softboxes avoids
  // expensive scene capture for transmission, including on an alpha canvas.
  function crystal(density,shine){
    const material=new T.ShaderMaterial({
      uniforms:{density:{value:density},shine:{value:shine}},
      transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
        varying vec3 vNorm;
        varying vec3 vEye;
        varying float vHeight;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          vHeight=position.y;
          vNorm=normalMatrix*normal;
          vEye=-mv.xyz;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        uniform float density,shine;
        varying vec3 vNorm;
        varying vec3 vEye;
        varying float vHeight;
        float panel(float x,float w,float blur){return 1.-smoothstep(w,w+blur,abs(x));}
        void main(){
          vec3 n=normalize(vNorm),v=normalize(vEye);
          vec3 r=reflect(-v,n);
          vec2 hd=normalize(r.xz+vec2(.0001));
          float f=pow(max(0.,1.-abs(dot(n,v))),2.65);
          float theta=atan(hd.x,hd.y);
          float ht=abs(r.y);
          float spread=(1.-smoothstep(.59,.86,ht))*(.5+.5*smoothstep(9.3,18.,vHeight));
          float key=panel(theta+1.23,.047,.046)*.72;
          float veil=panel(theta+1.07,.15,.18)*.14;
          float edge=panel(theta+1.44,.011,.014)*1.12;
          float right=panel(theta-1.6,.062,.025)*.35+panel(theta-1.83,.02,.026)*.64;
          float ceiling=pow(max(0.,dot(r,normalize(vec3(-.25,.84,-.55)))),8.)*.55;
          float longBox=(key+edge+veil+right)*spread;
          float horizon=panel(theta-2.41,.016,.028)*spread;
          float counter=pow(max(0.,dot(r,normalize(vec3(.4,-.79,-.56)))),19.);
          float detail=(f*.78+ceiling+longBox+horizon*.72+counter*.37)*shine;
          if(!gl_FrontFacing)detail*=.50;
          float variation=.5+.5*cos(theta*12.+.2*vHeight);
          float rim=pow(f,2.1)*(.49+.51*variation);
          vec3 cool=vec3(.864,.918,1.0);
          vec3 honey=vec3(1.,.809,.564);
          vec3 spec=mix(cool,honey,smoothstep(-1.75,1.8,theta));
          vec3 color=mix(vec3(.44,.301,.222),spec,clamp(detail*1.9+rim,0.,1.));
          float a=clamp(density+detail+rim*.59,0.,.97);
          a*=mix(.67,1.,smoothstep(.15,.83,vHeight));
          float absorption=panel(abs(theta)-2.68,.083,.127)*spread;
          color=mix(color,vec3(.036,.024,.021),absorption*.81);
          a+=absorption*(1.-a)*.36;
          gl_FragColor=vec4(color*(.63+detail*.97),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    return material;
  }
  // An angular tulip glass matching Yalovo's cellar tasting stemware.
  const stem=crystal(.055,1.08),bowl=crystal(.006,.45);
  const foot=lathe(c,'Crystal base',[
    [0,.197],[1.42,.083],[2.71,.036],[3.57,.026],[3.71,.076],[3.709,.122],[3.66,.19],
    [3.43,.24],[2.62,.31],[1.84,.413],[1.29,.564]
  ],crystal(.007,.31),80);
  const shaftNodes=[
    [1.29,.564],[.89,.76],[.623,1.024],[.474,1.251],[.36,1.641],[.294,2.21],[.248,3.04],[.222,4.87],[.232,7.35],[.27,8.35],[.354,8.953],[.489,9.257],[.73,9.46],[0,9.57]
  ];
  const shaft=lathe(c,'Pulled stem',shaftNodes,stem,80);
  const bowlNodes=[
    [0,9.28],[.48,9.31],[.82,9.405],[1.25,9.62],[1.94,10.03],[2.64,10.39],[3.33,10.756],[3.82,11.115],[4.09,11.443],
    [4.23,11.745],[4.272,12.075],[4.23,12.69],[4.092,13.97],[3.77,16.738],[3.482,19.34],[3.091,22.399],[3.063,22.454]
  ];
  const wall=lathe(c,'Thin open bowl',bowlNodes,bowl,104);
  wall.renderOrder=2;
  foot.renderOrder=1;shaft.renderOrder=1;
  const glint=crystal(.20,.91);
  ring(c,3.061,.043,22.445,glint,104).renderOrder=3;
  ring(c,3.68,.041,.117,glint).renderOrder=3;
  ring(c,3.456,.025,.089,stem).renderOrder=3;
  const shade=new T.MeshBasicMaterial({color:0x230f18,transparent:true,opacity:.43,depthWrite:false});
  ring(c,3.045,.025,22.37,shade,104).renderOrder=3;
  ring(c,3.585,.034,.165,shade,104).renderOrder=2;
  // Tapered studio reflections following the profile, including the heel.
  // Multi-stop opacity is approximated with two overlapping soft strips.
  function strip(profile,from,to,angle,width,color,opacity,order=3){
    const verts=[],triangles=[];
    for(let i=from;i<=to;i++){
      const [radius,y]=profile[i], t=(i-from)/(to-from);
      const half=width*(.075+.925*Math.sin(Math.PI*t)**.52);
      const center=angle+.045*Math.sin(t*3.1+.2);
      for(const a of [center-half,center+half]){
        verts.push((radius+.009)*Math.sin(a),y,(radius+.009)*Math.cos(a));
      }
      const j=2*(i-from);
      if(j>0)triangles.push(j-2,j-1,j,j-1,j+1,j);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geometry.setIndex(triangles);
    const mat=new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false});
    piece(lights,'Reflected light',geometry,mat).renderOrder=order;
  }
  strip(shaftNodes,0,shaftNodes.length-1,-.59,.18,0xfff5e1,.64);
  strip(shaftNodes,1,shaftNodes.length-2,.94,.13,0xffe6c6,.49);
  strip(shaftNodes,0,shaftNodes.length-1,.23,.27,0x170610,.47);
  strip(bowlNodes,8,16,-.87,.087,0xffeee0,.17);
  strip(bowlNodes,7,15,-1.23,.046,0x180912,.32);
  strip(bowlNodes,9,16,1.10,.17,0xffd49c,.066);
  strip(bowlNodes,9,16,-.91,.031,0xfff9f0,.43);
  strip(bowlNodes,11,16,-.74,.017,0xfff9f0,.37);
  strip(bowlNodes,8,16,.91,.08,0x25090d,.21);
  strip(bowlNodes,9,16,1.19,.03,0xffe6c6,.49);
  strip(bowlNodes,2,9,.98,.054,0xfedcb4,.39);
  strip(bowlNodes,2,9,-.85,.074,0xfef1de,.37);
  const crescent=(r,y,start,length,width,color,opacity)=>{
    const g=new T.TorusGeometry(r,width,6,40,length);
    const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
    const arc=piece(lights,'Curved catchlight',g,mat,0,y,0);
    arc.rotation.set(Math.PI/2,0,start);
    arc.renderOrder=4;
  };
  crescent(2.42,.335,.13,1.02,.04,0xffd994,.45);
  crescent(1.43,.527,1.93,1.51,.045,0xffeade,.57);
  crescent(1.19,.603,2.01,2.07,.064,0x1b090b,.49);
  crescent(3.43,.22,1.9,.95,.049,0xffecd5,.64);
  crescent(3.24,.249,2.45,1.95,.078,0x251017,.39);
  crescent(3.55,.18,-1.23,.9,.052,0xffe6bc,.65);
  crescent(3.06,22.46,1.69,1.01,.04,0xfffdf4,.77);
  crescent(3.06,22.46,-1.28,1.13,.037,0xfffdf4,.62);
  const levels=[
    [0,9.633,0x1e040c],[.69,9.676,0x300411],[1.23,9.841,0x4c0c1a],[1.86,10.165,0x470718],
    [2.615,10.547,0x3b0011],[3.268,10.857,0x26020b],[3.735,11.201,0x1e030b],[3.994,11.513,0x21010b],
    [4.132,11.796,0x290312],[4.164,12.093,0x2a0309],[4.124,12.678,0x4a0213],[4.066,13.231,0x670817],
    [4.035,13.49,0x870818],[4.025,13.603,0xb70b19],[3.996,13.617,0x960614],[3.94,13.548,0x610217],[3.84,13.526,0x410013],[3.45,13.526,0x390511],[0,13.526,0x27020d]
  ];
  const wineMaterial=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.21,metalness:0,specularIntensity:.21,envMapIntensity:.14,clearcoat:.035,clearcoatRoughness:.19,emissive:0x36030e,emissiveIntensity:.31});
  wineMaterial.userData.isWine=true;
  // A low-angle view sees the dark ceiling in the pool and a fine bright
  // reflection in the curved meniscus. Keep the red transmitted light.
  wineMaterial.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float level=smoothstep(.70,.976,dot(normal,viewMatrix[1].xyz));
      vec3 transmitted=diffuseColor.rgb*1.03+vec3(.014,.0005,.0018);
      outgoingLight=mix(outgoingLight,transmitted,.94*level);
      #include <opaque_fragment>`);
  };
  const wine=lathe(c,'Grand Reserve • ruby meniscus',levels,wineMaterial,104);
  const rgb=[];
  for(let i=0;i<wine.geometry.attributes.position.count;i++){
    const angle=(Math.floor(i/levels.length)/104+.5)%1*tau-Math.PI;
    const k=i%levels.length;
    const v=new T.Color(levels[k][2]);
    const glimmer=Math.pow(.5+.5*Math.cos(angle+1.18),34)+.65*Math.pow(.5+.5*Math.cos(angle-1.21),54);
    const lightPath=.34+.66*gaussian((Math.abs(angle)-1.27)/.35);
    const base=gaussian((k-4.1)/2.3)*lightPath;
    const lip=gaussian((k-14)/1.7);
    const glint=.5+.5*Math.cos(angle*26+Math.sin(angle*9));
    const reflection=k>15?.012:k>11?.22:.11;
    const ray=glimmer*reflection+base*(.225+.21*glint)+.137*lip*lightPath;
    // The rear of the wine surface picks up the softbox across the room.
    const softbox=k>=15&&k<18?gaussian((angle+2.42)/.24)*(k===17?.036:.095):0;
    rgb.push(v.r+ray+softbox,v.g+ray*(.032+lip*.034)+softbox*.51,v.b+ray*.035+softbox*.38);
  }
  wine.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const bead=steel(0xb72d25,.1,.05,{emissive:0x5b0d06,emissiveIntensity:.55});
  ring(c,4.015,.026,13.597,bead,106);
  crescent(3.976,13.604,2.07,.59,.023,0xffc198,.58);
  crescent(3.938,13.59,-1.35,.96,.022,0xc11421,.64);
  // A few minute beads of air gather against the meniscus after pouring.
  const bubble=new T.SphereGeometry(1,9,6);
  for(let i=0;i<19;i++){
    const angle=.76+i*.030+.01*Math.sin(i*12.98);
    const rr=.019+.019*(1+Math.sin(7.5*i));
    const drop=piece(c,'Air bubble',bubble,glint,Math.sin(angle)*3.94,13.576+rr*.3,Math.cos(angle)*3.94);
    drop.scale.set(rr,rr*.6,rr);drop.renderOrder=3;
  }
  root.userData.detail=[card.position.clone().add(b.position),wax.position.clone().add(b.position),new T.Vector3(0,15.78,0).add(c.position)];
  return root;
}
