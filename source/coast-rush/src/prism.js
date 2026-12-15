// Prism E-X. The wheel centres match the shared suspension rig. The shell is lofted
// from the keel, shoulder, glass and dorsal profiles rather than a scaled saloon.
import {Batch,add,cos,sin,PI,TAU,lerp,mix,clamp,tint} from './core.js';
const ivory=0xffffff,black=0x060a13,carbon=0x222f40,smoke=0x1a2935,edge=0x55758a,glass=0x92adc6,ice=0x38f6ff,red=0xff1727,amber=0xff8121;
const sides=[-1,1];
export function prism(b,hd,{steps,sheet,panel,path,mark}){
 const sections=[
 // z, half span, centre height, shoulder, waist, screen width
 [-2.39,.81,.39,.393,.292,.51],[-2.326,.953,.409,.441,.317,.56],[-2.1,1.003,.505,.588,.346,.597],[-1.888,1.033,.605,.742,.363,.656],
 [-1.738,1.058,.682,.813,.398,.679],[-1.42,1.076,.768,.864,.438,.702],[-1.12,1.049,.854,.833,.482,.72],
 [-.851,1.02,.933,.802,.515,.721],[-.61,1.001,1.019,.785,.539,.707],[-.405,.984,1.099,.781,.559,.678],
 [-.172,.966,1.117,.771,.578,.651],[.126,.968,1.145,.774,.598,.636],[.474,.991,1.139,.798,.634,.625],
 [.752,1.034,1.109,.845,.665,.654],[.946,1.068,1.034,.882,.686,.673],[1.34,1.114,.931,.934,.717,.752],
 [1.654,1.113,.874,.926,.73,.796],[1.93,1.083,.847,.889,.731,.791],[2.15,1.038,.826,.856,.717,.779],[2.292,.971,.795,.818,.695,.754]];
 const sample=z=>{
  let j=1;while(j<sections.length-1&&sections[j][0]<z)j++;
  const a=sections[j-1],b=sections[j],e=sections[Math.max(0,j-2)],f=sections[Math.min(j+1,sections.length-1)],k=b[0]-a[0],v=clamp((z-a[0])/k),vv=v*v;
  return a.map((x,i)=>lerp(x,b[i],vv*(3-2*v))+(b[i]-e[i])*k/(b[0]-e[0])*v*(1-v)**2+(f[i]-x)*k/(f[0]-a[0])*vv*(v-1))
 };
 const cache=new Map(),get=z=>{let m=cache.get(z);if(!m){m=sample(z);cache.set(z,m)}return m};
 const row=(s,z)=>{
  const [,w,y,h,l,r]=get(z),high=Math.max(0,y-h),fold=.043*Math.max(0,1-Math.abs(z)*.49),bend=.164*clamp((-z-1.98)/.41)**2-.128*clamp((z-1.905)/.387)**2;
  const v=(x,y)=>[s*x,y,z+bend*(x/w)**3];
  return [v(0,y),v(r*.47,y-.009-high*.023),v(r*.842,y-.031-high*.083),v(r,y-.056-high*.147),v(r+.037,y-.072-high*.193),v(w*.803,h-.03+high*.044),v(w*.851,h+.006),v(w*.94,h-.011),v(w,h-.049),v(w+.008,Math.max(l+.017,h-.104)),v(w-.016,Math.max(l+.001,h-.133)),v(w-.031,l-.007),v(w-.098-fold,.177),v(w-.038,.091),v(w*.53,.086)]
 };
 const zones=sections.map(s=>s[0]);const Z=[];
 for(let i=1;i<zones.length;i++)Z.push(...steps(hd?5:2,zones[i-1],zones[i]).slice(0,-1));Z.push(2.292);


 for(let s of sides){
  const P=(x,y,z)=>[s*x,y,z],at=(u,z)=>{const line=row(s,z),j=Math.floor(u);return j===u?line[j]:mix(line[j],line[j+1],u-j)};
  // Discontinuous crease normals separate curved panels from the cut-glass sides.
  for(let [lo,hi] of [[0,3],[3,4],[4,5],[5,6],[6,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14]]){
   let us=steps(hi-lo,lo,hi),segments=[0];let paint=(z)=>{
    if(lo>=12)return 8;
    if(lo===9)return 8;
    if(lo===4)return z>-.89&&z<.76?2:1;
    if(lo<=3&&z> -1.33&&z<1.644)return (lo===3||z>.627)?8:2;
    return 1
   };
   for(let i=1;i<Z.length;i++)if(paint(Z[i])!==paint(Z[i-1])||i===Z.length-1)segments.push(i);
   for(let k=1;k<segments.length;k++){
    let sec=Z.slice(segments[k-1],segments[k]+1),t=paint(sec[0]);
    sheet(b,us,sec,at,t===2?glass:t===8?carbon:ivory,t)
   }
  }
  const stroke=(u,a,c,r,clr,t,k=0)=>{let pts=steps(hd?28:12,a,c).map(z=>add(at(u,z),[0,k,0]));for(let i=1;i<pts.length;i++)b.rod(pts[i-1],pts[i],r,clr,t,5)};
  stroke(3.13,-1.83,1.747,.011,0x87ffff,11,.012);
  stroke(3.59,-1.11,1.366,.014,carbon,8,.009);
  stroke(6.025,-2.239,2.198,.0095,ice,11,.007);
  stroke(9.83,-2.393,2.268,.009,0x1daec7,12,.006);
  // Octagonal fender rails and aero discs surround the cutouts in the side skins.
  for(const ax of [-1.383,1.366]){
    let angles=[-.001,...steps(hd?20:10,0,PI),PI+.001];
    const arch=(j,a)=>{let r=[.39,.394,.415,.44][j],z=ax+r*cos(a),y=a<0||a>PI?.114:.37+r*sin(a);return P(get(z)[1]+[-.25,.023,.035,.003][j],y,z)};
    for(let j=0;j<3;j++)sheet(b,[j,j+1],angles,arch,j===0?black:j===1?carbon:ivory,j===0?0:j===1?8:1);
    b.box(P(.687,.366,ax),.062,.61,.81,black);
    if(hd)for(let a=0;a<6;a++){
      let z=ax-.24+.079*a;
      panel(b,P,[[get(z)[1]-.125,get(z)[3]+.001,z],[get(z)[1]-.014,get(z)[3]-.036,z+.032],[get(z)[1]-.014,get(z)[3]-.035,z+.043],[get(z)[1]-.127,get(z)[3]+.001,z+.016]],smoke,8)
    }
   }
   const D=(z,y,k=0)=>P(get(z)[1]+k,y,z);
   panel(b,D,[[-.94,.15,.024],[-.865,.55,.021],[.633,.59,.018],[.879,.144,.032]],0x192736,8);
   panel(b,D,[[-.92,.18,.03],[-.88,.561,.034],[-.366,.696,.023],[.495,.602,.041]],0xb6c5d8,1);
   panel(b,D,[[-.92,.169,.034],[.486,.596,.043],[.589,.578,.076],[-.66,.126,.06]],0xc8deef,1);
   panel(b,D,[[-.388,.156,.065],[.419,.622,.081],[.831,.692,.037],[.731,.149,.051]],0x233447,9);
   path(b,D,[[-.978,.115,.037],[-.765,.099,.045],[.336,.094,.089],[.856,.133,.064]],.034,carbon,8);
   path(b,D,[[-.92,.145,.056],[-.735,.131,.066],[.336,.121,.091],[.899,.176,.064]],.013,ice,11);
   for(let i=0;i<8;i++){
     const z=-.381+i*.123,top=.29+i*.048;
     path(b,D,[[z,.178,.094],[z+.295,top,.106]],i===7?.014:.009,i>5?0x66ebff:amber,11,5)
   }
   path(b,D,[[-.827,.479,.054],[-.613,.568,.071],[.224,.703,.023],[.831,.737,.019]],.009,black,0);
   path(b,D,[[-.741,.513,.065],[-.578,.571,.072]],.0095,amber,11);
   // Digital mirror pod on an inward swept stalk
   b.rod(P(.789,.79,-.427),P(1.007,.865,-.514),.025,smoke,8,6,.021);
   b.box(P(1.036,.879,-.538),.141,.045,.147,edge,3);b.box(P(1.035,.874,-.614),.147,.015,.011,ice,11);
   const front=(x,y,z=0)=>P(x,y,-2.399+.163*(x/.818)**3-z);
   const back=(x,y,z=0)=>P(x,y,2.296-.129*(x/.973)**3+z);
   for(let end of [-1,1]){
    const z=end<0?-2.39:2.292,skin=row(s,z);
    for(let j=0;j<skin.length-1;j++)b.tri(P(0,end<0?.274:.49,z),skin[j],skin[j+1],0x253646,8);
    b.tri(P(0,.079,z),skin.at(-1),P(0,end<0?.274:.49,z),black,0);
   }
   // Splitter tip with inset corner accents, open carbon blades and a continuous laser seam
   const profile=(u,v)=>front(u*(.817+.059*(1-v)),.136+.247*v-.028*u,.042+.057*(1-v));
   sheet(b,steps(15),[0,.39,.77,1],profile,0x182738,8);
   panel(b,P,[[0,.097,-2.54],[.703,.091,-2.427],[.965,.151,-2.202],[.531,.121,-2.14]],carbon,8);
   panel(b,P,[[.786,.094,-2.381],[1.045,.108,-2.032],[1.039,.249,-2.183],[.803,.312,-2.268]],0x687c8e,3);
   sheet(b,steps(16),[0,1],(u,v)=>front(.16+u*.653,.321+.016*v+.016*u,.067),0xb6fbff,11);
   path(b,P,[[.089,.139,-2.493],[.609,.152,-2.441],[.873,.251,-2.314],[1.009,.381,-2.083]],.019,ice,11);
   // Swept floating front fenders and gunmetal contrast scallops.
   const blade=(u,v)=>add(at(7.92+v*.88,-2.3+u*.527),[.014*s,.012,0]);
   sheet(b,steps(18),[0,1],blade,0x172733,8);
   sheet(b,steps(18),[.19,.278],(u,v)=>add(blade(u,v),[.006*s,.001,0]),ice,11);
   path(b,P,[[.489,.365,-2.427],[.799,.39,-2.312],[.994,.46,-2.162]],.021,0xa9ffff,11);
   path(b,P,[[.034,.387,-2.425],[.381,.388,-2.407]],.0075,0xff8f4a,12);
   for(let j=0;j<4;j++)b.box(P(.675+j*.043,.367+j*.004,-2.377+j*.018),.033,.025,.027,ivory,11);
   const cut=(u,v)=>back(u*.972,.16+v*.56+.035*u,.043);
   sheet(b,steps(16),[0,.48,.94,1],cut,0x333846,9);
   sheet(b,steps(15),[0,1],(u,v)=>back(u*.972,.587+v*.135+.025*u,.053),carbon,8);
   for(let j=0;j<2;j++){
    const outline=[[0,.589],[.389,.586],[.525,.631],[.883,.682],[.977,.734]];
    let arr=outline.map(([x,y])=>[x,y+.049*j,.076]);path(b,back,arr,j?.015:.009,j?0xff102d:0xff3433,4,7);
   }
   path(b,back,[[.469,.368,.085],[.85,.422,.085],[.931,.548,.075]],.013,ice,11);
   for(let j=0;j<5;j++){
    let u=.52+j*.068;b.rod(back(u,.479+.011*j,.081),back(u+.063,.559+.011*j,.079),.019,0xfc382d,4,6)
   }
   path(b,P,[[.991,.692,2.122],[1.086,.715,1.905],[1.105,.724,1.81]],.014,red,4);
   for(let i=0;i<4;i++){
     let z=1.908+i*.077;
     path(b,D,[[z,.198,-.001],[z+.048,.491,.012]],.008,0x688395,8,5)
   }
   for(let j of [.167,.34,.54,.788,.9])panel(b,back,[[j,.053,.204],[j,.117,.234],[j,.302,.089],[j,.086,-.138]],carbon,8);
   for(let i=0;i<3;i++)sheet(b,steps(8),[0,1],(u,v)=>back(.57+u*.29,.214+i*.049+v*.012,.131),i===1?0xd7fcff:ice,11);
   sheet(b,steps(8),[0,1],(u,v)=>back(.557+u*.329,.191+v*.152,.116),0x141e2a,8);
   for(let j=0;j<5;j++){
    const z=.781+.169*j;
    sheet(b,steps(8),[0,1],(u,v)=>add(at(3.54*u,z+v*.116),[0,.017+.022*(1-v),0]),carbon,8);
   }
   path(b,P,[[.7,.909,1.4],[.928,.977,1.844],[.996,.872,2.223]],.032,smoke,3);
 }
 b.box([0,.141,0],1.69,.098,4.61,black);b.box([0,.239,2.351],.921,.276,.072,carbon,8);
 mark(b,1,(u,v)=>[(u-.5)*.51,.463+(v-.5)*.058,2.368],6);
 mark(b,0,(u,v)=>[(u-.5)*.36,.282+(v-.5)*.158,2.399],5);
 b.wingStart=b.wingEnd=b.p.length/3;return b
}
export function aeroWheel(b,hd,{annulus}){
 const F=(x,y,z)=>[z,x,y],n=hd?56:22;
 for(let [ro,ri,z,e,c,t] of [[.284,.266,.168,.184,0x788994,3],[.27,.249,.181,.175,0x0a1721,8],[.249,.229,.175,.172,0x38d6f1,12],[.229,.136,.172,.177,0x334752,3],[.135,.098,.183,.191,0x0d1723,8],[.099,0,.191,.192,0x253142,3],[.093,.084,.194,.194,ice,11]])annulus(b,F,0,0,ro,ri,z,e,c,t,n);
 for(let i=0;i<13;i++){
  let a=TAU*i/13,A=(q,r,z)=>F(cos(a+q)*r,sin(a+q)*r,z);
  b.face(A(0,.132,.188),A(.129,.139,.19),A(.327,.252,.184),A(.12,.249,.184),i%3?0x122031:0x879fac,i%3?8:3);
  if(i%4===0)b.face(A(.074,.14,.19),A(.125,.14,.19),A(.309,.228,.193),A(.28,.228,.193),ice,12);
 }
}
