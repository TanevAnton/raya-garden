// Cutaway studies based on the park double, the city double and the striped suite.
// Dimensions here refer to furniture and spaces in a design study, not surveyed walls.
export function suites(T,index=0){
 const suite=index===2,city=index===1, room=new T.Group();
 room.name=['Park double','City double','Balcony suite'][index];
 let state=431;
 const rnd=()=>((state=(state*1664525+1013904223)>>>0)/4294967296),pi=Math.PI;
 const mats=new Map(),plain=new T.BoxGeometry(1,1,1),flat=new T.PlaneGeometry(1,1);
 function material(color){
   if(color.isMaterial)return color;
   if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.82}));
   return mats.get(color)
 }
 function add(parent,g,c,x=0,y=0,z=0){
   const el=new T.Mesh(g,material(c));el.position.set(x,y,z);parent.add(el);return el
 }
 function group(parent,x,y,z,ry=0){
   const el=new T.Group();el.position.set(x,y,z);el.rotation.y=ry;parent.add(el);return el
 }
 function box(p,c,x,y,z,w,h,d,r=0,soft=0){
   if(!r){
    const b=add(p,plain,c,x,y,z);b.scale.set(w,h,d);return b
   }
   const n=soft?10:4,g=new T.BoxGeometry(w,h,d,n,soft&&h<.2?4:n,soft&&d<.3?5:n);
   const v=g.attributes.position,q=new T.Vector3(),a=q.clone(),half=new T.Vector3(w,h,d).multiplyScalar(.5);
   r=Math.min(r,w*.49,h*.49,d*.49);
   const bounds=half.clone().addScalar(-r),min=bounds.clone().negate();
   for(let i=0;i<v.count;i++){
    q.fromBufferAttribute(v,i);
    const u=q.x/half.x,t=q.z/half.z,k=q.y/half.y;
    a.copy(q).clamp(min,bounds);q.sub(a).normalize().multiplyScalar(r).add(a);
    if(soft){
     q.y+=soft*k*((1-u*u)*(1-t*t)+.085*Math.sin(17*u+t)*Math.cos(5*t)+.06*Math.cos(14*t-u)*Math.sin(7*u));
     q.x+=soft*u*(1-k*k)*(1-t*t)*.46;
     q.z+=soft*t*(1-k*k)*(1-u*u)*.46
    }
    v.setXYZ(i,q.x,q.y,q.z)
   }
   g.computeVertexNormals();return add(p,g,c,x,y,z)
 }
 function post(p,c,x,y,z,top,h,bottom=top,n=16){return add(p,new T.CylinderGeometry(top,bottom,h,n),c,x,y,z)}
 const ell=new T.SphereGeometry(1,10,7);
 function ball(p,c,x,y,z,w,h=w,d=w){
   const b=add(p,ell,c,x,y,z);b.scale.set(w,h,d);return b;
 }
 function paint(w,h,draw){
  const can=document.createElement('canvas');can.width=w;can.height=h;
  const ctx=can.getContext('2d');draw(ctx,w,h);
  const t=new T.CanvasTexture(can);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function mapped(map,extra={}){return new T.MeshStandardMaterial({map,roughness:1,...extra})}
 function decal(p,c,x,y,z,w,h,axis='floor'){
  const b=add(p,flat,c,x,y,z);b.scale.set(w,h,1);
  if(axis==='floor')b.rotation.x=-pi/2;
  if(axis==='left')b.rotation.y=pi/2;
  return b
 }
 function gradient(stops,radial=false){
  return paint(128,128,(c,w,h)=>{
   const b=radial?c.createRadialGradient(64,64,0,64,64,64):c.createLinearGradient(0,0,0,128);
   stops.forEach(([t,color])=>b.addColorStop(t,color));c.fillStyle=b;c.fillRect(0,0,w,h)
  })
 }
 function shade(stops,radial=true){return new T.MeshBasicMaterial({map:gradient(stops,radial),transparent:true,depthWrite:false,toneMapped:false})}
 const shadeMap=shade([[0,'#2d1907b5'],[.46,'#30180761'],[1,'#48261400']]);
 const shadow=(p,x,z,w,d,y=.009)=>decal(p,shadeMap,x,y,z,w,d);
 const warmth=shade([[0,'#fff6cabf'],[.4,'#ffd57f66'],[1,'#ffb05400']]);
 const edge=shade([[0,'#4e372977'],[.3,'#4e372929'],[1,'#4e372900']],false);
 const brass=new T.MeshStandardMaterial({color:0xc4914a,metalness:.63,roughness:.4});
 const amber=new T.MeshStandardMaterial({color:0xffe6b2,emissive:0xffcf83,emissiveIntensity:1});
 const silver=0x9ca5a1, ink=0x262525, mahogany=0x64452e, wood=0xb7763e,ivory=0xf5ebdd,blue=0x20344c;
 // Fine grain in one pixel pass keeps mobile builds quick.
 function tooth(c,amount){
   c.resetTransform();const {width:w,height:h}=c.canvas,im=c.getImageData(0,0,w,h),v=im.data;
   for(let j=0;j<v.length;j+=4){
    const t=(rnd()-.5)*amount;v[j]+=t;v[j+1]+=t;v[j+2]+=t
   }c.putImageData(im,0,0)
 }
 function ramp(c,w,h,colors){
   const g=c.createLinearGradient(0,0,w,h);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function veneer(base,tint){
   return mapped(paint(384,192,(c,w,h)=>{
    c.fillStyle=ramp(c,0,h,[base,tint,base,tint]);c.fillRect(0,0,w,h);
    for(let i=0;i<220;i++){
     c.beginPath();const y=rnd()*h;
     c.moveTo(0,y);c.bezierCurveTo(200,y+9*rnd(),230,y-7*rnd(),w,y);
     c.strokeStyle=i%3?'#46220820':'#ffe6ad21';c.lineWidth=.25+rnd()*1.7;c.stroke()
    }tooth(c,8)
   }),{roughness:.48})
 }
 const oak=veneer('#c28951','#975729'),walnut=veneer('#6c4534','#4e3222');
 const linen=mapped(paint(512,512,(c,w,h)=>{
   c.fillStyle=ramp(c,0,h,['#d0c4b8','#fffefa','#f5eee7','#fffcf5','#ded6cc']);c.fillRect(0,0,w,h);
   for(let i=0;i<w;i+=8){c.fillStyle='#fffcfb4a';c.fillRect(i,0,4,h)}
   for(let i=0;i<54;i++){
    const x=rnd()*w, y=i%2?h:0,s=i%2?-1:1,dx=(rnd()-.5)*125,dy=s*(30+rnd()*142);
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.6,y+dy*.6,x+dx,y+dy);
    c.quadraticCurveTo(x+dx*.6+3,y+dy*.6,x+12*rnd(),y);
    c.fillStyle=i%3?'#78514314':'#ffffff53';c.fill()
   }
   for(const a of [9,14,498,503]){
    c.fillStyle='#7d66502b';c.fillRect(a,0,1.35,h);c.fillRect(0,a,w,1.35)
   }tooth(c,11)
 }));
 const stripe=(vertical=false)=>mapped(paint(512,512,c=>{
   if(vertical){c.translate(512,0);c.rotate(pi/2)}
   const bands=[['#eee0cc',9],['#354f66',9],['#f9f0e2',6],['#ab9176',5],['#f3eddf',12],['#74929d',10],['#132d49',7],['#ddd2be',6]];
   for(let n=0;n<8;n++){let y=64*n;for(const [color,d] of bands){c.fillStyle=color;c.fillRect(0,y,512,d);y+=d}}
 }));
 const lines=suite&&stripe(), ribs=suite&&stripe(true);
 // Blue-green botanical print behind the smaller striped suite cushions.
 function botanical(){
  return mapped(paint(384,288,(c,W,H)=>{
   c.fillStyle=ramp(c,0,H,['#f9f0e2','#f4e3c9','#efe2cc']);c.fillRect(0,0,W,H);
   for(let i=0;i<20;i++){
    const x=(i%5)*90+(i%2)*18,y=(i/5|0)*83+13;
    c.save();c.translate(x,y);c.rotate(i*2.39);
    for(let n=0;n<6;n++){
     c.rotate(pi/3);c.fillStyle=n%2?'#314766':'#577388';
     c.beginPath();c.ellipse(14,0,15,7,.25,0,2*pi);c.fill()
    }
    c.fillStyle='#be9060';c.beginPath();c.arc(0,0,6,0,2*pi);c.fill();
    c.fillStyle='#6b7954';c.beginPath();c.ellipse(38,4,13,6,.63,0,2*pi);c.fill();
    c.restore()
   }tooth(c,19)
  }))
 }
 // Low-contrast silhouettes keep the mirror and screen legible without a GPU reflection pass.
 function reflection(screen){
   return mapped(paint(256,384,(c,W,H)=>{
    c.fillStyle=ramp(c,0,H,screen?['#27373f','#14212a','#101419']:['#9b8b77','#e6e3d8','#c4b8ac','#71645a']);
    c.fillRect(0,0,W,H);c.save();c.transform(1,-.12,.08,1,-2,31);
    c.fillStyle=screen?'#b4d2ec12':'#fff4d359';c.fillRect(4,0,65,194);c.fillRect(74,0,53,194);
    if(!screen){
     c.fillStyle='#82644644';c.fillRect(132,-18,28,230);c.fillRect(166,-17,9,230);
     c.fillStyle='#f8eddaca';c.beginPath();c.roundRect(-41,254,214,124,18);c.fill()
    }
    c.restore();c.beginPath();c.moveTo(143,0);c.lineTo(224,0);c.lineTo(85,H);c.lineTo(21,H);
    c.fillStyle=screen?'#a1cad713':'#fffef329';c.fill()
   }),{metalness:.27,roughness:.27})
 }
 function mural(){
  return mapped(paint(1024,768,(c,w,h)=>{
   const el=(x,y,a,b,color,angle=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,pi*2);c.fill()};
   const path=(p,fill)=>{c.fillStyle=fill;c.fill(new Path2D(p))};
   const line=(x,y,a,b,color,width)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
   };
   c.fillStyle='#dfdaca';c.fillRect(0,0,w,h);
   for(let i=0;i<540;i++){let x=rnd()*w;el(x,474+55*Math.sin(x/170)+100*rnd(),45,23,'#74807017')}
   function tree(x,y,len,dir,depth,tone){
    const xx=x+Math.sin(dir)*len,yy=y-Math.cos(dir)*len;
    line(x,y,xx,yy,tone+'b8',.6+len*.094);
    if(depth>0){
     tree(xx,yy,len*(.64+rnd()*.23),dir-.16-rnd()*.5,depth-1,tone);
     tree(xx,yy,len*(.6+rnd()*.3),dir+.11+rnd()*.65,depth-1,tone)
    }else{
     for(let i=0;i<24;i++){let a=rnd()*pi*2,l=10+rnd()*63;
      el(xx+Math.cos(a)*l,yy+Math.sin(a)*l,14,4,tone+'25',a)}
    }
   }
   tree(574,457,147,.13,4,'#8f9687');tree(290,538,180,.2,4,'#889388');
   tree(852,712,230,-.11,5,'#4c584b');tree(85,606,234,.09,5,'#54614f');
   for(const [x,y,r] of [[100,125,157],[85,348,128],[822,195,149],[977,323,132],[785,386,94],[954,15,140]]){
    for(let i=0;i<670;i++){
      const a=rnd()*pi*2,t=r*(.16+.84*rnd()),xx=Math.cos(a)*t,yy=Math.sin(a)*t;
      line(x+xx*.50,y+yy*.5,x+xx,y+yy,rnd()<.22?'#f2dfbe5e':'#44544737',.9+rnd()*1.8)
    }
   }
   c.save();
   if(city){c.translate(1024,0);c.scale(-1,1)}
   const coat=ramp(c,300,450,city?['#211914','#734a32','#413327'] :['#503020','#c97228','#8d451a']);
   // Built from successive washes to suggest the two contrasting woodland murals.
   path('M-25 799 L-19 496 Q97 470 132 377 Q145 343 192 357 L222 436 Q205 531 151 790 Z',coat);
   path('M126 386 Q40 367 25 245 Q106 261 153 353 C184 335 221 333 257 361 Q332 271 415 266 Q387 361 288 392 Q289 428 305 470 Q344 516 322 542 Q299 570 262 548 L172 489 Q125 472 126 386 Z',coat);
   path('M45 266 Q121 299 133 369 Q67 346 45 266 M278 377 Q319 307 391 284 Q339 351 278 377 Z','#39291c');
   path('M133 437 Q189 462 215 435 Q243 507 276 516 Q323 556 316 570 Q224 555 183 516 Q167 539 136 605 Q180 483 133 437 Z','#e0c3a0');
   path('M149 419 Q168 392 212 415 Q218 443 188 442 Z M265 392 L283 404 L274 426 Z M265 501 Q306 476 333 513 Q331 534 312 538 L281 522 Z','#2e2119');
   path('M130 381 Q164 349 183 373 L203 402 Q211 374 246 370 L249 428 Q208 442 193 390 Z','#3a230ebb');
   el(188,424,17,14,'#110f0d');el(193,420,4,4,'#eee8d8');el(280,403,3,3,'#eee8d8');
   if(city)for(const d of [1,-1]){
    c.save();c.translate(186+d*41,355);c.scale(d,1);
    for(const [path,width] of [['M0 5 C70 -115 188 -139 188 -321',15],['M49 -62 Q34 -120 54 -176 M113 -124 Q93 -205 131 -257 M161 -200 Q202 -210 235 -266',8]]){
     c.strokeStyle='#523721';c.lineWidth=width;c.stroke(new Path2D(path));
     c.translate(-3,-2);c.strokeStyle='#cbac805e';c.lineWidth=width*.4;c.stroke(new Path2D(path))
    }c.restore()
   }
   for(let j=0;j<600;j++){
    const x=rnd()*196,y=374+(1-x/196)*130+rnd()*172;
    line(x,y,x-5,y+6,rnd()<.42?'#f2dfbe5e':'#2714094d',1+rnd()*3);
   }
   c.restore();
   tooth(c,29);
  }))
 }
 const w=suite?7.2:city?4.5:4.29,d=suite?4.3:city?3.72:4,h=2.74;
 const l=-w*.5,r=w*.5,back=-d*.5,front=d*.5;
 const plaster=suite?0xd4b990:0xe6ddce, trim=suite?0xfff9ec:0xe8cda8;
 const bedX=suite?-1.94:-.38, windowW=city||suite?2.75:2.26, windowZ=city||suite?.12:0;
 const deck=city||suite?1.06:0;
 // Ambient occlusion, direct sun and the mullion shadows share the carpet UVs.
 const flax=mapped(paint(suite?1024:768,640,(c,W,H)=>{
   c.fillStyle=ramp(c,W,H,suite?['#a28b72','#ccac88','#b2977c']:['#867669','#b29b86','#9b8470']);c.fillRect(0,0,W,H);
   c.scale(W/w,H/d);c.translate(-l,-back);
   function pool(x,z,rx,rz,a,b){
    c.save();c.translate(x,z);c.scale(rx,rz);const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
   }
   pool(l+.22,windowZ+.32,3.55,2.4,'#fffada99','#ffdfa000');
   c.save();c.translate(l,windowZ);c.transform(1,.32,0,1,0,0);
   for(let i=-1;i<=0;i++){
    const x=deck?.075:.53,z=i*(windowW/2-.16)+.062,span=windowW/2-.284;
    for(let k=0;k<8;k++){
     const a=k*.015;c.fillStyle=suite?'#ffde9e08':'#ffe7b111';c.fillRect(x-a,z-a,2.87-x+a*2,span+a*2)
    }
   }c.restore();
   function contact(x,z,sx,sz,t=0){
     c.save();c.translate(x,z);c.rotate(t);
     for(let k=0;k<18;k++){
      const a=k*.021;c.fillStyle='#2c140909';c.beginPath();
      c.roundRect(-sx/2-a,-sz/2-a,sx+a*2,sz+a*2,.03+a);c.fill()
     }c.restore()
   }
   contact(bedX,back+(suite?1.36:1.16),1.85,2.04);
   for(const s of [-1,1])contact(bedX+s*1.27,back+.35,.36,.38);
   if(suite){
    contact(.542,-.145,1.27,.64,-pi*.42);contact(2.874,.105,1.65,.64,pi*.48);
    contact(1.684,back+.32,2.09,.55);contact(-.165,front-.18,.21,.46);
    pool(1.67,.16,.89,1.07,'#3b1a09a6','#38140700');
    for(let i of [-1,1])pool(1.684+i*1.46,back+.24,.69,1.03,'#ffcb71be','#ffe69400')
   }else{
    contact(r-.42,back+1.79,.62,1.0);contact(r-.52,back+.23,.92,.4);
    pool(r-.61,back+.77,.45,.46,'#371703e8','#38140700')
   }
   c.translate(0,back);c.fillStyle=ramp(c,0,.4,['#3713039c','#28160620','#2e120300']);
   c.fillRect(l,0,w,.45);tooth(c,32)
 }));
 box(room,walnut,-deck*.5,-.172,0,w+deck+.23,.27,d+.21,.044);
 box(room,brass,-deck*.5,-.105,0,w+deck+.24,.024,d+.22);
 box(room,flax,0,-.021,0,w,.05,d);
 box(room,plaster,0,h/2,back-.08,w+.18,h,.16);
 box(room,trim,0,h,back-.07,w+.22,.068,.23,.012);
 box(room,trim,0,.074,back,w,.14,.08);
 box(room,brass,0,.151,back+.026,w,.014,.026);
 const wash=shade([[0,'#ffecaca6'],[.12,'#ffc98047'],[1,'#ffcb8800']],false);
 const recess=shade([[0,'#30190882'],[.3,'#42200e44'],[1,'#50351900']],false);
 decal(room,recess,0,.556,back+.015,w,1.1,'back').rotation.z=pi;
 decal(room,suite?wash:recess,0,h-.23,back+.017,w,.45,'back');
 box(room,trim,0,h-.059,back+.026,w,.05,.083,.01);
 box(room,trim,r,.115,0,.14,.23,d+.05);
 box(room,plaster,r,1.01,back+.27,.14,2.0,.56);
 box(room,trim,r,2.03,back+.27,.168,.06,.58);
 decal(room,edge,0,.012,back+.22,w,.42);
 decal(room,edge,l+.21,.013,0,d,.42).rotation.z=pi/2;
 if(!suite){
   decal(room,mural(),bedX,1.394,back+.009,3.37,2.59,'back');
 }else{
   box(room,trim,bedX,1.99,back+.02,2.89,.8,.08);
   decal(room,ribs,bedX,1.99,back+.066,2.79,.705,'back');
   box(room,ivory,bedX,.72,back+.123,2.9,1.28,.21,.038);
   box(room,trim,bedX,1.39,back+.125,2.98,.072,.272,.017);
   const tuft=mapped(paint(640,256,(c,W,H)=>{
    c.fillStyle=ramp(c,0,H,['#f5f0e7','#f9f2e7','#d6c6b7']);c.fillRect(0,0,W,H);
    for(let i=-5;i<=5;i++)for(let j=0;j<3;j++){
     const x=W/2+i*.241*W/2.9,y=(1.36-1.263+j*.205)*H/1.28;
     const g=c.createRadialGradient(x,y,0,x,y,32);g.addColorStop(0,'#55422579');g.addColorStop(.4,'#61503925');g.addColorStop(1,'#5b411900');
     c.fillStyle=g;c.fillRect(x-32,y-32,64,64)
    }
   }));
   decal(room,tuft,bedX,.72,back+.231,2.88,1.26,'back');
   for(let i=-5;i<=5;i++)for(let j=0;j<3;j++)
    ball(room,0xb7a692,bedX+i*.241,1.263-j*.205,back+.233,.021);
 }
 // Balcony, low iron rails and French window on the left.
 const win=group(room,l,0,windowZ,pi/2);
 for(const sign of [-1,1]){
  const n=d*.5-windowW/2-sign*windowZ;
  box(win,plaster,sign*(windowW/2+n/2),h*.5,-.06,n+.045,h,.13);
 }
 box(win,trim,-windowZ,h-.12,-.06,d+.18,.305,.15);
 box(win,trim,-windowZ,h,-.052,d+.18,.075,.22,.018);
 const low=deck?.04:.7;
 if(!deck)box(win,plaster,0,low/2,-.08,windowW,low,.17);
 box(win,trim,0,low,-.024,windowW,.058,.23);
 if(deck){
   const balcony=group(room,l-.52,0,0);
   for(let i=0;i<8;i++)box(balcony,0x966d50,-.455+.124*i,-.023,0,.12,.064,d);
   for(let j=0;j<23;j++){
    const z=-d*.5+j*d/22;
    post(balcony,ink,-.49,.518,z,.014,1.02);
   }
   for(let y of [.13,1.03])box(balcony,ink,-.49,y,0,.038,.046,d+.06);
   for(let j=0;j<2;j++){
    const z=j?d*.5:-d*.5;
    for(let i=0;i<7;i++)post(balcony,ink,-.49+i*.154,.519,z,.014,1.02);
    box(balcony,ink,-.03,1.03,z,.973,.046,.054)
   }
 }
 const glass=new T.MeshStandardMaterial({map:gradient([[0,"#9cb9ce"],[.46,"#fff7dd"],[.57,"#e8e2c6"],[.78,"#8a9584"],[1,"#e3ceac"]]),color:0xffffff,opacity:.66,transparent:true,depthWrite:false,roughness:.19,metalness:.25,side:T.DoubleSide});
 decal(win,glass,0,(low+2.49)/2,-.045,windowW,2.49-low,'back');
 for(let i=-1;i<=1;i++)box(win,suite?blue:0x938169,i*windowW/2,1.27,-.015,.043,2.5,.071);
 post(win,brass,0,2.44,.152,.025,windowW+.31).rotation.z=pi/2;
 function drape(cx,z,width,cloth,folds,tie,hh){
  const g=new T.PlaneGeometry(width,hh,folds*10,18),v=g.attributes.position;
  for(let i=0;i<v.count;i++){
   let x=v.getX(i),y=v.getY(i),f=y/hh+.5;
   let t=1-(tie?.61:0)*Math.pow(Math.sin(f*pi),4);
   v.setXYZ(i,x*t+Math.sign(cx)*(1-t)*.24,y+.025*Math.cos(x*13)*Math.pow(1-f,12),t*(.048*Math.sin(x*2*pi*folds/width)+.016*Math.sin(x*12+f)))
  }g.computeVertexNormals();add(win,g,cloth,cx,2.45-hh/2,z)
 }
 const gauze=new T.MeshStandardMaterial({emissive:0xffedd7,emissiveIntensity:.39,color:0xffefd7,transparent:true,opacity:.58,side:T.DoubleSide,roughness:1,depthWrite:false});
 drape(0,.046,windowW,gauze,17,false,2.36);
 const velvet=mapped(paint(256,512,(c,W,H)=>{
   c.fillStyle=suite?'#172641':city?'#c28f69':'#b09a80';c.fillRect(0,0,W,H);
   if(!suite&&!city){c.fillStyle='#504637';c.fillRect(0,365,W,147)}
   for(let j=0;j<5;j++){
    c.save();c.translate(j*W/5,0);
    c.fillStyle=ramp(c,W/5,0,['#120d067a','#27180515','#ffeab440','#3e271223','#120d067a']);c.fillRect(0,0,W/5,H);c.restore();
   }tooth(c,13)
 }),{side:T.DoubleSide});
 for(const sign of [-1,1]){
  const x=sign*(windowW*.5-.24);
  drape(x,.19,.635,velvet,5,suite,2.417);
  ball(win,brass,sign*(windowW/2+.18),2.44,.152,.04);
  for(let n=-2;n<=2;n++)post(win,brass,x+n*.12,2.438,.15,.035,.015).rotation.z=pi/2;
  if(suite)box(win,brass,x+sign*.15,1.246,.221,.28,.081,.11,.015);
 }
 if(!deck){
  box(win,ivory,0,.314,.14,1.22,.53,.23,.04);
  for(let i=0;i<5;i++)box(win,0xaa9b88,0,.438+i*.023,.258,1.073,.008,.01);
 }
 for(let s of [-1,1]){
  const xx=s*.5*windowW;
  box(win,trim,xx,1.25,0,.058,2.497,.074);
  box(win,brass,s*.043,1.267,.046,.026,.13,.025);
  box(win,brass,s*.08,1.29,.073,.118,.026,.024)
 }
 function bouquet(p,x,y,z,height=.34){
   const b=group(p,x,y,z),k=height/.34;
   b.scale.setScalar(k);
   post(b,0x899e8b,0,.074,0,.07,.15,.043);
   post(b,brass,0,.15,0,.075,.009);
   for(let i=0;i<11;i++){
    const t=i*2.39;let rad=.058+rnd()*.086;
    const a=group(b,0,.134,0,t);
    post(a,0x425831,.5*rad,.071,0,.0027,.167).rotation.z=-.66;
    ball(a,i%2?0x758253:0x475837,rad,.209,0,.106,.019,.042).rotation.z=.28;
    if(i%3)ball(a,[0xa95645,0xf5bd82,0x912837,0xf9eadc][i%4],rad,.264+.06*rnd(),0,.054,.047,.045);
   }
 }
 // The room's white bedding includes a dropped cover, turned edge, two towels and fit-specific cushions.
 const floral=suite&&botanical();
 const bed=group(room,bedX,0,back+(suite?.27:.098));
 const wide=suite?1.98:1.885;
 shadow(bed,0,1.05,3.15,3.21,.018);
 box(bed,walnut,0,.056,1.026,wide-.126,.095,1.984,.024);
 box(bed,suite?0x928779:0x988470,0,.188,1.031,wide,.301,2.053,.066);
 box(bed,0xf1ebe2,0,.409,1.02,wide+.031,.213,2.04,.082);
 if(index===0){
  for(const s of [-1,1])box(bed,linen,s*wide*.256,.534,1.216,wide*.51,.091,1.771,.04,.031);
 }else box(bed,linen,0,.528,1.196,wide+.077,.117,1.816,.052,.022);
 box(bed,0xe3dbce,0,.603,.678,wide+.038,.041,.404,.017);
 box(bed,linen,0,.641,.68,wide+.097,.075,.38,.034,.018);
 for(const sign of [-1,1]){
  const p=box(bed,linen,sign*.453,.836,.231,.813,.573,.21,.093,.092);p.rotation.x=-.35;p.rotation.z=sign*.028;
  if(suite){
   const bolster=box(bed,floral,sign*.55,.828,.36,.584,.478,.176,.075,.037);
   bolster.rotation.x=-.24;bolster.rotation.z=sign*.05;
   const pillow=box(bed,ribs,sign*.246,.798,.532,.455,.379,.189,.087,.052);
   pillow.rotation.x=-.25;pillow.rotation.z=sign*.081
  }
  box(bed,linen,sign*(wide*.5+.002),.449,1.444,.065,.285,1.231,.025,.008);
  const x=sign*.48;
  shadow(bed,x,.383,.988,.53,.598);
  box(bed,0xdacdbb,sign*(wide*.5+.034),.336,1.444,.006,.012,1.208);
  const stack=group(bed,x,suite?.659:.602,1.7,-.02*sign);
  shadow(stack,0,0,.76,.61,.013);
  box(stack,0xe9e5e0,0,.058,0,.505,.102,.382,.048,.019);
  box(stack,linen,.016,.144,-.055,.401,.074,.251,.037,.015);
  box(stack,0xe1d7c7,0,.088,.19,.427,.008,.003);
  for(let k of [-1,1])box(stack,0xd3c5b2,k*.122+.016,.193,-.055,.009,.006,.215)
 }
 if(suite){
  box(bed,lines,0,.631,1.743,wide+.09,.051,.747,.018,.012);
  for(const s of [-1,1])box(bed,lines,s*(wide*.5+.044),.446,1.74,.043,.382,.74,.016);
  box(bed,ribs,0,.454,2.107,wide+.1,.353,.054,.023)
 }
 if(!suite){
  const n=city?1:2;
  for(let i=0;i<n;i++){
   const span=(wide+.067)/n,xx=(i-(n-1)*.5)*span;
   const g=new T.PlaneGeometry(span,.247,44,5),attr=g.attributes.position;
   for(let j=0;j<attr.count;j++){
    const x=attr.getX(j),y=attr.getY(j),a=.5-y/.247;
    const wave=Math.sin(x*29)+.54*Math.sin(x*53+i);
    attr.setXYZ(j,x,y+a*.012*wave,.023*Math.sin(pi*a)+.014*a*wave)
   }
   g.computeVertexNormals();add(bed,g,linen,xx,.454,2.105);
  }
 }
 function sconce(p,x,y,z){
  decal(p,warmth,x,y,z+.014,1.14,1.06,'back');
  ball(p,brass,x,y-.09,z+.039,.066,.079,.031);
  post(p,brass,x,y-.09,z+.115,.019,.181).rotation.x=pi*.5;
  post(p,brass,x,y-.036,z+.197,.015,.11);
  post(p,amber,x,y+.066,z+.197,.122,.122,.058,26);
  post(p,brass,x,y+.13,z+.197,.124,.011,.124,25);
  post(p,amber,x,y+.139,z+.197,.113,.012,.113,24);
  ball(p,amber,x,y+.15,z+.197,.048,.03,.048);
  decal(p,warmth,x,y+.169,z+.251,.535,.447,'back').renderOrder=3;
  decal(p,warmth,x,y+.17,z+.009,.87,1.08,'back')
 }
 for(const s of [-1,1]){
  const x=bedX+s*(wide*.5+.29);
  const nt=group(room,x,0,back+(suite?.423:.33));
  shadow(nt,0,.03,.87,.82,.018);
  box(nt,suite?ivory:oak,0,.551,0,.47,.081,.485,.033);
  for(let n of [-1,1])box(nt,suite?ivory:oak,n*.213,.294,0,.045,.528,.471,.014);
  box(nt,suite?ivory:oak,0,.237,0,.426,.046,.452);
  box(nt,suite?ivory:mahogany,0,.385,-.197,.434,.297,.044);
  if(suite){
   sconce(room,x,1.95,back+.069);
   box(nt,ivory,0,.41,.026,.412,.172,.41,.012);
   ball(nt,brass,0,.41,.239,.022)
  }else{
   box(nt,brass,0,.768,-.302,.184,.078,.018);
   for(let i=-1;i<2;i++)box(nt,0xe3dbc7,i*.05,.769,-.288,.031,.042,.012);
   post(nt,0x7d9ca5,.05,.704,0,.041,.218);
   post(nt,0xc0e1e8,.05,.827,0,.019,.058,.04);
   post(nt,blue,.05,.861,0,.02,.018);
   box(nt,ink,-.074,.607,.076,.059,.022,.187,.007).rotation.y=-.088
  }
 }
 function coffee(p,x,y,z){
   box(p,ink,x,y+.141,z,.208,.282,.258,.048);
   box(p,silver,x,y+.156,z+.13,.118,.181,.019,.007);
   post(p,ink,x,y+.238,z+.149,.026,.058);
   post(p,0xf7eed9,x,y+.108,z+.158,.046,.083,.031);
   for(const s of [1,2]){
    post(p,ivory,x-s*.168,y+.015,z+.063,.076,.018);
    post(p,ivory,x-s*.168,y+.072,z+.063,.045,.096,.033);
    post(p,mahogany,x-s*.168,y+.122,z+.063,.037,.005)
   }
 }
 if(!suite){
  const desk=group(room,r-.51,0,back+.046);
  shadow(desk,0,.362,1.35,1.109,.021);
  box(desk,brass,0,1.576,.021,.923,1.515,.044);
  decal(desk,reflection(false),0,1.576,.046,.895,1.49,'back');
  box(desk,oak,0,.776,.24,.934,.131,.483,.024);
  box(desk,walnut,0,.849,.245,.945,.028,.505,.012);
  for(const s of [-1,1])box(desk,walnut,s*.436,.392,.244,.034,.745,.424);
  coffee(desk,.254,.869,.186);
  const chair=group(desk,-.102,0,.707,-.16);
  shadow(chair,0,0,.83,.76,.026);
  for(const s of [-1,1])for(const u of [-1,1]){
   const leg=post(chair,wood,s*.155,.218,u*.161,.023,.438,.016);
   leg.rotation.x=-u*.157;leg.rotation.z=.16*s
  }
  box(chair,0x4d565f,0,.47,0,.485,.099,.465,.046,.022);
  box(chair,0x48515a,0,.646,.211,.49,.375,.104,.047,.015).rotation.x=.103;
  decal(room,edge,0,.024,back+.17,w,.315);
  const bench=group(room,r-.39,0,back+1.785);
  box(bench,oak,0,.227,0,.636,.446,1.023,.014);
  box(bench,walnut,0,.457,0,.653,.031,1.055);
  shadow(bench,0,0,1.114,1.649,.019);
  ball(bench,brass,-.317,.341,0,.028);
  const guestbook=group(bench,0,.474,0,-.32);
  box(guestbook,0x233d34,0,.012,0,.246,.024,.319,.006);
  box(guestbook,0xffefd6,0,.022,0,.236,.009,.311);
  box(guestbook,0x294638,0,.029,0,.246,.005,.318);
  box(guestbook,brass,0,.032,0,.116,.003,.013);
  box(guestbook,brass,-.1,.033,0,.006,.003,.316);
  ball(guestbook,brass,0,.032,-.055,.019,.004,.019);
  // A concealed warm strip under the cornice above the headboard.
  box(room,amber,bedX,2.638,back+.052,2.69,.019,.016);
  decal(room,wash,bedX,2.43,back+.051,2.77,.41,'back');
  // pair of reading lights along the mirror
  for(const s of [-1,1]){
    decal(desk,warmth,s*.386,2.08,.121,.46,.618,'back').renderOrder=3;
    decal(desk,warmth,s*.365,2.197,.058,.565,.591,'back');
    post(desk,amber,s*.386,2.086,.092,.032,.272);
    post(desk,brass,s*.386,1.927,.092,.042,.055)
  }
 }else{
  // Resting area opens to the bedroom under a balustraded arch.
  const part=group(room,-.165,0,0);
  for(const z of [back+.284,front-.18]){
   box(part,0xdbbd98,0,1.25,z,.175,2.5,.436);
   box(part,trim,0,.098,z,.219,.193,.49);
   box(part,trim,0,2.355,z,.251,.119,.496)
  }
  const shape=new T.Shape();
  const a=back+.469,b=front-.38;
  shape.moveTo(a,2.33);shape.quadraticCurveTo(a+.08,2.556,a+.37,2.556);
  shape.lineTo(b-.37,2.556);shape.quadraticCurveTo(b-.08,2.556,b,2.33);
  shape.lineTo(b,h);shape.lineTo(a,h);shape.closePath();
  const arch=new T.ExtrudeGeometry(shape,{depth:.168,bevelEnabled:false});
  add(part,arch,trim,.084,0,0).rotation.y=-pi/2;
  const area=group(room,1.684,0,back+.015);
  box(area,trim,0,1.585,.009,2.633,1.713,.059);
  box(area,plaster,0,1.585,.021,2.545,1.627,.053);
  const glowPanel=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,
   map:paint(512,320,(c,w,h)=>{
    for(let i=0;i<34;i++){
     const a=i*2;c.fillStyle='#ffd7860d';c.beginPath();c.roundRect(86-a,65-a,w-2*(86-a),h-2*(65-a),a*.8);c.fill()
    }
   })});
  decal(area,glowPanel,0,1.544,.054,2.4,1.536,'back');
  for(let sign of [-1,1]){
   box(area,amber,sign*.784,1.544,.066,.048,.855,.015);
   box(area,amber,0,1.544+sign*.445,.066,1.54,.047,.015)
  }
  box(area,ink,0,1.544,.073,1.611,.93,.063,.029);
  decal(area,reflection(true),0,1.55,.106,1.55,.869,'back');
  box(area,ivory,0,.362,.336,2.11,.696,.568,.032);
  box(area,trim,0,.72,.339,2.206,.062,.589,.016);
  shadow(area,0,.439,2.882,1.225,.015);
  for(const i of [-1,0,1]){
   box(area,trim,.677*i,.389,.639,.645,.511,.03,.013);
   ball(area,brass,.677*i,.443,.667,.027)
  }
  sconce(area,-1.463,1.851,.035);sconce(area,1.463,1.851,.035);
  coffee(area,.774,.76,.312);
  function seat(x,z,dir,span){
   const s=group(room,x,0,z,dir);
   shadow(s,0,0,span*1.65,1.359,.015);
   box(s,walnut,0,.119,0,span-.13,.116,.621);
   for(let u of [-1,1])for(let t of [-1,1])post(s,walnut,u*(span*.5-.101),.05,t*.282,.042,.095,.032,8);
   box(s,ribs,0,.257,0,span,.32,.747,.085);
   box(s,ribs,0,.606,-.29,span,.76,.224,.103,.015).rotation.x=-.133;
   box(s,ribs,0,.456,.085,span-.18,.147,.556,.071,.032);
   for(let k of [-1,1]){
    box(s,lines,k*(span*.5-.093),.596,.034,.181,.355,.76,.081);
    box(s,ivory,k*span*.168,.724,-.079,.311,.322,.124,.056,.046).rotation.z=.058*k;
   }
  }
  seat(.542,-.145,pi*.42,1.365);
  seat(2.874,.105,-pi*.48,1.744);
  const table=group(room,1.665,0,.126,.05);
  shadow(table,0,0,1.323,1.849,.014);
  box(table,ivory,0,.429,0,.755,.093,1.176,.035);
  for(let x of [-1,1])for(let z of [-1,1])post(table,trim,x*.305,.199,z*.501,.046,.398,.028);
  shadow(table,0,0,.48,.48,.48);
  bouquet(table,0,.474,0,.382);
  box(table,0x8c6956,0,.506,.36,.25,.056,.22,.018).rotation.y=.14
 }
 // Bake transforms once and share each opaque surface across fixtures.
 // The transparent passes stay separate to keep their depth order as the camera moves.
 room.updateMatrixWorld(true);
 const batches=new Map(),layers=[];
 const palette=new Set(mats.values());
 const tinted=new T.MeshStandardMaterial({roughness:.82,vertexColors:true});
 room.traverse(mesh=>{
  if(!mesh.isMesh)return;
  if(mesh.material.transparent){layers.push(mesh);return}
  const key=palette.has(mesh.material)?tinted:mesh.material;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(mesh)
 });
 const baked=new T.Group();baked.name=room.name;
 for(const [surface,list] of batches){
  let count=0,size=0;
  for(const m of list){
   const g=m.geometry;count+=g.attributes.position.count;size+=g.index?.count??g.attributes.position.count
  }
  const pos=new Float32Array(count*3),norm=new Float32Array(count*3),uv=new Float32Array(count*2);
  const colors=surface===tinted?new Float32Array(count*3):null;
  const idx=count<=65535?new Uint16Array(size):new Uint32Array(size);
  const point=new T.Vector3(),normalMatrix=new T.Matrix3();
  let offset=0,next=0;
  for(const m of list){
   const g=m.geometry,attr=g.attributes,ct=attr.position.count;
   normalMatrix.getNormalMatrix(m.matrixWorld);
   for(let i=0;i<ct;i++){
    const write=3*(offset+i);
    point.fromBufferAttribute(attr.position,i).applyMatrix4(m.matrixWorld).toArray(pos,write);
    point.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normalMatrix).toArray(norm,write);
    if(colors)m.material.color.toArray(colors,write)
   }
   if(attr.uv)uv.set(attr.uv.array,offset*2);
   const inds=g.index?.array;
   for(let i=0;i<(inds?.length??ct);i++)idx[next++]=offset+(inds?inds[i]:i);
   offset+=ct
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.BufferAttribute(pos,3));
  out.setAttribute('normal',new T.BufferAttribute(norm,3));
  out.setAttribute('uv',new T.BufferAttribute(uv,2));
  if(colors)out.setAttribute('color',new T.BufferAttribute(colors,3));
  out.setIndex(new T.BufferAttribute(idx,1));
  add(baked,out,surface)
 }
 for(const layer of layers)baked.attach(layer);
 // Light positions stay in room coordinates even after the geometry is batched.
 baked.userData.lighting={window:l,lamps:suite?
  [bedX-1.28,bedX+1.28,.221,3.147].map((x,i)=>[x,i<2?2.08:1.98,back+.48,1.05]):
  [[bedX-.78,2.447,back+.47,1],[bedX+.78,2.447,back+.47,1],
   [r-.896,2.077,back+.38,.55],[r-.124,2.077,back+.38,.55]]};
 baked.userData.detail=[
  new T.Vector3(bedX,1.14,back+1.14),
  suite?new T.Vector3(1.71,1.02,-.16):new T.Vector3(r-.56,1.19,back+.74)
 ];
 baked.userData.gauze=gauze;
 return baked
}
