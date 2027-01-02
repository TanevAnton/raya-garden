import {home,clamp} from './scene.js';
export const frames=['H01','R24','R27'];
export const anchors=[.42,.70,.65];
// Keys use turns measured continuously in radians. The final pose matches
// a photographed feature, including the offset of that feature in the frame.
const entrance=[5.72,-.213,21,-4.38,7.97,8.76,12.77,-.563];
const terrace=[3.53,-.01,21.5,-30.06,1.66,-20.8,9.53,.69];
const gazebo=[3.12,-.05,9.14,-39.2,2.29,-36.27,6.45,1.01];
const path=[
 [0,home],
 [.135,[3.55,.395,113,-7,4.48,-7.2,104,.34]],
 [.27,[4.89,.522,93,-4,4.88,1.5,81,0]],
 [.406,[5.89,.32,66,2.9,6.6,6.2,52,.35]],
 [.514,[5.958,.157,37,-1.23,6.8,7.5,30,.05]],
 [.58,[5.856,.1,26.4,-3.45,7.02,8.34,19.36,-.29]],
 [.632,[5.746,-.162,22.85,-4.31,7.89,8.66,14.31,-.55]],
 [.81,entrance],[1.045,entrance],
 [1.198,[5.51,.068,37,-4.4,6.33,7.9,29,-.25]],
 [1.302,[4.997,.642,84,-13,4.94,-4.1,74,.13]],
 [1.437,[3.831,.455,63,-22,4.37,-16,61,.19]],
 [1.54,[3.51,.32,36,-26.91,3.98,-18.95,29,.49]],
 [1.603,[3.507,.26,28,-29,3.51,-20.2,15,.53]],
 [1.69,[3.515,.025,23.2,-29.95,1.93,-20.76,10.06,.65]],
 [1.845,terrace],[2.058,terrace],
 [2.17,[3.499,.28,29,-28.9,3.46,-20.26,14.7,.58]],
 [2.24,[3.38,.543,47,-25.72,4.39,-22.55,32,.26]],
 [2.375,[2.805,.417,48,-27,3.18,-28.24,34.4,0]],
 [2.505,[2.683,.367,29.24,-33.5,2.69,-33.4,24.3,.33]],
 [2.617,[2.834,.238,15,-38.16,2.62,-35.91,11.2,.75]],
 [2.685,[3.074,.007,10.66,-39.13,2.29,-36.25,7.07,.965]],
 [2.844,gazebo],[3,gazebo]
];
// Shape-preserving Hermite tangents prevent overshoot at corners and stops.
function slope(i,k){
 const [p0,a]=path[i-1],[p1,b]=path[i],[p2,c]=path[i+1];
 const u=(b[k]-a[k])/(p1-p0),v=(c[k]-b[k])/(p2-p1);
 return u*v<=0?0:2*u*v/(u+v)
}
const m=path.map(([,a],i)=>a.map((_,k)=>!i||i===path.length-1?0:slope(i,k)));
export function smooth(a,b,p){
 const t=clamp((p-a)/(b-a),0,1);
 return t*t*(3-2*t);
}
export function shot(p,initial=home,source=[0,1,0]){
 p=clamp(p,0,3);
 let i=0;
 while(i<path.length-2&&p>path[i+1][0])i++;
 const [lo,a]=path[i],[hi,b]=path[i+1],d=hi-lo,t=(p-lo)/d,u=1-t;
 const pose=a.map((x,k)=>x+((b[k]-x)*(3-2*t)*t*t)+d*t*u*(u*m[i][k]-t*m[i+1][k]));
 const gain=1-smooth(0,.27,p);
 for(let k=0;k<8;k++)pose[k]+=(initial[k]-home[k])*gain;
 const day=smooth(0,.49,p),dusk=smooth(1.02,1.46,p),night=smooth(1.47,1.78,p),garden=smooth(2.16,2.82,p);
 let light=source.map((v,k)=>(1-day)*v+(k===0?day:0));
 light=light.map((v,k)=>(1-dusk)*v+(k===1?dusk:0));
 light=light.map((v,k)=>(1-night)*v+(k===2?night:0));
 light=light.map((v,k)=>(1-garden)*v+garden*[.5,.5,0][k]);
 const photos=[0,1,2].map(n=>smooth(n? n+.645:.59,n? n+.805:.761,p)*(n===2?1:1-smooth(n+.994,n+1.119,p)));
 const n=p<1.21?0:p<2.21?1:2;
 const fit=smooth(n+.43,n+.683,p)*(n===2?1:1-smooth(n+1.034,n+1.24,p));
 return {pose,light,photos,fit,n,anchor:anchors[n]};
}
