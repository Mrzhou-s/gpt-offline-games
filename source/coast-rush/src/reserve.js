import {villas} from './verge.js';
import {flora} from './grass.js';
import {add,mix,mul,tint,blend,PI,TAU,cos,sin,rng,clamp,smooth} from './core.js';
import {plant} from './grove.js';

export const arches=[327,1078,1840,2608,3534,4500,5274,6148];
export function rock(b,o,r,h,n,rand){
 const ring=Array.from({length:n},(_,i)=>{
  const a=i*TAU/n,s=rand(.83,1.1);return [s*cos(a),rand(-.043,.048),s*sin(a)*.88]
 });
 let prev;
 for(const [u,y,col] of [[1.4,-.34,0x9a4227],[1.35,.053,0xa14129],[1.04,.235,0xa85231],[.97,.26,0xf48040],[.91,.295,0xa24c31],[.88,.64,0xb04c30],[.85,.71,0xef7339],[.76,.727,0x863428],[.79,.93,0xc25428],[.84,.98,0xc56834],[.67,1,0xf49545],[0,1.03,0x9a442a]]){
  const row=ring.map(([x,t,z],i)=>{
   const fissure=Math.sin(i*2.37+o[0])*.051+.044*Math.cos(i*4.1+y*9+o[2]);
   const shoulder=u*(1+fissure),twist=.061*y;
   return add(o,[r*((x-z*twist)*shoulder+.144*y),h*(y+t*u),r*(z+x*twist)*shoulder])
  });
  if(prev)for(let i=0;i<n;i++){
   const j=(i+1)%n;
   const edge=.9+.1*cos((i+.5)*TAU/n),strata=.94+.08*sin(i*1.73+y*4.2);
   const pigment=tint(col,edge*strata*rand(.92,1.04));
   const footing=y<.24?.55:y===.727?.64:y===.295?.72:.91;
   b.face(prev[i],prev[j],row[j],row[i],[mul(pigment,footing),mul(pigment,footing),pigment,pigment],23)
  }
  prev=row
 }
}
export function canyon(b,f,rand){
 const p=f.point;
 for(const k of [-1,1]){
  rock(b,p(k*24,-2),9.1,rand(23,33),11,rand);
  rock(b,p(k*31,-2,3),11.1,rand(30,43),13,rand);
 }
 // A tilted sandstone arch, with a wide opening above every race and replay camera.
 let last;
 for(let i=0;i<=27;i++){
  const u=i/27,x=44*u-22,y=13.84+5.31*sin(PI*u)+2.47*u;
  const row=Array.from({length:9},(_,j)=>{
   const a=j*TAU/9;
   return p(x,y+cos(a)*(3.21+rand(-.54,.41)),sin(a)*5.72+1.51*u)
  });
  if(last)for(let j=0;j<9;j++){
   const base=j<3?0xd06436:j<6?0x7c3532:0xb55129;
   const shade=(.9+.1*sin(i*.61+j*1.19))*(j===4||j===5?.68:j===0||j===8?1.13:1);
   b.face(last[j],row[j],row[(j+1)%9],last[(j+1)%9],tint(base,shade),23);
   if(i%4===0&&j===4)b.rod(add(last[j],[0,.035,.06]),add(row[j],[0,.035,.06]),.045,0x5a2d2d,0,5,.025);
  }
  last=row
 }
}
export function cactus(b,p,h,rand){
 const q=(x,y)=>add(p,[h*x,h*y,0]);
 b.rod(q(0,-.12),q(0,1),h*.059,0x446751,0,7,h*.047);
 for(let s of [-1,1]){
  let t=rand(.24,.52);
  b.rod(q(0,t),q(s*.19,t+.087),h*.038,0x427054);
  b.rod(q(s*.19,t+.087),q(s*.19,t+.38),h*.041,0x508451);
  b.box(q(s*.19,t+.38),.133,.19,.147,0xffbf38)
 }
}
export function pine(b,o,h,rand){
 const a=rand(0,TAU),light=rand(.87,1.08);
 b.rod(add(o,[0,-1.4,0]),add(o,[0,h*.97,0]),h*.023,0x483634,0,8,.021);
 b.rod(add(o,[0,-.35,0]),add(o,[0,.71,0]),h*.039,0x31352e,0,7,h*.022);
 (b.garden??=[]).push(...o,h*.1,a,6,light);
 for(let j=0;j<3;j++)rand()
}
export function mill(b,f,x){
 const p=(a,y,z=0)=>f.point(x+a,y,z);
 b.rod(p(0,-7),p(0,16),4.8,0xe4d7bc,0,14,2.71);
 b.rod(p(0,15.92),p(0,19.81),3.64,0x943639,0,14,.021);
 for(let j=0;j<4;j++){
  b.box(p(0,2+j*3,-3.86+j*.235),.93,1.64,.54,0x1c4866);
  const a=j*PI/2,hub=p(0,14,-4.8);
  const blade=(u,v)=>add(hub,[cos(a)*v+sin(a)*u,cos(a)*u-sin(a)*v,0]);
  const uv=Array.from({length:4},()=>[hub[0],hub[1]]);
  function strip(u,v,r,s,c){b.face(blade(u,r),blade(v,r),blade(v,s),blade(u,s),c,4,uv)}
  strip(0,11,-.106,.124,0x442421);strip(2.52,10.63,.119,1.43,0xfff0d1);
  for(let i=2;i<11;i++)strip(i,i+.044,.126,1.58,0x432c30);
 }
 b.rod(p(0,14,-3.25),p(0,14,-5.39),.73,0x361f28)
}
export function observatory(b,f,x,s){
 const o=f.point(x,0),p=(x,y,z)=>add(o,[s*x,s*y,s*z]);
 b.rod(p(0,-54,0),p(0,1,0),s*16,0x193147,24,18,s*10);
 b.rod(p(0,0,0),p(0,11,0),s*9,0x6f8fa7,24,24);
 for(let [y,r,c] of [[3,9.36,0x0e2941],[4.7,9.1,0xffac58],[8.97,9.63,0x0d2639],[10,9.71,0x67efdf]]){
  b.rod(p(0,y,0),p(0,y+.29,0),r*s,c,15,28)
 }
 for(let j=0;j<8;j++)for(let i=0;i<28;i++){
  const dome=(a,t)=>p(9.46*cos(a*TAU/28)*cos(t*PI/16),10.4+9.46*sin(t*PI/16),9.46*sin(a*TAU/28)*cos(t*PI/16));
  b.face(dome(i,j),dome(i+1,j),dome(i+1,j+1),dome(i,j+1),i===19||i===20?0x07172d:i%3===1?0x628baf:0x9ebfd3,24)
 }
 for(let i of [2,7,12,17,22])for(let j=0;j<8;j++){
  const dome=(a,t)=>p(9.49*cos(a*TAU/28)*cos(t*PI/16),10.4+9.49*sin(t*PI/16),9.49*sin(a*TAU/28)*cos(t*PI/16));
  b.rod(dome(i,j),dome(i,j+1),.042,i%2?0x354c6d:0x86a6be,0,4,.026);
 }
 // Observatory windows and an aurora mast provide small luminous anchors on
 // the otherwise broad snowland silhouette.
 for(let i of [-2,-1,0,1,2]){
  const x=i*2.05;
  b.box(p(x,6.02,9.06),1.22,1.16,.12,i%2?0x8de4d6:0xffc873,15);
  b.box(p(x,6.02,9.14),.12,1.01,.04,0x19314b);
 }
 b.rod(p(0,12.1,0),p(0,22.7,0),.12,0x9fe9df,0,7,.05);
 for(let i=0;i<6;i++){
  const a=i*TAU/6;
  b.rod(p(0,18.4,0),p(8.3*cos(a),16.4+sin(a)*1.5,8.3*sin(a)),.038,i%2?0x63d5cb:0x7586dd,0,5,.02);
 }
 b.rod(p(-1,13,-4),p(-4,21,-15),1.36*s,0x496494,24,14,1.12*s);
 b.rod(p(-4,21,-15),p(-4.17,21.45,-15.61),1.42*s,0x79efe7,15,14)
}
export function reserve(b,r,lo,hi){
 const id=r.index,rand=rng(71+lo*13+id),w=r.w;
 function section(t,k){
  const p=r.frame(t).point;
  const ridge=sin(t*.028+k)*4.5+cos(.016*t)*3.1;
  const spec=id===0?[[.72,.16],[4,.14],[11,2.2+ridge*.12],[20,3.5+ridge*.48],[36,6.7+ridge],[62,10+ridge],[78,-32]]:
   id===1?[[.72,.16],[4,.02],[13,1.8],[28,4.3+ridge*.33],[52,6.2+ridge*.75],[75,-90]]:
   k===-1?[[.72,.16],[6,.44],[17,3.4],[29,9.2+ridge],[50,13+ridge],[66,-66]]:[[.72,.13],[4,-.53],[6.4,-3.9],[11,-7],[18,-59]];
  return spec.map(([x,y])=>p(k*(w+x),y))
 }
 for(let d=lo;d<hi;d+=4){
  if(r.isBridge(d+2))continue;
  const f=r.frame(d);
  for(const k of [-1,1]){
   const a=section(d,k),c=section(d+4,k);
   for(let j=1;j<a.length;j++){
    const col=id===0?[0x66913a,0x93b640,0x597d2b,0x94b840,0x6b9b32,0x577843][j-1]:id===1?0xbb623c:0x6787a4;
    b.face(a[j-1],a[j],c[j],c[j-1],col,22+id)
   }
   for(const [row,t] of [[a,d-2],[c,d+6]])if(r.isBridge(t)){
    const foot=q=>[q[0],-10.2,q[2]];
    for(let j=1;j<row.length;j++)b.face(row[j-1],row[j],foot(row[j]),foot(row[j-1]),0x394a69,24);
    const center=r.xyz(row===a?d:d+4,0,-.08);
    b.face(row[0],foot(row[0]),foot(center),center,0x394a69,24)
   }
   if(id===0){
    if(d%24===0&&rand()>.22)plant(b,f,w,k*rand(18,31),rand(9,16),false,rand);
    if(d%16===0)b.rod(f.point(k*(w+1.39),.05),f.point(k*(w+1.39),1.16),.074,0x724c32);
    if(d%4===0)for(let y of [.55,.95])b.face(f.point(k*(w+1.38),y),f.point(k*(w+1.38),y+.097),r.xyz(d+4,k*(w+1.38),y+.097),r.xyz(d+4,k*(w+1.38),y),0xe3d4b7);
   }else if(id===1){
    if(d%28===0&&rand()>.23)rock(b,f.point(k*rand(32,47),-3),rand(6,12),rand(18,54),10,rand);
    if(d%8===0)rock(b,f.point(k*rand(14,21),-.15),rand(1,3),rand(1.4,4.6),7,rand);
    if(rand()>.73)cactus(b,f.point(k*rand(10.2,14),-.12),rand(1.24,3.91),rand)
   }else{
    if(k<0)pine(b,f.point(-rand(12,22),-.1),rand(7,19),rand);
    if(k>0&&d%40===0)pine(b,f.point(11,-1.48),rand(4.2,8.6),rand);
    if(d%20===0){
     const x=k*(w+1.26);
     b.rod(f.point(x,0),f.point(x,2.24),.091,0x234154);
     b.box(f.point(x,2.37),.284,.46,.284,0xffbf62,15)
    }
   }
  }
 }
 const has=d=>lo<=d&&d<hi;
 if(id===0)for(const d of [-101,206,1220,1270,1330,1410,1480,1530,2850,2930,3970,4050,4380,4900])if(has(d))villas(b,r.frame(d),d%3?-26:31,d/10);
 if(id===0)for(let d of [-6,156,390,990,1460,1550,2160,2790,3420,3980,4590,4720,5150])if(has(d))mill(b,r.frame(d),d%3? -25:28);
 if(id===1)for(let d of arches)if(has(d))canyon(b,r.frame(d),rand);
 if(id===2)for(let [d,x,s] of [[-125,-43,1.1],[326,50,1.31],[1440,61,1.58],[2260,67,1.12],[3530,58,1.56],[4160,79,1.7],[5320,68,1.73],[6590,78,1.95],[6820,48,1.26]])if(has(d))observatory(b,r.frame(d),x,s)
}
