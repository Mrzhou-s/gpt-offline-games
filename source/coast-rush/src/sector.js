import {palmStem,meadow} from './saplings.js';
import {wildflowers} from './grass.js';
import {reserve} from './reserve.js';
import {expedition} from './expedition.js';
import {bank,mountain} from './terrain.js';
import {bluff,vergeGarden} from './bluff.js';
import {verge} from './verge.js';
import {plant} from './grove.js';
import {boulevard} from './avenue.js';
import {bands} from './race.js';
import {PI,TAU,cos,sin,clamp,rng,add,mul,sub,mix,tint,blend,norm,MeshData as Batch} from './core.js';
import {buildLandmarks} from './landmarks.js';
import {tileUV} from './art.js';
export const span=80;
const WHITE=0xffffff;
export function sectorFactory(route,showcase=false){
 const secret=route.book===2,id=route.index,night=id===2,dusk=id===1,w=route.w,pads=showcase?[]:bands(route);
 const rails=[0xacc1d2,0xd09385,0x46507b][id],line=[0xfff5d9,0xffdfbd,0xbfc7ff][id],yellow=secret&&night?0x7bdce1:[0xffbd2b,0xffbc48,0xff5bb6][id],poles=[0x36405b,0x4a2940,0x181733][id],asph=[0x56586b,0x544257,0x252343][id],dark=0x121c35;

 function build(n){let b=new Batch(),s=new Batch(),rand=rng(36183+n*12743+id*735),lo=n*span,hi=lo+span;
  const panel=(p,q,r,t,idx,c=WHITE,rev=false)=>b.face(p,q,r,t,c,2,tileUV(idx,rev));
  function board(o,axis,h,i,c=WHITE,rev=false){let a=add(o,mul(axis,-.5)),e=add(o,mul(axis,.5)),up=[0,h,0];panel(a,e,add(e,up),add(a,up),i,c,rev)}
  function shadow(x,d,r,l,alpha=.39){let k=.02;s.face(route.xyz(d,x-r,k),route.xyz(d,x+r,k),route.xyz(d+l,x+r-.48*l,k),route.xyz(d+l,x-r-.48*l,k),0x101335,alpha)}
  function palm(d,x,H){
   palmStem(b,route.xyz(d,x,-1.7),H,rand(-1.45,1.45),rand(-1.5,1.5),d*71+801);
   // Preserve the established random stream for the rest of the sector.
   for(let i=0;i<60;i++)rand()
  }
  function tree(d,x,h){plant(b,route.frame(d),w,x,h,dusk,rand)}
  function house(d,x,scale,far=false){let f=route.frame(d),sz=rand(8,16)*scale,l=rand(9,18)*scale,h=rand(13,62)*scale,p=f.point(x,-9);let a=mul(f.r,sz*.5),k=mul(f.f,l*.5),cg=far?0x8079c5:0xffffff;
   if(far&&p[1]>-10)b.box(add(p,[0,(-11-p[1])*.5,0]),mul(a,2),p[1]+11,mul(k,2),0x112339);
   board(sub(p,k),mul(a,2),h,Math.floor(rand(10,13)),cg);board(add(p,k),mul(a,2),h,Math.floor(rand(10,13)),cg);
   for(let j of [-1,1])board(add(p,mul(a,j)),mul(k,2),h,Math.floor(rand(10,13)),tint(cg,.77));
   b.box(add(p,[0,h,0]),mul(a,2.02),.66,mul(k,2.018),0x201839);b.box(add(p,[0,h-.55,0]),mul(a,2.04),.29,mul(k,2.04),rand()>.5?0xfe457c:0x24e7f8);
   if(!far&&rand()<.82){let c=f.point(x-Math.sign(x)*sz*.28,rand(1,6),-l*.5-.21);board(c,mul(f.r,sz*.53),rand(4,10),Math.floor(rand(13,16)))}
  }
  wildflowers(b,route,lo,hi);
  if(!night){
   const scatter=rng(lo*937+4251);
   for(let d=lo;d<hi;d+=1.21){
    if(route.isTube(d)||route.isBridge(d))continue;
    for(const k of secret||dusk?[-1,1]:[-1]){
     if(scatter()<.15)continue;
     const off=scatter(1.36,2.52),f=route.frame(d);
     const kind=secret?(dusk?4:scatter()<.8?3:2):dusk?2:scatter()<.33?5:1;
     meadow(b,f.point(k*(w+off),-.05,scatter(-.51,.51)),kind,scatter(.76,1.64),scatter(1,1e7))
    }
   }
  }
  if(secret)reserve(b,route,lo,hi);else if(night)boulevard(b,route,n,lo,hi,showcase);else {verge(b,route,lo,hi,showcase);vergeGarden(b,route,lo,hi)}
  if(!secret)expedition(b,route,lo,hi,showcase);
  // Road, verge, steel barrier, safety paint. Vertices follow the physical bank angle.
  for(let d=lo;d<hi;d+=4){let f=route.frame(d),g=route.frame(d+4),tub=route.isTube(d+2),br=route.isBridge(d+2),wet=tub?.52:1;
   function ribbon(x,y,X,Y,col,t=0,tiling=1){b.face(f.point(x,y),f.point(X,Y),g.point(X,Y),g.point(x,y),col,t,[[x/tiling,d/tiling],[X/tiling,d/tiling],[X/tiling,(d+4)/tiling],[x/tiling,(d+4)/tiling]])}
   function shadowRibbon(x,y,alpha){s.face(f.point(x,.013),f.point(y,.013),g.point(y,.013),g.point(x,.013),0x0a142e,alpha)}
   ribbon(-w-.52,0,w+.52,0,tint(asph,wet),1,14.5);
   for(let k of [-1,1]){
    const x=k*w;
    if(!showcase||!night)ribbon(k*.069,.012,k*.164,.012,tint(yellow,.71+.29*wet),3,8);
    if(d%12===0&&(!showcase||!night))ribbon(x*.5-.082,.016,x*.5+.082,.016,tint(line,wet),3,9);
    ribbon(x-k*.845,.011,x-k*.622,.011,tint(line,wet),3,8);
    ribbon(x-k*.59,.012,x-k*.34,.012,tint(asph,1.09*wet),3,8);
    if(Math.abs(f.k)>.0037&&Math.sign(f.k)!==k||br){ribbon(x-k*.34,.017,x+k*.16,.017,Math.abs(d%8)<1?(night?0x1dfaff:0xf64339):line,3,8)}
    ribbon(x+k*.14,.01,x+k*.23,.19,tint(rails,wet*.55));ribbon(x+k*.23,.19,x+k*1.04,.19,tint(rails,wet*.91),3,7);
    if(!tub){
     let u=x+k*.46;
     if(!night&&!dusk||br||secret){ribbon(u,.48,u-k*.048,.62,tint(rails,.68));ribbon(u-k*.048,.62,u,.71,tint(rails,.99));ribbon(u,.71,u-k*.047,.79,tint(rails,.58));ribbon(u-k*.047,.79,u,.89,tint(rails,.96));ribbon(u,.89,u+k*.17,.89,tint(rails,1.32));b.box(f.point(u,.531),mul(f.r,.15),.894,mul(f.f,.2),rails);if(d%8===0)b.box(f.point(u,.926),mul(f.r,.135),.097,mul(f.f,.224),k>0?0xff7931:0xfffbac);
     }else{ribbon(u,.16,u,.89,night?0x1d2e3a:0x814442);ribbon(u,.9,u+k*.39,.9,tint(rails,1.23));ribbon(u-k*.006,.74,u-k*.006,.866,dusk?0xf77a39:k>0?0x28c0d3:0xe95246);ribbon(u-k*.006,.21,u-k*.006,.29,night?0x18cdec:0x592936)}
     if(k===1){shadowRibbon(x-.52,x+.27,.32);shadowRibbon(x-.72,x-.52,.14);shadow(x-.024,d,.109,.82,.33)}
    }
    if(tub&&d%8===0){
     const x=(w+.44)*k;
     const panel=(a,y,z,width,height,length,c,tag=0)=>b.box(f.point(a,y,z),mul(f.r,width),height,mul(f.f,length),c,tag);
     panel(x,2.09,0,.084,3.94,.25,0x3f4856,20);
     panel(x*.82,6.02,0,.34,.16,7.45,0x0e1824);
     panel(x*.82,5.89,0,.25,.077,6.4,night?0x34c8f4:dusk?0xffad4e:0x9ce4e6,15);
     panel(x-k*.12,.59,0,.22,.43,4.1,0x314052,20);
     if(d%40===0){
      panel(x-k*.13,2.21,.31,.19,.63,1.1,0x1fc99a,15);
      for(let j=0;j<3;j++)panel(x-k*.216,1.93,j*1.49+1.33,.12,.125,.78,night?0x34efff:0xffb346,15)
     }
    }
    if(tub){let u=x+k*.53;ribbon(u,.18,u,5.5,night?0x171437:0x2e2135,3,8);ribbon(u,5.5,u-1.84*k,7.33,0x27223c);ribbon(u-1.84*k,7.33,0,7.33,0x121021);ribbon(u-k*.016,.9,u-k*.016,1.13,night?0x15bfff:0xff8831);ribbon(u-k*.016,2.9,u-k*.016,3.32,night?0x4c315b:0x665058);ribbon(u-k*.017,3.31,u-k*.017,3.46,night?0xff3ca6:0xffc077);if(d%12===0){ribbon(x*.66,7.29,x*.56,7.29,night?0xacfeff:0xfff1bf);b.box(f.point(u,3.13),mul(f.r,.411),6.24,mul(f.f,.42),poles);b.box(f.point(x*.42,7.08),mul(f.r,w),.31,mul(f.f,.74),poles);b.box(f.point(u-k*.29,3.37),mul(f.r,.13),4.54,mul(f.f,.116),night?0x9dfcfc:0xffc984)}}
    if(br){ribbon(x+k*1.04,.19,x+k*1.04,-1.42,poles);if(d%32===0)b.box(f.point(x*.74,-57),mul(f.r,2.38),112,mul(f.f,2.6),tint(rails,.64))}
    if(!secret&&!br&&!tub){let land=k===-1||dusk||night;
     if(land){let c=dusk?0x863635:night?0x293643:0x50803a;ribbon(x+k*.71,.11,x+k*10.15,-.36,c,3,11);ribbon(x+k*10.15,-.36,x+k*32,-2.2,tint(c,.83),3,11);
      const foot=v=>{const pt=v.point(x+k*39);pt[1]=night?-11:dusk?-50:-15;return pt};
      const cliff=dusk?0x6c3e3c:night?0x19243a:0x525743;
      b.face(f.point(x+k*32,-2.2),foot(f),foot(g),g.point(x+k*32,-2.2),cliff);

     }
     else{
      bluff(b,route,d);
     }
    }
    if(!tub&&Math.sign(f.k)===-k&&Math.abs(f.k)>.0041&&d%12===0){let o=f.point(x+k*.74,1.06);b.box(add(o,[0,-.34,0]),.104,.93,.106,poles);board(o,mul(f.r,1.34),1.18,4,WHITE,k>0)}
   }
   if(tub)mountain(b,route,d);
   else if(!br&&!secret)bank(b,route,d);
   if(!secret&&!tub&&!br&&d%16===0){
    if(!night){
      const grove=dusk||((d+160)%1170>356&&!showcase);
      if(grove||d%48===0)tree(d,-w-4.4,rand(9,16.6));
      tree(d+8,-w-4,rand(5,grove?10:7));
      if(grove){
       tree(d+7,-w-10.9,rand(14,22));
       tree(d+4,-w-5.3,rand(4.3,7.6));
      }
      tree(d+11,-w-1.79,rand(2.89,5.1));
      if(dusk){tree(d+4,w+rand(4,9),rand(6,11));tree(d+11,w+rand(2,5),rand(4,8))}
      else if(d%32===0&&(d>=0||d<=-96)&&!route.isTube(d+12))palm(d+5,w+rand(1.66,3.2),rand(9.1,15.1));
    }else{if(d%32===0)for(let j of[-1,1])house(d,j*rand(48,116),1.92,true)}
   }
   if(!secret&&!tub&&d%40===0){
    if(id===0&&!br&&(d+160)%1170>356&&!route.isTube(d+40)){let a=f.point(-w-1.09,0),tip=add(a,[0,10.47,0]);b.rod(a,tip,.163,0x4d4953,0,7,.099);for(let y of [8.52,9.4,9.94])b.box(f.point(-w-1,y),mul(f.r,2.8),.109,.106,poles);
    for(let v of [-2.03,-.44,.11]){let A=f.point(-w+v,10.11),B=route.xyz(d+40,-w+v,10.11),prev=A;b.rod(add(A,[0,-.19,0]),add(A,[0,.15,0]),.077,0xd4bd9e);for(let j=1;j<=7;j++){let p=add(mix(A,B,j/7),[0,-1.14*sin(j/7*PI),0]);b.rod(prev,p,.027,0x192039,0,3);prev=p}}}
    if(night||br||dusk){for(let k of[-1,1]){if(dusk&&!br&&k<0)continue;let u=(w+1.03)*k;b.rod(f.point(u,0),f.point(u,7.32),.119,poles,0,6,.081);b.rod(f.point(u,7.31),f.point(u-2.45*k,8.34),.116,poles);b.box(f.point(u-2.9*k,8.32),mul(f.r,1.56),.199,.59,poles);b.box(f.point(u-2.92*k,8.175),mul(f.r,1.53),.131,.48,night?0xc3ffff:0xffea97)}}
   }
   if(d%64===0&&!tub&&d>30&&Math.abs(f.k)<.0045){let k=d%128===0?-1:1;let p=f.point(k*(w+.84),.994);board(p,mul(f.f,5.36*k),1.03,5,WHITE,true);for(let v of[-2,2])b.box(f.point(k*(w+.84),.73,v),.13,1.46,.116,poles)}
  }
  // Landmark silhouettes and suspension cables
  for(let [l,r] of route.spans)for(let base of [l+76,r-76])if(base>=lo&&base<hi){let f=route.frame(base),co=[0xf35339,0xe02b23,0x513da1][id],p=w+1.71;
   for(let k of [-1,1]){
    b.box(f.point(p*k,10),mul(f.r,1.67),38,mul(f.f,2.39),co);b.box(f.point(p*k,27),mul(f.r,1.99),1,mul(f.f,2.59),tint(co,1.3));if(night)b.box(f.point(p*k,14,-1.21),.27,28,.12,0x65faff);
    for(let dir of [-1,1]){let prev=f.point(k*p,25);for(let t=6;t<=72;t+=6){let a=route.xyz(base+dir*t,p*k,2+23*(1-t/72)**2);b.rod(prev,a,.158,co,0,5);b.rod(a,route.xyz(base+dir*t,p*k,.08),.073,tint(co,.74),0,4);prev=a}}
   }
   for(let h of [16,25])b.box(f.point(0,h),mul(f.r,p*2),1.9,mul(f.f,1.9),co);
   for(let k of[-1,1])b.rod(f.point(k*p,16),f.point(-p*k,25),.633,co,0,5);
  }
  // The two original tower assemblies terminate 72 m from each tower.
  // Fit the remaining span with a continuous catenary and vertical hangers.
  for(const [l,r] of route.spans){
   const from=l+148,to=r-148,L=to-from;
   if(L<4||from>=hi||to<=lo)continue;
   for(const side of [-1,1]){
    const color=night?(side===1?0x19c9f9:0xe6428a):dusk?0xbf321c:0xcf4628;
    const foot=(t,h)=>route.xyz(t,side*(w+1.71),h);
    const cable=t=>foot(t,2+5.7*sin(PI*(t-from)/L)**2);
    for(let d=from+Math.max(0,Math.ceil((lo-from)/10))*10;d<Math.min(to,hi);d+=10){
     const e=Math.min(d+10,to);
     b.rod(cable(d),cable(e),.121,color,night?15:0,5);
     b.rod(cable(d),foot(d,.24),.061,night?0x485081:color,0,4);
     if(night)b.box(cable(d),.31,.31,.31,0x8deaff,15)
    }
   }
  }
  // Extrude in the station frame: a global Z-aligned wall cuts across angled portals.
  for(let [l,r] of route.tubes)for(let d of [l,r])if(d>=lo&&d<hi){
    let f=route.frame(d),P=f.point;
    for(let k of[-1,1]){
     b.box(P(k*(w+7.85),4),mul(f.r,14.16),9.3,mul(f.f,9.7),poles);
     if(!night)for(const dir of [-1,1]){
      for(let i=0;i<5;i++){
       const x=k*(w+2.43+i*2.12),h=9.39-i*.725;
       b.box(P(x,h*.5,dir*4.84),mul(f.r,2.084),h,mul(f.f,.71),i%2?0x878685:0x77797c,20);
       b.box(P(x,h,dir*4.92),mul(f.r,2.11),.18,mul(f.f,.96),0xa29889)
      }
      b.box(P(k*(w+1.11),4.49,dir*5.05),mul(f.r,1.14),9.1,mul(f.f,1.16),0x455465,20);
      b.box(P(k*(w+.64),4.04,dir*5.67),mul(f.r,.169),7.71,mul(f.f,.097),0xffd891,15);
     }
     b.box(P(k*(w+.692),3.7),mul(f.r,.82),7.8,mul(f.f,2.8),rails);
     b.box(P(k*(w+.301),3.7,-1.45),mul(f.r,.28),7.4,mul(f.f,.08),yellow);
     for(let dir of [-1,1]){
       b.box(P(k*(w+.84),3.74,dir*4.941),mul(f.r,.193),7.37,mul(f.f,.14),night?0x45f5ff:0xffab45,15);
       for(let i=0;i<6;i++)b.box(P(k*(w+1.78),.72+i*.851,dir*4.929),mul(f.r,.463),.28,mul(f.f,.125),i%2?rails:yellow);
     }
    }
    b.box(P(0,10.22),mul(f.r,2*w+28),5.86,mul(f.f,9.62),poles);
    b.box(P(0,7.59),mul(f.r,2*w+1),.68,mul(f.f,11.46),rails);
    b.box(P(0,7.35),mul(f.r,2*w+1),.08,mul(f.f,11.55),night?0x79eaff:0xffe193,15);
    if(!night)for(let dir of [-1,1]){
     b.box(P(0,9.99,dir*4.93),mul(f.r,2*w+3.71),3.77,mul(f.f,.58),0x344151,20);
     b.box(P(0,11.98,dir*5.02),mul(f.r,2*w+4.16),.23,mul(f.f,1.38),0xbaa892);
     for(let k of [-1,1])for(let j=0;j<5;j++){
      const x=k*(5.66+j*.79);
      b.box(P(x,9.91,dir*5.28),mul(f.r,.54),1.91,mul(f.f,.29),0x16222e);
      b.box(P(x,8.53,dir*5.45),mul(f.r,.51),.139,mul(f.f,.06),0x76fff0,15)
     }
    }
    board(P(0,8.59,night?-4.94:-5.3),mul(f.r,10),2.4,5)
  }
  if(!secret&&id===0&&n===-1){for(let [d,x,h] of [[-79,12,11],[-54,11,10],[-43,9.5,12],[-24,11.27,10],[-6,10.9,11.55]])palm(d,x,h)}
  if(!showcase)for(let {d,x} of pads)if(d>=lo&&d<hi){
    for(let j=0;j<4;j++){
     let a=d+j*2.46,pt=(i,k,h=.044)=>route.xyz(a+k,x+i,h);
     b.face(pt(-1.83,-.2,.033),pt(1.83,-.2,.033),pt(1.83,2.26,.033),pt(-1.83,2.26,.033),night?0x164485:0x047cbe);
     for(let k of[-1,1]){b.face(pt(0,.83),pt(1.57*k,.04),pt(1.57*k,.93),pt(0,1.75),0x83ffff);b.face(pt(k*1.74,-.2),pt(k*1.84,-.2),pt(k*1.84,2.26),pt(k*1.74,2.26),0x26efff)}
    }
  }
  if(!secret&&(!route.book||showcase||lo<3000))buildLandmarks(route,lo,hi,b,s,showcase);
  // Gantries and checkered timing lines
  for(let d of (showcase?[]:route.signs))if(d>=lo&&d<hi){let f=route.frame(d),start=d===56,finish=d===route.length;
   for(let k of[-1,1]){let x=k*(w+.89);b.box(f.point(x,3.87),.483,8.09,.64,poles);b.box(f.point(x,2.6),.544,5.22,.71,start||finish?yellow:rails)}
   b.box(f.point(0,7.07),mul(f.r,w*2+2),.447,mul(f.f,.521),poles);
   if(start||finish){let ww=w*2+2.32;board(f.point(0,5.53,-.32),mul(f.r,ww*.57),3.12,start?8:9);
    for(let k of[-1,1]){board(f.point(ww*.391*k,5.53,-.344),mul(f.r,ww*.218),3.12,7);b.box(f.point(ww*.451*k,6.93,-.28),mul(f.r,.29),3.56,.47,yellow)}
    for(let x=-w;x<w-.01;x+=w/2)panel(route.xyz(d-.7,x,.022),route.xyz(d-.7,x+w/2,.022),route.xyz(d+.7,x+w/2,.022),route.xyz(d+.7,x,.022),7);
   }else{board(f.point(-4.11,5.72,-.34),mul(f.r,7.96),3.78,6);board(f.point(4.14,5.72,-.34),mul(f.r,7.72),3.78,6)}
   if(night)shadow(-w,d,w*2.3,1.88,.25)
  }
  if(!secret&&!night&&!dusk&&n%2===0){for(let i=0;i<2;i++){let o=route.xyz(lo+rand(0,80),rand(126,234),0);o[1]=-13.88;let h=rand(11,23);b.box(o,h*.73,.92,h*.22,0xf6fffa);b.rod(o,add(o,[0,h,0]),.132,poles);b.tri(add(o,[0,h,0]),add(o,[0,1,0]),add(o,[h*.42,1.04,0]),0xfffbed);b.tri(add(o,[-.44,h*.89,0]),add(o,[-.44,1,0]),add(o,[-h*.3,1.1,0]),0xff5435)}}
  return [[...b.pack(),new Float32Array(b.trees||[]),new Float32Array(b.garden||[])],s.i.length?s.pack():null]
 }
 return build
}
