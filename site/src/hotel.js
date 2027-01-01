import {signage} from './relief.js';
// Park Hotel RAYA Garden, in metres. The drive is 3.35 m above the garden.
// +Z faces the hotel entrance, -Z the panoramic terraces and balconies.
export function hotel(T, parent) {
  const pi = Math.PI
  const mat = (color, roughness=.79, metalness=0, glow=0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness,
      emissive: glow ? color : 0, emissiveIntensity: glow })
  const plaster=mat(0xf1e8d7), edge=mat(0xfff7e9), recess=mat(0xcabb9f),
    plinth=mat(0xa99982), roof=mat(0xa29e96), flashing=mat(0x706f69,.71,.12),
    iron=mat(0x242c2b,.49,.25), mesh=mat(0x414844,.58,.21),
    brass=mat(0xb78a50,.46,.24), bronze=mat(0x513f30,.53,.26),
    windows=[mat(0x344c50,.37,.11,.08),mat(0x293d3d,.39,.11,.08),
      mat(0x8c613c,.40,.10,.23),mat(0x1d343a,.33,.13,.09)],
    curtain=mat(0xdac6a9,.87,0,.1), fold=mat(0xae9475),
    light=mat(0xffd186,.67,0,.83), jade=mat(0x256855), pine=mat(0x15382e),
    cells=[mat(0x354651,.42,.18),mat(0x30414d,.42,.18)], alloy=mat(0x859397,.56,.27)
  const cube=new T.BoxGeometry(1,1,1),
    shade=new T.CylinderGeometry(.104,.164,.215,8)
  let seed=127
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const q = new T.Quaternion(), up = new T.Vector3(0,1,0)
  let ox=0,oz=0,c=1,s=0
  function face(x=0,z=0,a=0){
    ox=x;oz=z;c=Math.cos(a);s=Math.sin(a)
    q.setFromAxisAngle(up,a)
  }
  function put(g,m,x,y,z,w=1,h=1,d=1,angle=0) {
    const o=new T.Mesh(g,m)
    o.position.set(ox+x*c+z*s,y,oz+z*c-x*s)
    o.quaternion.copy(q)
    if(angle) o.rotateZ(angle)
    o.scale.set(w,h,d)
    parent.add(o)
    return o
  }
  const box=(m,x,y,z,w,h,d)=>put(cube,m,x,y,z,w,h,d)
  const beam=(m,x,y,u,v,z,w,d=w)=>put(cube,m,(x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),w,d,Math.atan2(v-y,u-x))
  // Thin finishes are drawn once, without hidden back faces. Coordinates
  // use the current facade, with Z increasing towards the observer.
  const surfaces=new Map()
  function ribbon(m,A,B,C,D,lo=1,hi=lo) {
    if(!surfaces.has(m))surfaces.set(m,{p:[],rgb:[]})
    const {p,rgb}=surfaces.get(m)
    function point([x,y,z],value){
      p.push(ox+x*c+z*s,y,oz+z*c-x*s)
      if(Array.isArray(value))rgb.push(...value);else rgb.push(value,value,value)
    }
    point(A,lo);point(B,lo);point(C,hi)
    point(C,hi);point(D,hi);point(A,lo)
  }
  function finish(){
    for (const [material,{p,rgb}] of surfaces) {
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      g.computeVertexNormals()
      const m=material.clone()
      m.vertexColors=true;m.side=T.DoubleSide
      parent.add(new T.Mesh(g,m))
    }
  }
  function strip(m,x,y,z,w,h,lo=1,hi=lo){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5
    ribbon(m,[l,b,z],[r,b,z],[r,t,z],[l,t,z],lo,hi)
  }
  // Bands reflect a dark tree line and an open sky at the top. Stagger
  // the top edge of the tree line between adjoining panes.
  function glazing(m,x,y,z,w,h,id) {
    const warm=m===windows[2]
    const n=4,l=x-w*.5,k=w/n,b=y-h*.5,t=b+h
    const levels=Array.from({length:n+1},(_,j)=>b+h*(.44+.084*Math.sin(id*4.3+j*1.12)))
    for(let i=0;i<n;i++){
      const u=l+i*k,v=u+k,a=levels[i],e=levels[i+1]
      const wall=.84+.16*Math.cos(id*.24+i*.9)
      ribbon(m,[u,b,z],[v,b,z],[v,e,z],[u,a,z],.41*wall,.95*wall)
      ribbon(m,[u,a,z],[v,e,z],[v,t,z],[u,t,z],warm?[1.5,1.15,.88]:[2.45,2.1,2.16],warm?[.81,.61,.53]:[.58,.73,.8])
    }
  }
  function profile(shape,depth) {
    return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:9})
  }
  // Half circle with a physical reveal. Both faces remain visible from a grazing angle.
  function arc(radius, thickness, depth) {
    const path=new T.Shape()
    path.absarc(0,0,radius,0,pi,false)
    path.absarc(0,0,radius-thickness,pi,0,true)
    path.closePath()
    return profile(path,depth)
  }
  function spandrel(W,R,h,d) {
    const path=new T.Shape()
    path.moveTo(-W/2,h);path.lineTo(-W/2,0);path.lineTo(-R,0)
    path.absarc(0,0,R,pi,0,true)
    path.lineTo(W/2,0);path.lineTo(W/2,h);path.closePath()
    return profile(path,d)
  }
  // The two parts of the shell have different roof heights and facade setbacks.
  const length=30.4, pitch=length/11, front=8.67, rear=-7.37
  const limestone=mat(0xe4ddcc), smoke=mat(0x546466), seal=mat(0x152124),
    zinc=mat(0xcfd1c7), aluminum=mat(0xbfc6bf)
  box(recess,15.2,4.84,(front+rear)/2,length-.092,10.08,front-rear)
  box(plaster,-4.4,4.81,-.43,8.8,10.02,16.92)
  box(plaster,30.34,4.87,.225,.12,10.14,17.55)
  box(plaster,.06,4.87,.225,.12,10.14,17.55)
  // Flat roof plates, parapets, metal copings.
  function flatRoof(x,z,w,d,y){
    box(plaster,x,y-.083,z,w,.18,d)
    box(roof,x,y+.015,z,w-.058,.042,d-.058)
    for (const dir of [-1,1]) {
      box(plaster,x,y+.067,z+dir*(d/2-.063),w,.141,.126)
      box(plaster,x+dir*(w/2-.063),y+.067,z,.126,.141,d)
      box(flashing,x,y+.154,z+dir*(d/2-.063),w+.055,.044,.18)
      box(flashing,x+dir*(w/2-.063),y+.154,z,.18,.044,d-.17)
    }
  }
  flatRoof(15.2,.225,30.4,17.55,9.934)
  flatRoof(-4.4,-.01,8.8,17.28,9.866)
  // Standing seams around the reception roof. Its right edge is the
  // expansion joint between the two wings.
  for(let i=0;i<15;i++){
    const z=-8.02+i*1.14
    ribbon(flashing,[-8.60,9.925,z-.012],[-8.60,9.925,z+.012],
      [-.17,9.925,z+.012],[-.17,9.925,z-.012],.72,1.08)
  }
  for(const x of [-8.568,-.247]){
    box(roof,x,9.936,0,.209,.092,16.79)
    box(zinc,x,9.997,0,.136,.035,16.8)
  }
  // Low wing to the left of the front door. The plaster folds back
  // on a diagonal between the restaurant and the hotel.
  const turn=Math.PI-.31, left=(u,v)=>[u*Math.cos(turn)+v*Math.sin(turn),v*Math.cos(turn)-u*Math.sin(turn)]
  const [x0,z0]=left(8.48,-14.17),[x1,z1]=left(6.36,-10.03)
  const span=Math.hypot(x1-x0,z1-z0)
  face((x0+x1)/2,(z0+z1)/2,Math.atan2(z0-z1,x1-x0))
  strip(edge,0,5.142,.022,span,3.54,1.13,1.57)
  box(limestone,0,3.511,.045,span,.234,.104)
  box(edge,0,6.677,.212,span+.115,.394,.477)
  box(zinc,0,6.937,.206,span+.183,.14,.552)
  box(flashing,0,7.019,.211,span+.195,.048,.571)
  strip(recess,0,6.409,.049,span,.164,.99,.54)
  box(plaster,span/2-.068,5.025,.196,.181,2.978,.394)
  const windowX=-.597
  box(pine,windowX,5.429,.088,1.886,1.625,.096)
  for(let i=-1;i<=1;i++){
    const u=windowX+i*.606
    glazing(smoke,u,5.447,.146,.551,1.471,12+i)
    strip(edge,u,5.414,.162,.502,1.397,.66,.29)
    strip(mesh,u,6.151,.179,.538,.054,.81,1.07)
    strip(bronze,u-.24,5.526,.169,.022,1.205)
    strip(zinc,u,4.729,.166,.516,.051)
  }
  box(plinth,windowX,4.561,.152,2.031,.118,.292)
  box(edge,windowX,4.631,.208,2.021,.056,.31)
  strip(flashing,windowX,4.634,.371,2.026,.018)
  // White ventilation stack with a curved cowling, low vents and a dish
  // immediately behind the parapet visible in the arrival photograph.
  face()
  box(edge,-9.491,8.023,6.558,.745,2.201,.903)
  box(limestone,-9.491,9.134,6.558,.807,.099,.96)
  box(aluminum,-9.491,9.193,6.558,.877,.052,1.013)
  for(let j=-1;j<=1;j++){
    put(arc(.254,.051,.041),zinc,-9.49,9.215,6.56+j*.138)
  }
  put(arc(.202,.104,.329),mesh,-9.49,9.215,6.405)
  for(const x of [-11.50,-9.632]){
    box(roof,x,7.141,7.63,.37,.354,.472)
    box(zinc,x,7.343,7.63,.424,.075,.518)
    for(let k=0;k<4;k++)strip(flashing,x,7.109+k*.047,7.875,.328,.021)
  }
  const polar=new T.CylinderGeometry(.036,.054,.337,8)
  put(polar,alloy,-10.497,7.155,7.335)
  put(new T.CylinderGeometry(.42,.368,.067,20),aluminum,-10.5,7.388,7.353).rotateZ(.69).rotateX(.306)
  beam(mesh,-10.501,7.399,-10.844,7.608,7.372,.021)
  put(shade,flashing,-10.845,7.611,7.373,.31,.4,.32,-.69)
  // Six banks of photovoltaic panels. A slight tilt reveals the support rails.
  for(let i=0;i<6;i++) {
    const z=.225+(i-2.5)*2.59
    for(const dir of [-1,1]) box(flashing,15.2,10.047-dir*.044,z+dir*.82,27.83,.17-dir*.09,.078)
    box(alloy,15.2,10.17,z,27.94,.075,2.2).rotateX(.106)
    for(let k=0;k<24;k++){
      const x=15.2+(k-11.5)*1.161
      box(cells[+(k%7===i)],x,10.216,z+.006,1.128,.027,2.135).rotateX(.106)
    }
    box(flashing,15.2,10.235,z+.006,27.89,.011,.029).rotateX(.106)
    // Fine silver busbars crossing the photovoltaic modules.
    for(const dir of [-1,1]){
      const a=dir*.523,b=10.247-.106*a
      ribbon(alloy,[1.29,b+.001,z+a-.012],[1.29,b-.001,z+a+.012],
        [29.11,b-.001,z+a+.012],[29.11,b+.001,z+a-.012],.602,.841)
    }
  }
  // The arch is a continuous cutout around all storeys. Windows are rectangular.
  const spring=8.42, radius=(pitch-.213)/2
  const arch=spandrel(pitch,radius,9.93-spring,1)
  function room(x,base,height,w,idx,balcony){
    const y=base+height*.5, tint=idx%5===0?2:[0,1,3][idx%3]
    box(iron,x,y,.031,w,height,.078)
    glazing(windows[tint],x,y,.09,w-.1,height-.094,idx)
    if(tint===2){
      const lampX=x+(idx%2?-.146:.139)*w
      box(bronze,lampX,base+.14,.101,.4,.18,.035)
      box(brass,lampX,base+.315,.116,.026,.29,.034)
      put(shade,light,lampX,base+.516,.118,1,1,.28)
    }
    for (const dir of [-1,1]){
      const drape=w*(.093+rand()*.126)
      const u=x+dir*(w*.5-drape*.5-.056)
      const folds=6
      for(let j=0;j<folds;j++){
        const k=drape/folds
        strip(j%2?fold:curtain,u+k*(j-2.5),y,.125,k,height-.115,.33+.08*(j%3),.82+.08*(j%2))
      }
      box(pine,x+dir*w*.267,y,.151,.046,height,.062)
    }
    box(pine,x,y,.152,.058,height,.066)
    box(pine,x,base+height-.022,.135,w,.059,.079)
    // Narrow glazing beads, drip rails and the line of sealant at the sill.
    for (const dir of [-1,1]){
      strip(seal,x+dir*(w/2-.039),y,.161,.064,height)
      strip(alloy,x+dir*(w/2-.077),y,.166,.014,height,.41,.83)
      strip(alloy,x+dir*.046,y,.177,.015,height,.33,.94)
    }
    strip(seal,x,base+.029,.171,w,.068)
    strip(alloy,x,base+.014,.187,w,.021,.39,1)
    if(!balcony){
      box(edge,x,base-.034,.118,w+.031,.069,.235)
      strip(recess,x,base-.102,.109,w,.061,.4,.72)
      strip(edge,x,base+.02,.245,w+.031,.017)
      if(idx%4===0){
        const drop=.15+.16*(idx%3)
        strip(fold,x,base+height-.5*drop,.19,w-.019,drop,.92,.62)
        for(let i=0;i<5;i++) strip(bronze,x,base+height-drop*(i+1)/5,.2,w-.019,.015,.6)
      }
      return
    }
    // Deep balconies with forest green side panels, fine rails and stone fascia.
    const side=idx%2?1:-1
    box(jade,x+side*(w*.5-.202),y,.149,.397,height-.081,.024)
    box(pine,x+side*(w*.5-.394),y,.167,.041,height-.081,.04)
    box(recess,x,base-.172,.584,pitch-.181,.352,1.158)
    box(edge,x,base+.003,.623,pitch-.178,.047,1.15)
    strip(plinth,x,base-.171,1.166,pitch-.216,.269,.84,.42)
    strip(iron,x,base-.32,1.167,pitch-.21,.021)
    for(const h of [.145,.902,1.011])
      box(iron,x,base+h,1.086,pitch-.16,h>1?.052:.03,h>1?.078:.034)
    for(let k=-5;k<=5;k++){
      const a=x+k*.225, b=a+k*.015
      beam(iron,a,base+.024,b,base+.976,1.086,.026)
    }
    box(brass,x,base-.155,1.181,.218,.088,.034)
    box(light,x,base-.155,1.202,.157,.046,.017)
    // Narrow bronze rail caps, a locking handle and shaded balcony floor.
    strip(brass,x+.10,base+.972,.204,.039,.21)
    strip(brass,x,base+1.04,1.101,pitch-.17,.021,.78,1.25)
    // Dark sockets anchor the end stanchions in the light stone sill.
    for(const dir of [-1,1]){
      const u=x+dir*1.127
      strip(iron,u,base+.051,1.129,.105,.047)
      strip(brass,u,base+.086,1.128,.074,.021,.45,1.09)
      strip(alloy,u+dir*.027,base+.921,1.121,.023,.102)
    }
    ribbon(plinth,[x-1.232,base+.032,.21],[x-1.232,base+.032,1.107],
      [x+1.232,base+.032,1.107],[x+1.232,base+.032,.21],.48,.76)
    for(let i=-1;i<=1;i++){
      const u=x+i*.612
      ribbon(recess,[u-.007,base+.042,.196],[u-.007,base+.042,1.103],
        [u+.007,base+.042,1.103],[u+.007,base+.042,.196],.43,.88)
    }
    if(idx%3!==1){
      // Bistro table and two woven chairs set within the recess.
      const tx=x+side*.31
      put(tableTop,edge,tx,base+.683,.648,1,1,1)
      box(bronze,tx,base+.371,.648,.047,.652,.047)
      box(iron,tx,base+.057,.648,.369,.033,.263)
      for(const d of [-1,1]){
        const cx=tx+.57*d
        box(wicker,cx,base+.414,.578,.408,.069,.415)
        box(bronze,cx,base+.631,.392,.412,.45,.048).rotateX(-.098)
        strip(wicker,cx,base+.637,.442,.361,.34,.62,.97)
        for(const v of [-1,1]){
          box(iron,cx+.171*v,base+.21,.735,.026,.354,.028)
          box(iron,cx+.171*v,base+.21,.42,.026,.354,.028)
        }
      }
    }
  }
  const wicker=mat(0xaf8354),tableTop=new T.CylinderGeometry(.231,.231,.042,8)
  for(const back of [false,true]){
    face(back?length:0,back?rear:front,back?pi:0)
    const deep=back?1.18:.33
    for(let i=0;i<11;i++){
      const x=(i+.5)*pitch
      put(arch,plaster,x,spring,0,1,1,deep)
      for(let j=0;j<18;j++){
        const point=(k,r,d)=>[x+r*Math.cos(k*pi/18),spring+r*Math.sin(k*pi/18),d]
        // The narrow edge of the render catches light at the top of each reveal.
        ribbon(edge,point(j,radius-.015,deep-.023),point(j,radius+.029,deep+.014),
          point(j+1,radius+.029,deep+.014),point(j+1,radius-.015,deep-.023),.59,1.16)
      }
      const w=2*radius-.023
      if(back){
        for(const [j,y] of [.19,3.35,6.426].entries())
          room(x,y,2.034,w,i+j*13,true)
      } else {
        box(plinth,x,1.568,.037,pitch-.2,3.53,.1)
        for(const dir of [-1,1])box(mesh,x+dir*.625,2.29,.108,.188,.603,.041)
        for(const [j,y] of [3.94,7.011].entries())
          room(x,y,1.53,w,i+j*13,false)
      }
      box(brass,x,8.862,.075,.127,.211,.204)
      box(light,x,8.843,.186,.087,.114,.037)
      // The trowelled reveal between the rectangular top sash and the
      // round arch is deliberately lighter than the recessed wall.
      for(let j=0;j<16;j++){
        const point=k=>{
          const dx=(k/8-1)*(radius-.125)
          return [x+dx,spring+Math.sqrt(radius*radius-dx*dx)-.029,.067]
        }
        const l=point(j),r=point(j+1)
        const h=back?8.477:8.557
        ribbon(limestone,[l[0],h,.067],[r[0],h,.067],r,l,1.12,.77)
      }
    }
    for(let i=0;i<=11;i++){
      const x=i*pitch+(i===0?.049:i===11?-.049:0)
      const w=i===0||i===11?.117:.213
      box(plaster,x,(spring-.2)*.5,deep*.5,w,spring+.2,deep)
      strip(edge,x-w*.5+.013,spring*.5,deep+.014,.021,spring,.7,1.07)
      strip(recess,x+w*.5-.013,spring*.5,deep+.014,.021,spring,.55,.88)
      if(!back){
        box(iron,x,3.417,deep+.044,.134,.138,.093)
        box(light,x,3.483,deep+.051,.105,.023,.082)
      }
    }
  }
  // External stairs running along the short east elevation.
  face(length,.225,pi/2)
  const landings=[[-4.75,.194],[.79,3.35],[6.33,6.426]]
  for(const [x,y] of landings) {
    box(iron,x,y-.086,.665,1.56,.156,1.328)
    box(iron,x,y+1.013,1.285,1.55,.051,.056)
    box(iron,x,y+.51,1.285,1.55,.028,.034)
    for(let i=-3;i<=3;i++) box(iron,x+i*.254,y+.494,1.285,.033,1.026,.03)
    if(y>.2){
      box(iron,x,y+1.077,.027,1.196,2.127,.075)
      box(windows[1],x,y+1.068,.074,1.047,1.976,.037)
      box(iron,x,y+.863,.108,1.124,.057,.044)
      box(brass,x-.407,y+.952,.134,.043,.202,.075)
      box(edge,x,y+2.35,.648,1.67,.113,1.299)
      for(const d of [-1,1])box(iron,x+d*.722,(y-.2)/2,1.24,.084,y+.2,.08)
    }
  }
  for(let i=0;i<2;i++){
    const [x,y]=landings[i], [u,v]=landings[i+1]
    const start=x+.748, stop=u-.748
    for(const z of [.083,1.269]) beam(iron,start,y-.112,stop,v-.112,z,.166,.084)
    for(const h of [.516,1.023])beam(iron,start,y+h,stop,v+h,1.285,.051,.052)
    for(let j=1;j<=17;j++) {
      const t=j/18, x=start+t*(stop-start), h=y+(v-y)*t
      box(mesh,x,h-.027,.673,.257,.049,1.23)
      box(iron,x,h+.477,1.285,.03,1.065,.033)
    }
  }
  for(const end of [-1,1]){
    const [x,y]=landings[end===1?2:0]
    for(const h of [1.01,.51])box(iron,x+end*.757,y+h,.655,.052,.054,1.311)
    for(let k=0;k<6;k++)box(iron,x+end*.757,y+.5,.155+k*.224,.032,1.012,.03)
  }
  // Garden side of reception. Broad picture windows with a shallow metal canopy.
  face(-4.4,-8.89,pi)
  box(plaster,0,4.818,-.309,8.8,10.036,.603)
  for(const [base,H,N] of [[.352,2.389,5],[3.35,2.77,6],[6.634,2.201,3]]) {
    const W=8.179/N
    box(pine,0,base+H*.5,.036,8.24,H+.095,.117)
    for(let i=0;i<N;i++){
      const x=(i-(N-1)/2)*W
      glazing(windows[(i+N)%4],x,base+H*.5,.125,W-.072,H-.043,i+N)
      box(windows[i%2],x,base+H*.83,.132,W-.072,H*.313,.018)
      strip(pine,x,base+H*.679,.155,W-.016,.055)
      strip(brass,x,base+H*.656,.157,W-.061,.011)
      strip(iron,x,base+.048,.152,W-.062,.081)
      for(const d of [-1,1]){
        strip(alloy,x+d*(W/2-.036),base+H*.5,.153,.022,H,.79,.38)
        strip(pine,x+d*(W/2-.009),base+H*.5,.158,.031,H)
        for(let k=0;k<3;k++){
          const a=x+d*(W/2-.089-k*.051)
          strip(k===1?fold:curtain,a,base+H*.344,.15,.051,H*.618,.38,.72)
        }
      }
      if(N===6){
        box(bronze,x,base+.79,.136,.704,.072,.054)
        box(brass,x,base+.395,.134,.057,.779,.05)
        if(i%2===0)put(shade,light,x,base+H-.324,.137,1.28,1.38,.26)
      }else if(N===3){
        strip(pine,x,base+H*.5,.16,.055,H)
        for(const d of [-1,1]){
          strip(pine,x+d*W*.27,base+H*.5,.16,.045,H)
          strip(brass,x+d*.081,base+.807,.169,.026,.186)
        }
      }
    }
    box(edge,0,base-.093,.075,8.353,.117,.198)
  }
  box(iron,0,6.273,.518,8.488,.074,1.042).rotateX(.126)
  for(let i=-3;i<=3;i++)box(mesh,i*1.36,6.334,.521,.048,.054,1.066).rotateX(.126)
  box(light,0,6.153,1.008,8.306,.042,.034)
  // Recessed entrance. The two hotel levels face the drive at 3.35 m.
  face(-4.4,8.02)
  box(edge,0,3.282,.583,8.8,.136,1.342)
  box(plaster,0,1.516,.466,8.8,3.432,.974)
  // The light limestone paving continues through the glazed lobby doors.
  // Keep the dark aluminium mat clear of the paired jambs.
  for(let row=0;row<5;row++){
    const z=.172+row*.471
    for(let i=0;i<14;i++){
      const x=-4.385+.627*i
      if(row<3&&Math.abs(x)>2.27)continue
      const col=1+.035*Math.cos(i*.95+row*2.7)
      ribbon(limestone,[x,3.392,z],[x,3.392,z+.458],[x+.61,3.392,z+.458],
        [x+.61,3.392,z],col*.93,col)
    }
  }
  // Inset drainage channel at the edge of the stone threshold.
  for(const z of [2.529,2.553])box(alloy,0,3.392,z,8.679,.016,.018)
  for(const d of [-1,1]){
    box(plaster,d*3.411,6.553,.3,1.975,6.526,.609)
    box(recess,d*2.347,4.533,.29,.154,2.345,.585)
    for(let j=0;j<4;j++) {
      const x=d*(3.46+(j%2?.29:-.29)),y=4.2+j*1.338
      box(mesh,x,y,.632,.825,.52,.064)
      box(windows[(j+1)%4],x,y,.67,.728,.416,.022)
      strip(iron,x,y,.693,.047,.441)
      box(limestone,x,y-.279,.686,.851,.058,.175)
    }
  }
  // A glazed vestibule with three different depths of powder-coated
  // frames. The outer two fixed sidelights are more reflective.
  box(iron,0,4.427,.053,3.576,2.154,.113)
  for(const d of [-1,1]){
    const k=1.995*d
    box(limestone,k,4.481,.04,.478,2.203,.107)
    strip(edge,k,4.51,.1,.433,2.107,.66,1.43)
    box(edge,d*2.272,4.501,.31,.141,2.279,.59)
    strip(recess,d*2.224,4.491,.618,.061,2.206,.781,1.246)
    strip(alloy,d*1.814,4.429,.15,.062,2.137)
    strip(mesh,d*1.77,4.429,.161,.044,2.137)
    box(limestone,d*2.023,3.452,.317,.449,.163,.377)
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.873
    const side=i===0||i===3
    glazing(side?smoke:windows[3],x,4.421,.152,.808,2.013,i+6)
    box(windows[1],x,5.235,.163,.812,.336,.027)
    // Reflected roofline and the pale forecourt as seen obliquely in the glass.
    const offset=.041*Math.sin(i*1.53)
    ribbon(smoke,[x-.397,3.485,.163],[x+.397,3.485,.163],
        [x+.397,3.79+offset,.163],[x-.397,3.812+offset,.163],.244,.861)
    ribbon(seal,[x-.397,3.788+offset,.171],[x+.397,3.754+offset,.171],
        [x+.397,3.906+offset,.171],[x-.397,3.95+offset,.171],.51,1.04)
    for(const d of [-1,1]){
      box(iron,x+d*.412,4.219,.174,.059,1.707,.064)
      strip(alloy,x+d*.384,4.242,.214,.015,1.628,.52,.87)
      strip(seal,x+d*.361,4.241,.183,.017,1.634)
      strip(alloy,x+d*.355,4.963,.177,.021,.131,.72)
    }
    strip(iron,x,3.456,.187,.817,.086)
    strip(alloy,x,3.409,.193,.814,.016)
    strip(smoke,x,3.518,.19,.765,.022)
    for(let d=-3;d<=3;d++)strip(zinc,x+d*.104,4.256,.186,.038,.023,1.15)
    if(side){
      strip(smoke,x,4.213,.185,.64,1.466,.51,1.72)
      strip(mesh,x,4.903,.197,.582,.042,.56)
    }else{
      strip(smoke,x,5.238,.189,.71,.198,.72,1.17)
      box(iron,x,5.298,.235,.093,.122,.083)
      strip(alloy,x,5.285,.281,.054,.054)
    }
  }
  box(iron,0,5.049,.174,3.519,.057,.063)
  box(mesh,0,5.426,.176,3.49,.129,.118)
  box(alloy,0,3.385,.342,3.552,.044,.427)
  box(iron,0,3.396,.823,2.918,.03,.641)
  for(let i=0;i<11;i++)box(mesh,0,3.416,.522+i*.059,2.885,.012,.034)
  for(const d of [-1,1])box(zinc,d*1.454,3.414,.822,.022,.021,.657)
  strip(edge,1.301,4.753,.202,.314,.215)
  strip(pine,1.301,4.811,.216,.26,.02)
  for(let i=0;i<3;i++)strip(iron,1.301,4.764-i*.036,.216,.247-i*.019,.01)
  const pull=new T.CylinderGeometry(.019,.019,.556,8)
  for(const d of [-1,1]){
    put(pull,alloy,d*.098,4.32,.293)
    for(const y of [4.127,4.513])box(brass,d*.098,y,.248,.041,.046,.117)
  }
  const tapered=new T.CylinderGeometry(.235,.158,.542,4,1,false,pi/4)
  const shrub=[mat(0x718c35),mat(0x588337),mat(0x395b24),mat(0x8caa4a)]
  const sprig=new T.IcosahedronGeometry(1,0)
  for(const d of [-1,1]){
    const x=d*1.916
    put(tapered,edge,x,3.651,.544)
    put(shade,plinth,x,3.93,.544,1.23,.17,1.23)
    box(bronze,x,4.006,.544,.044,.26,.044)
    put(sprig,shrub[2],x,4.184,.544,.243,.23,.243)
    for(let i=0;i<23;i++){
      const a=i*2.39996,h=(i-11)/11,w=.196*Math.sqrt(1-h*h)
      put(sprig,shrub[(i+2)%4],x+w*Math.cos(a),4.184+h*.176,
        .544+w*Math.sin(a),.089,.091,.092,a)
    }
  }
  put(new T.CylinderGeometry(.083,.083,.46,10),alloy,2.192,3.604,.753)
  put(new T.CylinderGeometry(.086,.086,.093,10),iron,2.192,3.815,.753)
  box(mesh,2.166,4.784,.613,.276,.119,.047)
  strip(brass,2.17,4.774,.644,.183,.068)
  box(edge,0,7.757,.286,4.887,4.126,.608)
  box(plaster,0,5.663,.358,4.965,.131,.743)
  box(light,0,5.587,.364,3.786,.024,.044)
  // Daylight bounces from the pale driveway into the recessed wall.
  // The sign remains clear of these plaster faces.
  const signWall=edge.clone();signWall.name='Entrance wall';
  strip(signWall,0,7.762,.6,4.872,4.082,1.78,1.362)
  strip(limestone,0,5.66,.742,4.724,.11,.953,1.473)
  strip(edge,0,5.728,.746,4.716,.029,1.479)
  strip(recess,0,5.563,.403,3.798,.046,.84,.57)
  for(const x of [-1.356,0,1.356]){
    box(bronze,x,5.571,.422,.196,.03,.129)
    box(light,x,5.556,.44,.144,.012,.093)
  }
  signage(T,put)
  // Projecting steel frame and diamond trellis with a cut-through arch.
  const R=2.394,Y=6.548,H=12.194,floor=3.35
  const band=arc(R+.075,.101,.092)
  for(const z of [.709,1.173]){
    put(band,iron,0,Y,z)
    box(iron,0,H,z,8.802,.107,.099)
    for(const d of [-1,1]){
      box(iron,d*4.334,(H+floor)/2,z,.111,H-floor,.111)
      box(iron,d*R,(Y+floor)/2,z,.096,Y-floor,.117)
      if(z<1)box(mesh,d*R,(Y+H)/2,z,.061,H-Y,.066)
    }
  }
  for(const d of [-1,1]){
    for(let i=0;i<6;i++) box(iron,d*4.331,floor+i*(H-floor)/5,.948,.092,.056,.564)
    box(iron,d*R,Y,.948,.073,.079,.563)
    // Exposed triangles of the welded side frames and the stone planter edges.
    for(let j=0;j<5;j++)for(const r of [-1,1]){
      const height=(H-floor)/5
      box(mesh,d*4.331,floor+(j+.5)*height,.949,.038,Math.hypot(height,.452),.036).rotateX(r*Math.atan2(.452,height))
    }
    box(plinth,d*3.371,floor+.054,.978,2.061,.177,.741)
    box(edge,d*3.371,floor+.154,.977,2.095,.046,.772)
    box(bronze,d*3.369,floor+.189,.979,1.791,.028,.496)
    // Narrow folded lips on the grille and the steel base plates outside
    // the opening catch the edge of the afternoon sun.
    strip(mesh,d*4.283,(H+floor)/2,1.245,.023,H-floor,.7,1.06)
    strip(iron,d*4.36,(H+floor)/2,1.242,.039,H-floor)
    for (const x of [R,4.331]){
      box(iron,d*x,3.535,1.155,.171,.089,.224)
      box(mesh,d*x,3.574,1.196,.128,.018,.153)
    }
    box(limestone,d*3.37,3.489,1.35,1.977,.151,.038)
    for(let i=0;i<4;i++)strip(recess,d*(2.622+.502*i),3.49,1.373,.017,.155,.77)
    for(let j=0;j<4;j++){
      // Recessed headers casting shadows across the stair windows.
      const u=d*(3.46+(j%2?.29:-.29)),y=4.2+j*1.338
      strip(recess,u,y+.343,.62,.939,.121,.46,.88)
    }
  }
  for(const a of [pi*.25,pi*.5,pi*.75])
    box(iron,R*Math.cos(a),Y+R*Math.sin(a),.951,.085,.081,.564)
  for(let i=-4;i<=4;i++){
    box(iron,1.065*i,H,.95,.055,.076,.563)
    if(i<4)box(mesh,(i+.5)*1.065,H,.95,1.154,.031,.034).rotateY(i%2?.409:-.409)
  }
  // Braces run behind the diamond wire, from the top of the portal
  // to the upper continuous rail. They stop exactly at the curve.
  for(let i=0;i<6;i++){
    const x=-4.32+i*1.426
    const dx=Math.min(2.117,x+2.787)
    const y=Y+Math.sqrt(R*R-dx*dx)
    if(i<3)beam(mesh,x,H,dx,y,1.166,.042,.041)
    else beam(mesh,x,H,Math.min(x+2.613,4.32),Math.max(Y+1.282,H-1.6*(4.32-x)),1.163,.041,.041)
  }
  for(const d of [-1,1]){
    beam(iron,2.184*d,H,2.184*d,Y+Math.sqrt(R*R-2.184*2.184),.767,.059,.079)
    beam(mesh,2.184*d,H-.072,4.30*d,H-2.944,.78,.027,.042)
  }
  // Clip each slanted wire against the arched opening.
  for(const tilt of [-1,1]){
    for(let k=-8;k<126;k++){
      const intercept=k*.137
      const start=Math.max(-4.334,tilt===1?floor-intercept:intercept-H)
      const stop=Math.min(4.334,tilt===1?H-intercept:intercept-floor)
      let run=null
      function draw(to) {
        if(run!==null && to-run>.015)beam(mesh,run,tilt*run+intercept,to,tilt*to+intercept,1.227+tilt*.013,.016,.014)
        run=null
      }
      for(let x=start;x<stop;x+=.024){
        const y=tilt*x+intercept
        if(Math.abs(x)>R || y>Y+Math.sqrt(R*R-x*x)){ if(run===null)run=x }
        else draw(x)
      }
      draw(stop)
    }
  }
  // The left climber spreads across most of the grille. On the right
  // thinner shoots leave the stair windows visible through the lattice.
  const vines=[0x48681a,0x557c18,0x79a222,0x93af23,0xabc832,0xb6ca35,0x879a22].map(v=>mat(v))
  function sprout(x,y,z,theta,size,tone){
    const ux=Math.sin(theta),uy=Math.cos(theta)
    const at=(a,b,h)=>[x+size*(ux*a-uy*b),y+size*(uy*a+ux*b),z+h*size]
    const root=at(0,0,0),tip=at(1,0,.29),l=at(.43,.39,.07),r=at(.39,-.34,.04)
    ribbon(vines[tone],root,r,tip,l,.59,1.25)
  }
  function shoot(sign,offset,height,radius,phase,coverage) {
    const n=Math.floor(height*7)
    let b
    for(let i=0;i<=n;i++){
      const t=i/n,h=3.54+t*height
      const stemX=sign*(offset+.126*Math.sin(t*7+phase)+.064*Math.sin(t*15+phase))
      const stemZ=1.147+.19*Math.min(1,t*3)+.044*Math.sin(t*8)
      const a=[stemX,h,stemZ]
      if(i){
        const w=.026-.018*t
        ribbon(bronze,[b[0]-w,b[1],b[2]],[b[0]+w,b[1],b[2]],
         [a[0]+w,a[1],a[2]],[a[0]-w,a[1],a[2]])
      }
      b=a
      const k=radius*(.29+Math.sin(pi*t)*.84)
      const density=coverage*(.27+Math.sin(pi*t)*.81)*Math.min(1,t*6)
      for(let j=0;j<density;j++){
        const bend=rand()*2*pi
        const r=Math.sqrt(rand())
        const x=stemX+Math.cos(bend)*k*r
        const y=h+Math.sin(bend)*k*.85*r
        if(y<3.52||Math.abs(x)>4.325||Math.abs(x)<2.302&&y<Y+Math.sqrt(R*R-x*x)+.024)continue
        const z=stemZ+rand()*.21+.095*(1-r)
        const tone=Math.min(6,Math.floor(t*2.16+4.04*rand()))
        sprout(x,y,z,bend+.54*rand(),.074+.128*rand(),tone)
      }
    }
  }
  for (const [sign,u,h,r,p,count] of [
    [-1,2.585,6.32,.325,2.41,26],[-1,2.785,5.656,.414,.52,29],
    [-1,3.16,6.54,.438,2.73,24],[-1,3.52,4.763,.306,.256,17],
    [-1,3.919,4.272,.324,.634,15],[1,2.743,3.464,.309,.542,16],
    [1,3.313,5.713,.309,3.64,17],[1,3.685,4.974,.264,1.53,13]
  ])shoot(sign,u,h,r,p,count)
  finish()
}


