// The horizon is painted just once for each time of day. All distances in this
// view are atmospheric. The hotel itself is rendered separately in world space.
export function paintSky(canvas, mode=1) {
  const c=canvas.getContext('2d'), W=2000,H=1000,day=mode===0,night=mode===2;
  const tone=(morning,sunset,evening)=>day?morning:night?evening:sunset;
  const {sin,cos,abs,min,max,pow,sqrt,PI}=Math;
  const clamp=x=>max(0,min(1,x)), lerp=(a,b,t)=>a+(b-a)*t;
  let seed=68;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const table=new Float32Array(65536);
  for(let i=0;i<65536;i++) table[i]=rand();
  const smooth=t=>t*t*(3-2*t);
  function n(x,y){
    x+=256;y+=256;
    const i=x|0,j=y|0,a=(j&255)<<8,b=((j+1)&255)<<8,k=i&255,l=(i+1)&255;
    const u=smooth(x-i),v=smooth(y-j);
    return lerp(lerp(table[a+k],table[a+l],u),lerp(table[b+k],table[b+l],u),v);
  }
  function grad(g,colors){
    for(let i=0;i<colors.length;i+=2)g.addColorStop(colors[i],colors[i+1]);
    return g;
  }
  const vertical=(y,h,col)=>grad(c.createLinearGradient(0,y,0,h),col);
  function glow(x,y,w,h,colors){
    c.save();c.translate(x,y);c.scale(w,h);
    c.fillStyle=grad(c.createRadialGradient(0,0,0,0,0,1),colors);
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function disk(x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  c.save();
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  c.fillStyle=vertical(0,580,tone(
    [0,'#477fa7',.38,'#8dc0d4',.66,'#eed0ac',.83,'#ffdea8',1,'#e1d4bb'],
    [0,'#515473',.24,'#9b7892',.46,'#dc91a0',.65,'#feaf83',.82,'#ffc177',1,'#e89270'],
    [0,'#07142e',.31,'#132753',.64,'#294274',.88,'#616992',1,'#917993']));
  c.fillRect(0,0,W,H);
  const sx=1470,sy=440;
  if(night){
    seed=8734;
    for(let j=0;j<620;j++){
      const x=rand()*W,y=rand()*460,r=pow(rand(),5);
      c.globalAlpha=(.2+.67*rand())*clamp((482-y)/280);
      c.fillStyle='#fffbec';c.fillRect(x,y,.76+r*1.36,.76+r*1.36);
      if(r>.9) disk(x+1,y+1,3.8,'#aacbff2c');
    }
    c.globalAlpha=1;
  }
  glow(sx,sy,1070,590,tone(
    [0,'#fffadaec',.32,'#fff4d886',.68,'#ffe7c42b',1,'#fff6d800'],
    [0,'#ffe693fe',.28,'#ffca73b0',.6,'#ffb8794e',1,'#ffc28a00'],
    [0,'#809bddd9',.48,'#7190c54d',1,'#7190c500']));

  // Anisotropic density field. The bottom edges of the cirrus catch warm light.
  const tw=656,th=172;
  const sheet=(canvas.ownerDocument||document).createElement('canvas');
  sheet.width=tw;sheet.height=th;
  const d=sheet.getContext('2d'),img=d.createImageData(tw,th),pixels=img.data;
  const field=new Float32Array(tw*(th+2));
  for(let j=0;j<th+2;j++){
    const v=j/th;
    for(let i=0;i<tw;i++){
      const u=i/tw;
      const wy=n(u*5+4,v*4+77);
      const x=u*5.7+.66*wy;
      const y=v*14.2+wy*.61+1.8*(u-.7)*(u-.7)+.095*sin(2*PI*u);
      const a=.43*n(x+7,y)+.26*n(x*2.7+35,y*2.6)+.165*n(x*5.7,y*5.6+7)+.091*n(x*13.8,y*11.1)+.054*n(x*30.6+19,y*22);
      const scattered=n(x*1.2,y*.22+36);
      field[j*tw+i]=clamp((a+scattered*.17-.548)*3.55);
    }
  }
  const dark=tone([147,162,183],[136,96,125],[48,55,94]),light=tone([255,246,217],[255,198,150],[135,149,193]);
  for(let j=0;j<th;j++)for(let i=0;i<tw;i++){
    const k=j*tw+i,opacity=field[k],h= j/th;
    const edge=clamp(.05+.72*(1-opacity)+1.4*(opacity-field[k+tw+tw])+.45*h);
    for(let a=0;a<3;a++)pixels[k*4+a]=lerp(dark[a],light[a],edge);
    pixels[k*4+3]=opacity*(night?85:121)*(.7+.3*sin(16*h))*clamp(7*(1-h));
  }
  d.putImageData(img,0,0);c.drawImage(sheet,0,0,W,526);
  sheet.width=sheet.height=1;
  glow(sx,sy,551,237,night?
    [0,'#dbedff95',.18,'#c4deff43',.49,'#b4d7ff13',1,'#a2c2ff00']:
    [0,'#fffedfef',.22,'#fff8b773',.6,'#ffce8524',1,'#fff7d000']);
  glow(sx,sy,107,107,night?
    [0,'#ffffffaa',.28,'#d7eaff56',.69,'#86cbff10',1,'#c1deff00']:
    [0,'#fffefdff',.24,'#fffad399',.51,'#fff4a944',1,'#fff5b900']);
  disk(sx,sy,night?17:23,night?'#f4fcff':'#fffde3');
  if(!night)glow(sx,sy+11,410,7,[0,'#fff8dc75',.47,'#fff9c22e',1,'#fff3c000']);

  const ridges=tone(
    ['#adafa9','#849fa0','#6c9395','#527f81','#376660','#22504a','#1a3935','#122e2b'],
    ['#c17876','#9e646b','#785666','#58495a','#393a47','#242f36','#172826','#0e201f'],
    ['#515882','#3a496f','#28395b','#1c2f4a','#122440','#101c31','#091728','#07111f']);
  const haze=tone('#f9efce','#ffc07c','#8c9ede'),fog=tone('#fce9c9','#fac496','#777ea8');
  function ridge(i){
    const y0=[471,497,535,581,618,680,749,835][i],scale=[21,28,34,41,52,54,67,86][i];
    const row=new Float32Array(W+2);
    const y=i*34.7;
    for(let x=0;x<=W;x++){
      const f=x/(398+34*i),v=x/W;
      const profiles=sin(9.6*v+i*1.93)*.56+sin(17.2*v+i*1.31)*.17;
      const jagged=(n(2.4*f,y)-.5)*.8+(n(5*f,y+4)-.5)*.35+(n(12*f,y+2)-.5)*.15+(n(39*f,y)-.5)*.1;
      const valley=i===0?32-49*clamp(abs(x-sx)/520):0;
      const crest=pow(i/7,2)*(4*rand()+13*n(101*f,y)+5*n(230*f,y));
      row[x]=y0+scale*(profiles+jagged)+valley-crest;
    }
    c.beginPath();c.moveTo(0,H);
    for(let x=0;x<=W;x+=i<3?2:1)c.lineTo(x,row[x]);
    c.lineTo(W,H);c.closePath();
    c.fillStyle=ridges[i];c.fill();
    c.save();c.clip();
    c.fillStyle=vertical(y0-scale*.64,y0+scale*1.9,[0,fog+'00',1,fog+(i<4?'6c':i===4?'3d':'13')]);
    c.fillRect(0,y0-150,W,H);
    if(i<6) glow(sx,sy,760,265,[0,haze+'e8',.5,haze+'63',1,haze+'00']);
    c.restore();
    return row;
  }

  // At this distance the neighbourhoods read as small bands of terracotta,
  // punctuated by church towers and trails of windows following the folds.
  function town(row,i){
    const size=.68+.33*(i-2);
    const tints=tone(['#9ca198','#bfc1b2','#dee0c6'],['#b98678','#edb693','#e4bcaa'],['#4a5578','#626586','#636a8e']);
    const roof=tone('#996753','#a36761','#384261');
    const lights=tone('#fff4ca','#ffdf9a','#ffce71');
    const density=i===2?14:i===3?17:13;
    for(let block=0;block<density;block++){
      const start=rand()*1950-40,span=32+rand()*172;
      const dy=rand()*39,amount=4+rand()*11;
      for(let j=0;j<amount;j++){
        const f=j/amount,xx=start+span*f;
        if(xx<0||xx>=W) continue;
        const yy=row[xx|0]+dy+2.6*sin(8*f)+3.3*rand()+6;
        const width=(2.7+6.6*rand())*size,h=(2.1+4*rand())*size;
        c.globalAlpha=.41+.28*rand();
        c.fillStyle=tints[(rand()*tints.length)|0];c.fillRect(xx,yy-h,width,h);
        c.fillStyle=ridges[i];c.fillRect(xx+width*.69,yy-h,width*.32,h);
        c.fillStyle=roof;c.fillRect(xx-.35,yy-h-.52,width+.7,.88);
        const lit=rand()<tone(.09,.47,.71);
        if(lit){
          c.globalAlpha=.72+.27*rand();
          const lx=xx+width*.33,ly=yy-h*.7;
          disk(lx,ly,3.4*size,lights+'29');
          c.fillStyle=lights;c.fillRect(lx,ly,1.34*size,1.13*size);
          if(width>6)c.fillRect(lx+2.3*size,ly,size,1.16*size);
        }
      }
    }
    c.globalAlpha=1;
    if(!day)for(let band=0;band<3;band++){
      const start=rand()*1480;
      for(let j=0;j<54;j++){
        const x=start+j*8, y=row[x|0]+13+band*14+4*sin(j*.26+band*1.8);
        if(rand()<.24)continue;
        disk(x,y,2.1*size,'#ffcb7433');disk(x,y,.72*size,rand()<.26?'#fff4d1':'#ffd385');
      }
    }
  }
  seed=73308;
  for(let i=0;i<8;i++){
    const row=ridge(i);
    if(i>=2&&i<=4)town(row,i);
    if(i<5){
      const base=[500,538,593,644,711][i];
      c.fillStyle=vertical(base-60,base+72,[0,fog+'00',.53,fog+(i>=3?'21':'35'),1,fog+'00']);
      c.fillRect(0,base-60,W,133);
    }
  }
  if(!night){
    c.strokeStyle=day?'#4b6269b0':'#584154b0';
    c.lineWidth=1.38;c.lineCap='round';
    for(const [x,y,w] of [[1201,364,8],[1231,357,6],[1261,332,5],[1248,378,4.2],[1326,349,3.6]]){
      c.beginPath();c.moveTo(x-w,y-w*.24);c.quadraticCurveTo(x-w*.27,y-w*.21,x,y+w*.28);
      c.quadraticCurveTo(x+w*.21,y-w*.33,x+w,y-w*.56);c.stroke();
    }
  }
  c.restore();
}
