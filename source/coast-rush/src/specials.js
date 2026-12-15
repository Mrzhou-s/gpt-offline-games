import {TAU,PI,add,mix,sin,cos,lerp} from './core.js';
const shell=0xffffff,carbon=0x2a3546,black=0x0b101c,gold=0xf6bb6a;
export function coachDetails(b,model,top,hd,{sheet,steps,annulus,mark}){
 if(model===6){
  // Chrome-framed driving lamps and twin raised fender spines.
  for(const s of [-1,1]){
   const p=(x,y,z)=>[s*x,y,z];
   const F=(x,y,z)=>p(.681+x,.634+y,-2.346-z);
   for(const [a,c,d,t] of [[.154,.13,gold,3],[.13,.108,black,8],[.107,.078,0xfffacc,7],[.078,0,0xd7e9f7,2]])
    annulus(b,F,0,0,a,c,.052,.061,d,t,hd?36:14);
   for(let i=0;i<22;i++){
    const point=u=>top(.66*s,-2.12+u*1.31,.017);
    b.rod(point(i/22),point((i+1)/22),.012,gold,3,5)
   }
   const end=u=>top(u*s,2.138,.04);
   sheet(b,steps(15),[0,1],(u,v)=>add(end(.96*u),[0,v*.067,.146*v]),shell,1);
   for(const j of [0,1,2])b.rod(p(.978,.466,-.746+j*.087),p(.977,.589,-.679+j*.087),.019,gold,3,5);
   b.rod(p(.09,.193,2.398),p(.846,.193,2.277),.027,0xdce7f4,3,7);
  }
  for(let j=-6;j<=6;j++)b.rod([.069*j,.185,-2.398],[.069*j,.41,-2.394],.008,0xd2d0bb,3,4)
 }
 if(model===7){
  for(const s of [-1,1]){
   const p=(x,y,z)=>[s*x,y,z];
   for(let z of [-.282,.88])b.rod(p(.53,1.462,z),p(.554,1.681,z),.035,black,0,7);
   b.rod(p(.55,1.666,-.46),p(.55,1.666,1.18),.041,carbon,8,8);
   for(let j=0;j<2;j++){
    const F=(x,y,z)=>p(.165+j*.31+x,.809+y,-2.385-z);
    annulus(b,F,0,0,.151,0,-.123,-.123,black,0,18);
    annulus(b,F,0,0,.151,.134,-.122,.059,carbon,8,22);
    annulus(b,F,0,0,.134,.111,.059,.063,gold,3,24);
    annulus(b,F,0,0,.111,0,.064,.069,0xffbd63,7,24)
   }
   b.rod(p(.105,.182,-2.482),p(.899,.246,-2.374),.044,carbon,8,8);
   b.rod(p(.899,.246,-2.374),p(.978,.618,-2.193),.041,carbon,8,8);
   b.rod(p(.741,.887,2.122),p(.791,1.208,2.291),.036,carbon,8,7);
   for(let z of [-.927,1.798])b.box(p(.914,.252,z),.319,.36,.034,0xcb391d);
   b.box(p(.53,1.729,.42),.056,.135,1.48,black)
  }
  for(let j=0;j<7;j++)b.box([0,1.673,-.393+j*.247],1.209,.049,.056,0x6b7278,3);
  b.box([0,1.755,.381],.945,.165,.814,0x475160,8);
  b.box([0,1.733,-.406],1.24,.158,.143,0x111629);
  for(let j=-7;j<=7;j++)b.box([.076*j,1.733,-.481],.063,.088,.036,j%2?0xffd05e:0xfff3cf,7);
  b.box([0,1.229,2.284],1.957,.064,.414,carbon,8);
  b.box([0,1.232,2.499],1.92,.028,.012,0xff730f,4)
 }
 if(model===8){
  // Single-seat endurance racer with a glass teardrop, dorsal fin and suspended aerofoil.
  const dome=(u,v,k=0)=>{
   const a=sin(PI*v)**.68,x=.538*cos(u)*a;
   return [x,.726+(.496+k)*sin(u)*a+.054*a,-1.261+v*2.614]
  };
  sheet(b,steps(hd?32:12,0,PI),steps(hd?37:14),dome,0xb7dce6,2);
  for(let s of [-1,1]){
   const p=(x,y,z)=>[s*x,y,z];
   sheet(b,steps(8),steps(14),(u,v)=>dome(PI*(s>0?.09:.91)+u*.048,.08+v*.826,.024),0x44dfef,11);
   const f=(u,v)=>p(.012+v*.047,.916+v*(.53-.29*u),.12+1.998*u+.26*v);
   sheet(b,steps(10),[0,1],f,shell,1);
   sheet(b,steps(10),[.917,1],(u,v)=>add(f(u,v),[s*.003,0,0]),0x25f5c5,11);
   b.rod(p(.626,.749,1.814),p(.639,1.18,2.083),.046,black,8,7);
   b.face(p(1.073,1.087,1.799),p(1.073,1.347,2.071),p(1.073,1.347,2.41),p(1.073,1.073,2.41),carbon,8);
   b.rod(p(1.073,1.345,2.071),p(1.073,1.345,2.41),.014,0x3cfbdb,11,4);
   b.rod(p(.954,.155,-.864),p(.97,.158,.812),.012,0x45fce8,11,5);
   b.rod(p(.574,.518,-2.352),p(.937,.544,-2.185),.017,0x62eeff,11,6);
   for(let i=0;i<5;i++)b.rod(p(.397+i*.111,.592,2.374-.014*i),p(.478+i*.111,.674,2.37-.014*i),.017,0xff1261,4,5)
  }
  b.box([0,1.18,2.128],2.166,.044,.476,carbon,8);
  b.box([0,1.242,2.328],2.136,.064,.114,shell,1);
  mark(b,2,(u,v)=>[(u-.5)*1.105,1.242+(v-.5)*.052,2.39],10)
 }
}
