import {arches} from './reserve.js';
// Original course landmarks built into the same streaming batches as the road.
import {rng,PI,TAU,add,mul,tint,sin,cos} from './core.js';
const ink=0x122538,ivory=0xfff6d9,red=0xff4424,turquoise=0x0aa5b1;
export function aerostat(b,root,s,pattern){
 const p=(x,y,z)=>add(root,[x*s,y*s,z*s]);
 const palette=[[0xe53723,ivory,0xff9919],[0x11649a,0x00c4c6,ivory],[0xf1a014,0x172e50,ivory]][pattern];
 const form=[[1.9,1.35],[2.3,1.48],[4.5,2.7],[9,6.34],[10.3,7.21],[11,7.59],[14,8.34],[16,8.22],[18.4,7.38],[20.42,5.51],[21.55,3.27],[22,0]];
 let prev;
 for(let j=0;j<form.length;j++){
  const [y,r]=form[j],row=[];
  for(let i=0;i<32;i++){
   const a=i*TAU/32,k=i%2?1:.972;
   row.push(p(cos(a)*r*k,y,sin(a)*r*k))
  }
  if(prev)for(let i=0;i<32;i++){
   const next=(i+1)%32,gores=Math.floor(i/2);
   const color=j<=1?ink:j===3||j===5||j===10?palette[2]:palette[gores%4<2?0:1];
   const a=(i+.5)*TAU/32;
   const daylight=.71+.21*cos(a+.66)+.14*y/22+.029*(i%2);
   b.face(prev[i],prev[next],row[next],row[i],tint(color,daylight),21)
  }
  prev=row;
 }
 b.box(p(0,0,0),s*1.66,1.26*s,1.65*s,0x653d2b,21);
 for(const k of [-1,1])b.rod(p(.75*k,.22,0),p(k*1.41,2.4,0),s*.071,ink,21,4)
}
function sail(b,f,w,side,i,h,paint){
 const P=(x,y,t)=>f.point(side*(w+1.26+x),y,t);
 b.rod(P(0,0,0),P(0,h,0),.062,0x455362,0,6,.038);
 let prev;
 for(let j=0;j<=7;j++){
  const u=j/7,y=h*(.22+.78*u),r=.24+1.22*sin(u*PI*.81);
  const a=P(.025,y,0),q=P(r*.7,y-.48*u,r*.77+.24*sin(u*6+i));
  if(prev)b.face(prev[0],prev[1],q,a,j===6?ivory:j===1?ink:paint,21);
  prev=[a,q]
 }
}
function strand(b,f,w,autumn){
 const wire=u=>f.point((2*u-1)*(w+1.34),10.23-1.83*sin(PI*u),1.28*(u-.5));
 for(const side of [-1,1]){
  const x=side*(w+1.34);
  b.rod(f.point(x,0,side*.64),f.point(x,10.61,side*.64),.092,0x2e3940,0,7,.073);
 }
 for(let j=0;j<24;j++){
  const u=j/24,v=u+1/24;
  b.rod(wire(u),wire(v),.023,0x253746,0,3);
  const center=wire(u+.021);
  if(autumn){
   if(j%2===0){
    b.rod(center,add(center,[0,-.34,0]),.025,ink,0,3);
    const top=add(center,[0,-.36,0]),end=add(center,[0,-1.13,0]);
    b.rod(top,end,.249,j%6?0xfe5426:0xffaf43,15,8,.237);
    for(let o of [top,end])b.box(o,.452,.092,.45,0x442036);
   }
  }else{
   b.tri(wire(u+.002),wire(v-.006),add(center,[.13,-.61-.148*sin(j*2),.22]),[red,ivory,turquoise,ivory,0xffac16][j%5],21);
  }
 }
}
// Vermilion footbridges with curved tiled eaves above the old mountain road.
export function pavilion(b,f,w){
 const p=f.point,r=f.r,z=f.f;
 const part=(x,y,d,a,h,c,color,type=0)=>b.box(p(x,y,d),mul(r,a),h,mul(z,c),color,type);
 const beam=0x582130,trim=0xcd3c19,roof=0x232236;
 for(const k of [-1,1])for(const j of [-1,1]){
  const x=k*(w+1.84);
  part(x,1.3,2*j,1.6,5.7,1.6,0x3d3442,20);
  part(x,6.5,2*j,.94,8.6,.94,trim);
  b.rod(p(x,4.54,j*2),p(x*.57,8.58,j*2),.285,beam,0,6);
  part(x,8.01,2*j,2.14,.53,1.52,beam);
 }
 part(0,8.94,0,43,1.12,5.32,beam);
 part(0,9.52,0,44,.21,5.76,trim);
 for(let k of [-1,1]){
  part(0,10.95,k*2.53,43,.177,.19,trim);
  part(0,9.87,k*2.53,43,.118,.19,trim);
  part(0,13.05,k*2.42,43,.39,.39,beam);
  for(let j=-10;j<=10;j++){
   const x=j*2.06;
   part(x,11.36,k*2.44,.21,3.74,.21,trim);
   for(let i=1;i<=4;i++)part(x+i*.41,10.25,k*2.46,.065,1.3,.059,beam);
   if(j%2===0){
    b.rod(p(x,12.91,k*2.95),p(x,11.97,k*2.95),.366,0xff7124,15,10);
    part(x,11.86,k*2.95,.43,.17,.43,beam)
   }
  }
  for(let j=0;j<6;j++){
   const edge=(x,i)=>p(x,15.65-2.56*(1-(1-i/6)**2)+1.31*(x/22)**6,k*i*.685);
   for(let x=-22;x<22;x+=2)b.face(edge(x,j),edge(x+2,j),edge(x+2,j+1),edge(x,j+1),j===5?0x552336:roof)
  }
 }
 part(0,15.74,0,42,.34,.53,roof)
}
function harbor(b,r,d){
 const f=r.frame(d),rand=rng(17842+d);
 for(const side of [-1,1]){
  const offset=side*(d%128?134:159),P=(x,y,z)=>{const q=f.point(offset+x,0,z);q[1]=y-10;return q};
  const block=(x,y,z,a,h,l,c,t=0)=>b.box(P(x,y,z),mul(f.r,a),h,mul(f.f,l),c,t);
  block(0,1.53,0,24,3.26,67,0x243440);
  block(-11.95*side,2.72,0,.38,.33,64,0xff925a,15);
  for(let j=0;j<3;j++){
   const z=j*20-20,h=rand(19,64),c=rand()<.43?0xec5477:0x1adbe2;
   block(0,1.5+h/2,z,17,h,17,0x122032);
   for(const k of [-1,1]){
    const a=P(-8.54*side,3,z+8.45*k),q=P(-8.54*side,3,z-8.45*k);
    const x=P(-8.42,3,z+k*8.54),y=P(8.42,3,z+k*8.54);
    const up=[0,h-1.56,0];

    // Use the existing window studies from the port atlas.
    if(k===1)b.face(a,q,add(q,up),add(a,up),0xb4c9de,13,[[.002,.835],[.248,.835],[.248,.998],[.002,.998]]);
    b.face(x,y,add(y,up),add(x,up),0xb5b8ed,13,[[.252,.835],[.498,.835],[.498,.998],[.252,.998]]);
   }
   block(0,h+1.6,z,17.2,.53,17.16,c,15);
   block(-8.69*side,h*.5+1.74,z+8,.22,h,.37,c,15);
   block(0,h+2.8,z,11,2.3,11,0x192741);
   if(j===1)b.rod(P(0,h,z),P(0,h+11,z),.18,c,15,5)
  }
 }
}
function transit(b,f,w,shift){
 const p=f.point,r=f.r,z=f.f;
 const box=(x,y,d,a,h,l,c,t=0)=>b.box(p(x,y,d),mul(r,a),h,mul(z,l),c,t);
 for(const k of [-1,1]){
  box(k*(w+1.51),4.34,0,1.54,9.1,4.44,0x243643);
  box(k*(w+.712),4.68,0,.084,8.66,3.17,0x396577);
  for(const j of [-1,1])box(k*(w+.62),4.91,j*2.1,.105,8.49,.069,0x22c7db,15)
 }
 box(0,9.44,0,78,1.43,4.6,0x19243a);
 box(0,8.72,0,77,.19,4.97,0x32445c);
 for(const side of [-1,1]){
  box(0,9.86,side*2.34,78,.111,.094,0x27daf5,15);
  box(0,9.12,side*2.34,78,.069,.094,0xe73857,15)
 }
 for(let j=-1;j<=1;j++){
  const x=shift+j*16.7;
  box(x,12.2,0,16.37,3.62,3.42,0x6d7f98);
  box(x,13.99,0,15.86,.29,3.16,0x27314a);
  box(x,14.31,0,9.11,.52,2.41,0x192941);
  for(const s of [-1,1]){
   box(x,11.23,s*1.728,16.37,.27,.086,0xde1d58,15);
   box(x,12.66,s*1.728,16.2,1.64,.052,0x0c243e);
   for(let i=-4;i<=4;i++){
    const u=x+i*1.73;
    box(u,12.61,s*1.767,1.46,1.26,.062,i%3===0?0x6f92ab:0xeab57b);
    box(u,13.14,s*1.818,1.38,.107,.042,0xaee4fd,15);
    box(u+.38,12.69,s*1.818,.075,1.39,.038,ink)
   }
  }
 }
}
const pavilions=[463,970,1710,2620,3310,4310,5712,6296,7250,8025,9234];
const trains=[146,486,1370,2320,2880,3708,4312,5530,6380,7700,8600,9990,10791,11460];
const strands=r=>r.index?[124,146,990,1030,2550,2570,4520,4790,5540,5680,6070,6120,7280,7880,8968,9340,9364]:[84,107,130,1931,1964,3388,3420,r.length-67];
export function overhead(r){
 if(r.book===2)return r.index===1?arches:[];
 return r.index===2?trains:r.index===1?pavilions.concat(strands(r)):strands(r)
}
export function expedition(b,r,lo,hi,show){
 const id=r.index,w=r.w,inside=d=>d>=lo&&d<hi&&d<=r.length+50;
 if(!id){
  for(const [d,x,h,s,design] of [
   [296,64,43,1.31,0],[345,7,47,.86,1],[423,57,62,1.05,2],[644,76,53,1.23,1],
   [856,124,49,.94,0],[1794,123,47,1.2,2],[2041,95,72,1.42,0],[2350,93,45,1.11,1],
   [2700,-82,51,1.52,0],[3190,127,39,1.1,2],[3680,74,42,1.2,0],[4260,89,43,.98,1],
   [4670,29,64,1.37,0],[4830,84,55,.9,2],[5912,85,66,1.33,1],[6690,94,55,1.11,0],
   [7190,-83,91,.88,1],[7990,53,56,1.31,2],[8330,81,67,1.44,0]]){
    if(inside(d))aerostat(b,r.xyz(d,x,h),s,design)
  }
 }
 if(show)return;
 for(let d=lo;d<hi;d+=8){
  if(id===2&&d%64===0&&r.isBridge(d)&&!((d>6760&&d<7020)||(d>7340&&d<7480)))harbor(b,r,d);
  if(d<0||d>r.length||r.isTube(d)||r.isBridge(d))continue;
  if(id===0&&(d<178||Math.abs(d-1976)<64||Math.abs(d-3450)<56||Math.abs(d-r.length)<100)){
   for(let side of [-1,1])sail(b,r.frame(d+2),w,side,d,6.61+sin(d),[red,turquoise,0xffb318][(d/8)%3])
  }
 }
 if(id===0||id===1){
  const lines=strands(r);
  for(let d of lines)if(inside(d)&&!r.isTube(d)&&!r.isBridge(d))strand(b,r.frame(d),w,id===1)
 }
 if(id===1)for(const d of pavilions){
  if(inside(d)&&!r.isTube(d)&&!r.isBridge(d))pavilion(b,r.frame(d),w)
 }
 if(id===2)for(const d of trains){
  if(inside(d))transit(b,r.frame(d),w,9*sin(d))
 }
}
