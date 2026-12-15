// Roadside planting and coastal village props. Drawn into the same culled batches as the road.
import {TAU,PI,sin,cos,add,mul,mix,rng,blend,tint} from './core.js';
import {flora,vergePebble} from './grass.js';
export function villas(b,f,x,j){
 const face=x<0?1:-1;
 const q=(xx,y,z)=>f.point(x+face*xx,y,z),part=(x,y,z,w,h,l,c)=>b.box(q(x,y,z),mul(f.r,w),h,mul(f.f,l),c);
 // Shadow reveal above a stone plinth and a recessed horizontal course.
 part(0,4.36,0,10.53,.68,13.96,0x666057);
 part(0,4.77,0,10.45,.15,13.9,0x51484a);
 part(0,4.95,0,10.61,.19,13.99,0xe3d2b8);
 const base=7.6+sin(j*.13)*3.12,levels=j%3===0?2:3,coat=j%5<2?0xfff4e5:0xe2ebea;
 part(0,base-4,0,10.31,12,14.25,0xbba998);
 // Recessed stone cellar and a weathered drip edge on each facade.
 part(0,1.08,0,10.44,5.95,14.39,0x655e56);
 part(0,4.16,0,10.56,.19,14.44,0x3b3836);
 for(const side of [-1,1]){
  part(5.24*side,base+1.74,0,.23,.24,14.46,0x755140);
  for(const end of [-1,1])part(5.12*side,base*.5,7.06*end,.34,base+3.6,.32,0xe7d1ad)
 }
 for(let floor=base+.41;floor>0;floor-=3.18){
  part(0,floor+1.3,0,10.56,.136,14.6,0xffedd2);
  for(const k of [-1,1])for(let j=-1;j<=1;j++){
   const z=j*4.28;
   part(k*5.185,floor,z,.097,1.96,2.72,0x365563);
   part(k*5.274,floor+.13,z,.089,.097,2.93,0xfbe8c3);
   part(k*5.26,floor,z,.11,2.04,.07,0xf2edd9);
   part(k*5.435,floor+1.061,z,.84,.14,3.09,0xca5943);
   part(j*3.05,floor,7.15*k,1.7,1.84,.093,0x204158);
   part(j*3.05,floor+.98,7.32*k,2.24,.143,.87,0xc67556)
  }
 }
 for(let i=0;i<levels;i++){
  let h=base+2+i*3.31;
  part(0,h+1.53,0,9.67,3.26,13.42,coat);part(.34,h,0,10.9,.22,13.93,0xf4f4de);
  for(let k of [-1,0,1]){
   const z=k*4.21;
   part(-4.865,h+1.44,z,.098,1.83,2.64,0x254954);
   part(-4.943,h+1.44,z,.107,1.92,.103,0xfbfcda);
   part(-5.13,h+2.48,z,.76,.15,2.83,0xcd6f4d);
   part(4.855,h+1.47,z,.09,2.23,2.92,0x326676);part(4.951,h+1.54,z,.151,2.35,.096,0xffffff);
   for(let s of[-1,1])part(4.91,h+1.49,z+s*1.54,.16,2.36,.391,0x196287);
   for(let s of [-1,1]){
    const X=k*2.84;
    part(X,h+1.71,s*6.74,1.64,1.89,.09,0x174964);
    part(X,h+1.71,s*6.807,.091,1.98,.08,0xffefd1);
    part(X,h+1.76,s*6.81,1.74,.082,.09,0xffefd7);
    part(X,h+.69,s*6.83,2.19,.161,.48,0xffebca);
    for(let t of [-1,1])part(X+t*1.038,h+1.69,s*6.803,.384,2.04,.144,0x2c6f7c)
   }
   part(k*2.84,h+2.83,-7.19,2.23,.153,1.09,0xd86642);
   if((j+k)%2===0){part(5.5,h+.49,z,.61,.83,2.37,0xeee5db);part(5.47,h+.98,z,.67,.41,2.22,0x248052);part(5.5,h+1.24,z,.64,.18,2.09,0xe84e65)}
  }
  part(5.74,h+1.06,0,.065,.09,13.53,0x144253);for(let k=-6;k<=6;k++)part(5.74,h+.476,k,.043,.99,.042,0x28524f);
 }
 const top=base+2+levels*3.31;part(0,top,0,10.2,.301,14.08,0xfff4e8);
 for(let s of [-1,1])b.face(q(s*5.25,top+.21,7.19),q(s*5.25,top+.21,-7.19),q(0,top+2.6,-7.19),q(0,top+2.6,7.19),s<0?0xc35a32:0xef7954);
 for(let s of [-1,1])b.tri(q(0,top+2.58,s*7.14),q(-5.15,top+.21,s*7.14),q(5.15,top+.21,s*7.14),coat);
 for(let k of [-1,1])for(let j=1;j<=8;j++){
   const t=j/8;
   part(k*5.24*t,top+2.627-2.36*t,0,.127,.082,14.43,0x9f5639)
 }
 for(let i=-6;i<=6;i++)for(let k of [-1,1])b.rod(q(k*5.23,top+.29,i*1.15),q(0,top+2.66,i*1.15),.061,0xe48049,0,4);
 for(let i=0;i<4;i++){
   part(i%2?-4.81:4.81,base-1,i<2?-6.91:6.91,.46,6.48,.23,0xeed6b8);

 }
 part(-2.6,top+2.09,3,.85,2.93,.84,coat);
 part(-2.6,top+3.58,3,1.1,.23,1.15,0x724032)
 // Small balconies, hanging laundry and service hardware keep the coastal
 // houses readable as lived-in homes from the road and the aerial camera.
 for(let floor=0;floor<levels;floor++){
  const y=base+2.24+floor*3.31,front=face*5.38;
  part(5.38,y,0,2.84,.16,3.16,0x8d8277);
  part(5.38,y+.76,0,.09,.12,3.26,0x354c55);
  for(let rail of [-1,0,1])part(5.38,y+.42,rail*1.36,.075,.82,.075,0x486a6b);
  part(5.38,y+.88,0,.11,.09,3.28,0xe7d7b8);
  for(let side of [-1,1]){
   part(5.44,y+.21,side*1.02,.48,.28,.52,0x9d4839);
   part(5.45,y+.48,side*1.02,.57,.22,.6,floor%2?0x4f8c62:0x658a9e);
  }
  part(5.41,y+.91,0,3.05,.09,.12,floor%2?0x4e8fbb:0xd1684c,15);
  // A short awning and a side bracket cast a second scale cue without
  // expanding the original villa footprint.
  part(5.52,y+1.17,0,2.52,.09,.82,0xe7b974,15);
  b.rod(q(front-face*0.08,y+.95,-1.33),q(front-face*.08,y+.29,-1.33),.035,0x536b6d,0,5,.035);
  b.rod(q(front-face*0.08,y+.95,1.33),q(front-face*.08,y+.29,1.33),.035,0x536b6d,0,5,.035);
 }
 // Roof vents and a small solar panel add a contemporary seaside silhouette.
 part(1.34,top+.62,-2.95,1.42,.34,1.18,0x586a6e);
 part(1.34,top+.86,-2.95,1.18,.08,.92,j%2?0x3f6f84:0x334e73,15);
 part(-1.85,top+.68,3.28,.64,.45,.64,0x707674);
 for(let side of [-1,1])b.rod(q(side*4.98,top+.37,5.9),q(side*4.98,top+1.2,5.9),.036,0x6a5652,0,5,.036);
 // Warm string lights vary by house index while using no additional random calls.
 const bulb=j%3;
 for(let k=0;k<7;k++){
  const z=-5.7+k*1.9;
  b.rod(q(5.55,base+1.03,z),q(5.55,base+1.03,z+.74),.026,0x39494d,0,4,.026);
  if((k+bulb)%2===0)b.box(q(5.55,base+.89,z+.74),.075,.15,.075,bulb?0xffbf54:0xfff0a2,15);
 }
}
function fishingBoat(b,route,d,rand){
 let o=route.xyz(d,rand(49,88));o[1]=-14;const a=rand(-.23,1.05),r=[cos(a),0,sin(a)],f=[-sin(a),0,cos(a)],pt=(u,y,w)=>add(add(o,mul(r,u)),add([0,y,0],mul(f,w)));
 for(let s of [-1,1]){
  let prev;for(let [x,z,h] of [[1.6,-6,1.28],[2.3,-3,1.12],[2.5,1,1.12],[1.59,5,1.78],[0,7,2.4]]){
   let line=[pt(x*.87*s,-.43,z*.86),pt(x*.94*s,.45,z*.952),pt(x*s,.69,z),pt(x*s,h,z)];
   if(prev)for(let i=0;i<3;i++)b.face(prev[i],prev[i+1],line[i+1],line[i],[0x104861,0xe55036,0xfff9db][i]);prev=line
  }
 }
 b.box(pt(0,1.32,-.7),mul(r,3.6),1.74,mul(f,8.53),0xfff7e7);b.box(pt(0,2.74,-1.1),mul(r,2.81),1.04,mul(f,3.68),0x153951);b.box(pt(0,3.29,-1.1),mul(r,3.56),.243,mul(f,4.28),0xf3f3ee);
 b.rod(pt(0,3,0),pt(0,7,0),.079,0x33455a);b.tri(pt(0,6.85,0),pt(0,6.01,0),pt(0,6.28,-1.83),0xff5122);
 for(let j of[-1,1])b.tri(pt(0,.12,5),pt(j*5,.12,-9),pt(j*3,.11,-9),0x9bfffb)
}
export function verge(b,r,lo,hi,show){
 const dusk=r.index===1,rand=rng(39183+lo),w=r.w;
 for(let d=lo;d<hi;d+=8){
  let f=r.frame(d);
  if(!dusk&&d%288===0&&!r.isTube(d))fishingBoat(b,r,d+124,rand);
  if(dusk&&d%80===0&&!r.isTube(d)&&!r.isBridge(d)){
    const x=-w-1.69,p=f.point;
    for(let y of[1.78,2.16,2.53])b.box(p(x,y),mul(f.r,1.54),.31,mul(f.f,1.37),0x42404a);
    b.box(p(x,1.14),.51,2.14,.52,0x665753);b.box(p(x,3.02),.867,.92,.94,0xffa42a,15);b.box(p(x,3.553),1.64,.21,1.72,0x29182a);
    for(let s of[-1,1])b.face(p(x+s*.98,3.59,-1),p(x+s*.98,3.59,1),p(x+s*.19,4.08,.21),p(x+s*.19,4.08,-.21),0x51263a);
  }
  if(r.isBridge(d)||r.isTube(d))continue;
  if(!dusk&&d%48===0&&((d+160)%1170<356||show))villas(b,f,-w-16,d/16);
  for(const side of dusk?[-1,1]:[-1]){
   const density=rand()>.48?3:2;
   for(let j=0;j<density;j++){
    const off=rand(1.78,3.34),at=d+(j+rand(.11,.79))*8/density;
    if(r.isBridge(at)||r.isTube(at))continue;
    const f=r.frame(at),x=side*(w+off),y=.096-(off-.71)*.05;
    const root=f.point(x,y);
    flora(b,root,mul(f.f,rand(1.33,2.46)),rand(.56,1.12),dusk?4+(j%2):j%3===0?6:2,rand(.74,1.04));
    if(j===0&&rand()>.48){
     const stone=f.point(x+side*.57,y-.087,.71);
     vergePebble(b,stone,rand(.15,.37),rand(0,TAU),dusk?0x826752:0x8a897c)
    }
   }
  }
  if(dusk){
    for(let j=0;j<18;j++){let x=rand(.1,1)<.45?-1:1;let z=rand(-3.8,3.8),v=x*(w-rand(.18,1.35)),s=rand(.035,.12),p=f.point(v,.035,z),a=rand(0,TAU);
     b.face(p,f.point(v+s,.039,z+s*sin(a)),f.point(v+s*1.85,.038,z+.08),f.point(v+.073,.049,z+s*.78),rand()>.5?0x99391b:0xe7831a)
    }
  }else if(d%40===0&&!r.isTube(d+22)){
    for(let z0=0;z0<2;z0++){
     let x=w+rand(1.25,2.3),c=z0?0xf04f4e:0x1c78a9;
     if(d>0&&d%120===0){let ht=rand(3.5,5.1);b.rod(f.point(x,.03,z0*5),f.point(x,ht,z0*5),.046,0xcddde2);
      b.face(f.point(x,ht-2,z0*5),f.point(x+.46,ht-2.32,z0*5+1.14),f.point(x+.46,ht-.3,z0*5+1.14),f.point(x,ht,z0*5),c)}
    }
  }
 }
}
