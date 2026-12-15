/* MOONFALL / Orbit. Units: metres, seconds; east +x, up +y, north -z.
   No DOM, wall clock, random system state or authored playback positions. */
(function(root){
'use strict';
const HZ=120, DT=1/HZ, DEG=Math.PI/180, G=1.62, DEADLINE=150*HZ, LOCK=3*HZ;
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const smooth=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
const mix=(a,b,u)=>a+(b-a)*u;
function rng(seed){let s=seed|0;return ()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296}}
const missions=[
 {name:'曙光基地',en:'AURORA',code:'01',seed:3927,tag:'常规进近',brief:'穿过环形山平原，降落在橙色信标围起的主平台。',
  x:-106,y:151,z:348,vx:6.3,vy:-9.2,vz:-21.8,fuel:100,time:32,rad:14,sun:[-.83,.37,.47],fault:0},
 {name:'环壁隘口',en:'CALDERA',code:'02',seed:19107,tag:'越岭进近',brief:'沿途有一道高于正常下降航线的山脊。注意离地净空，越过山脊再下降。',
  x:164,y:139,z:464,vx:-9,vy:-5.8,vz:-24.6,fuel:98,time:37,rad:11,sun:[.95,.26,.33],fault:0},
 {name:'永夜前哨',en:'UMBRA',code:'03',seed:82943,tag:'应急进近',brief:'任务计时 11 秒时引擎将强制断推 3 秒。穿越暗区，保留足够的制动余量。',
  x:-132,y:170,z:323,vx:9,vy:-11.7,vz:-21.3,fuel:74,time:29,rad:9,sun:[-.87,.127,-.44],fault:11*HZ}
];
// The central terrain is a regular triangular lattice. Beyond the flight box the
// same grid fans out into a distant horizon. No hidden flat collision surface.
const HALF=260, N=HALF*2+1, CELL=4, EDGE=200, LIMITS={pos:732,high:720,v:2,h:1.25,tilt:7};
function buildTerrain(site){
 const m=missions[site],rnd=rng(m.seed),height=new Float32Array(N*N),axis=new Float32Array(N),field=Float32Array.from({length:65536},()=>2*rnd()-1);
 const row=(i,j)=>(i&255)+((j&255)<<8);
 function noise(x,z){
   const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u*=u*(3-2*u);v*=v*(3-2*v);
   return mix(mix(field[row(i,j)],field[row(i+1,j)],u),mix(field[row(i,j+1)],field[row(i+1,j+1)],u),v);
 }
 for(let i=0;i<N;i++){const a=i-HALF;axis[i]=a*CELL+Math.sign(a)*Math.max(0,Math.abs(a)-EDGE)**2*1.91}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const x=axis[i],z=axis[j],d=Math.hypot(x,z),p=site*23;
   let u=(x+z*.35)/392+p+3.27,v=(z-x*.35)/392+24.95;
   const ridge=smooth(510,1500,d),distant=smooth(1300,4700,d);
   const fade=smooth(625,1620,d);
   let rolls=0,f=1,k=1;for(let t=0;t<7;t++){
     const n=noise(u*f,v*f);
     rolls+=k*mix(n,.52-Math.abs(n)*1.28,ridge*.58); f*=2.09;k*=.51;
   }
   const broad=noise(x/1380+p+18.19,z/1380+6.33)+.36*noise(x/712+1.82,z/807+7.52);
   let y=-5+(8.5+ridge*40)*rolls + ridge*62 + distant*107 + (ridge*148+distant*195)*broad;
   y+=fade*noise(x/199,z/199)*17;
   if(site===1){
     const offset=z-233+.235*x+noise(x*.01,z*.008)*12;
     const wall=Math.exp(-offset*offset/3350)*smooth(396,45,Math.abs(x-89));
     y+=wall*(109+14*noise(x*.023,z*.016)+noise(x*.08,z*.08)*4);
   }
   if(site===2)y+=Math.exp(-(((x-245)/187)**2+((z+152)/352)**2))*105;
   height[j*N+i]=y;
 }
 function pit(x,z,r,deep){
   const left=Math.max(0,Math.floor((x-r*1.6)/CELL)+HALF),right=Math.min(N-1,Math.ceil((x+r*1.6)/CELL)+HALF);
   const back=Math.max(0,Math.floor((z-r*1.6)/CELL)+HALF),front=Math.min(N-1,Math.ceil((z+r*1.6)/CELL)+HALF);
   const stretch=.9+rnd()*.2;
   for(let j=back;j<=front;j++)for(let i=left;i<=right;i++){
     let u=(axis[i]-x)/r,v=(axis[j]-z)/r,l=Math.sqrt(u*u+v*v*stretch);
     if(l>1.55)continue;
     l+=noise(u*3+13,v*3+14)*.04;
     height[j*N+i]+=r*deep*(.103*Math.exp(-(((l-1)/.19)**2))-.227*clamp(1-(l/.914)**2));
   }
 }
 for(let i=0;i<1060;i++)pit((rnd()-.5)*1570,(rnd()-.5)*1570,6+Math.pow(rnd(),6)*76,.55+rnd()*.62);
 for(const [x,z,r] of [[-208,107,98],[103,94,61],[-45,178,31],[-123,-168,104],[210,-62,64],[52,209,38],[108,301,78],[-246,329,59]])pit(x,z,r,1.2);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const x=axis[i],z=axis[j],d=Math.sqrt(x*x+z*z);
   height[j*N+i]=mix(-.78,height[j*N+i],smooth(m.rad+15,site===1?58:80,d));
   if(Math.abs(x)<98&&z<1&&z>-118){
     const plinth=Math.max(smooth(30,10,Math.abs(z+50))*smooth(36,14,Math.abs(x+45)),smooth(36,15,Math.abs(z+71))*smooth(40,18,Math.abs(x-52)));
     height[j*N+i]=mix(height[j*N+i],-2.8,plinth);
   }
 }
 // Matching diagonal to mesh triangles (00,01,10) and (10,01,11).
 function floor(x,z){
   const u=clamp(x/CELL+HALF,0,N-1.001),v=clamp(z/CELL+HALF,0,N-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,t=j*N+i;
   return a+b<1?height[t]*(1-a-b)+height[t+1]*a+height[t+N]*b:
     height[t+N+1]*(a+b-1)+height[t+1]*(1-b)+height[t+N]*(1-a);
 }
 return {site,m,height,axis,N,CELL,floor,surface:(x,z)=>x*x+z*z<=m.rad*m.rad?0:floor(x,z)};
}
const keys={west:1,east:2,north:4,south:8,up:16,down:32,cut:64};
const AUTO=0,AID=1,DIRECT=2;
const PAD_FEET=2.48, HUB=2.92;
const feet=[[-PAD_FEET,-PAD_FEET],[PAD_FEET,-PAD_FEET],[-PAD_FEET,PAD_FEET],[PAD_FEET,PAD_FEET]];
const tilt=s=>Math.acos(clamp(Math.cos(s.r)*Math.cos(s.p),-1,1))/DEG;
const planar=s=>Math.hypot(s.vx,s.vz);
function contacts(w,s){
 const cr=Math.cos(s.r),sr=Math.sin(s.r),cp=Math.cos(s.p),sp=Math.sin(s.p);
 let gap=Infinity,on=0,hit=-1,reach=0;
 // Same Rx(p) Rz(r) matrix as the rendered leg assembly, about the thrust hub.
 for(let i=0;i<4;i++){
   const [dx,dz]=feet[i],u=sr*dx-cr*HUB;
   const x=s.x+cr*dx+sr*HUB, y=s.y+HUB+cp*u-sp*dz, z=s.z+sp*u+cp*dz;
   const d=x*x+z*z,inside=d<=w.m.rad**2;
   if(inside)on++;reach=Math.max(reach,d);
   const clearance=y-(inside?0:w.floor(x,z));
   if(clearance<gap){gap=clearance;hit=i}
 }
 const belly=s.y+1.1-w.surface(s.x,s.z);
 if(belly<gap){gap=belly;hit=4}
 return {gap,on,hit,reach:Math.sqrt(reach)};
}
const capacity=s=>7.75/(1+s.fuel*.0023);
function create(w){
 const {x,y,z,vx,vy,vz,fuel,time}=w.m;
 const s={x,y,z,vx,vy,vz,r:.05,p:.105,wr:0,wp:0,throttle:0,fuel,n:0,t:time,cut:0,cuts:0,last:-1,boost:false,mode:AUTO,end:'',gap:0,on:0,hit:-1,avoid:false};
 const g=guide(w,s,0);s.throttle=g.throttle;s.gap=contacts(w,s).gap;return s;
}
// Replan after a pilot hand-off or a main-engine restart. No position/velocity edits.
function plan(s){
 const d=Math.hypot(s.x,s.z), speed=planar(s);
 const vertical=Math.max(2.7,Math.sqrt(Math.max(0,s.y)*4.8),1.9*s.y/(Math.max(3,-s.vy)+2.2));
 const lateral=Math.max(Math.sqrt(1.62*d),1.62*d/(speed+3))+Math.min(6,1+speed*.36);
 return clamp(Math.max(vertical,lateral),3,43);
}
function guidance(w,s){
 const r=Math.hypot(s.x,s.z),sd=Math.max(.001,r);
 // Velocity field terminates in a damped positional servo; radial braking is
 // feed-forward, so the target is reached with little residual side motion.
 const decel=w.site===1 ? .662 : .855;
 const speed=Math.sqrt(2*decel*sd),v=Math.min(speed,sd*.89,26),ux=s.x/sd,uz=s.z/sd;
 const closing=-ux*s.vx-uz*s.vz;
 const brake=clamp(closing/Math.max(speed,1),0,1.55)*decel*smooth(1,5,r)*smooth(27,25,speed);
 let ax=-1.27*(v*ux+s.vx)+brake*ux,az=-1.27*(v*uz+s.vz)+brake*uz;
 const remaining=Math.max(1.8,s.t,Math.sqrt(2.36*r)+2.3,Math.sqrt(Math.max(0,s.y)*2.6));
 const descent=clamp((2*s.y-.69*remaining)/remaining,.69,15);
 let ay=clamp((descent-.69)/remaining,0,1.6)+1.16*(-descent-s.vy);
 if(s.y<3&&r<9)ay=2.1*(-.72-s.vy);
 if(s.y<3.5&&r<6){const q=smooth(.5,3.5,s.y);ax*=q;az*=q}
 let avoid=false;
 if(r>w.m.rad*.55||s.y<0){
   for(let i=1;i<=12;i++){
     const d=i*.67, x=s.x+(s.vx+.5*clamp(ax,-.91,.91)*d)*d,z=s.z+(s.vz+.5*clamp(az,-.91,.91)*d)*d;
     const safe=smooth(w.m.rad*.55,68,Math.hypot(x,z));
     if(safe<.001)continue;
     const needed=2*(w.surface(x,z)+safe*16-s.y-s.vy*d)/(d*d);
     if(needed>ay){ay=needed;avoid=true}
   }
 }
 // Preserve lateral authority while gliding down from a crest.
 ay=Math.max(ay, Math.min(1.165,Math.hypot(ax,az)*1.475)-G);
 return {ax,az,ay,avoid};
}
function guide(w,s,k){
 let x=Number(!!(k&2))-Number(!!(k&1)),z=Number(!!(k&8))-Number(!!(k&4));
 const len=Math.max(1,Math.hypot(x,z));x/=len;z/=len;
 if(s.mode===DIRECT)return {r:-x*32*DEG,p:z*32*DEG,throttle:k&16?1:0,avoid:false};
 const a=s.mode===AUTO?guidance(w,s):{
   ax:(x*6-s.vx)*1.05,az:(z*6-s.vz)*1.05,
   ay:1.75*((k&16?3.6:k&32?-6:-Math.min(1.1,.65+Math.max(0,s.gap)*.07))-s.vy),avoid:false
 };
 let ay=Math.max(.04,G+a.ay), lateral=Math.hypot(a.ax,a.az);
 const lim=Math.tan(DEG*(s.mode===AUTO?35:31)),m=Math.min(1,lim*ay/(lateral||.1));
 const p=Math.atan2(a.az*m,ay),r=Math.atan2(-a.ax*m,Math.hypot(ay,a.az*m));
 return {r,p,throttle:clamp(ay/Math.max(.63,Math.cos(s.r)*Math.cos(s.p))/capacity(s)),avoid:a.avoid};
}
function issues(s){
 const a=[];if(s.on!==4||s.hit===4)a.push('zone');if(Math.abs(s.vy)>LIMITS.v)a.push('v');if(planar(s)>LIMITS.h)a.push('h');if(tilt(s)>LIMITS.tilt)a.push('tilt');return a;
}
function advance(w,s,cmd){
 if(s.end)return s;
 const mode=cmd>>7;
 if(mode!==s.mode){s.mode=mode;if(mode===AUTO)s.t=plan(s)}
 if(((cmd&64)&&!s.cut||w.m.fault&&s.n===w.m.fault)&&s.fuel>0){s.cut=LOCK;s.cuts++;s.last=s.n;s.throttle=0}
 const g=guide(w,s,cmd);s.avoid=g.avoid;
 s.wr=clamp(s.wr+(90*(g.r-s.r)-17*s.wr)*DT,-1.16,1.16);
 s.wp=clamp(s.wp+(90*(g.p-s.p)-17*s.wp)*DT,-1.16,1.16);
 s.r+=s.wr*DT;s.p+=s.wp*DT;
 s.throttle=s.cut?0:clamp(s.throttle+clamp(g.throttle-s.throttle,-DT*6.5,DT*4.6),0,Math.min(1,s.fuel/(DT*5.35)));
 const F=capacity(s)*s.throttle,vertical=F*Math.cos(s.r);
 const ax=-F*Math.sin(s.r),ay=vertical*Math.cos(s.p)-G,az=vertical*Math.sin(s.p);
 s.x+=(s.vx+.5*ax*DT)*DT;s.y+=(s.vy+.5*ay*DT)*DT;s.z+=(s.vz+.5*az*DT)*DT;
 s.vx+=ax*DT;s.vy+=ay*DT;s.vz+=az*DT;
 s.fuel=Math.max(0,s.fuel-5.35*DT*s.throttle);s.t-=DT;++s.n;
 if(s.cut&&--s.cut===0&&s.mode===AUTO)s.t=plan(s);
 const c=contacts(w,s);s.gap=c.gap;
 if(c.gap<=0){
   s.y-=c.gap;s.gap=0;s.on=c.on;s.hit=c.hit;
   s.end=issues(s).length?'miss':'land';
 }else if(s.n>=DEADLINE||Math.abs(s.x)>LIMITS.pos||Math.abs(s.z)>LIMITS.pos||s.y>LIMITS.high)s.end='out';
 if(s.end)s.throttle=0;
 return s;
}
function predict(w,state,cmd=state.mode<<7,seconds=65){
 const s={...state},path=[{...s}],stop=s.n+Math.round(seconds*HZ);let min=Infinity;
 while(!s.end&&s.n<stop){advance(w,s,cmd&~64);if(s.n%36===0||s.end)path.push({...s});if(Math.hypot(s.x,s.z)>w.m.rad+12)min=Math.min(min,s.gap)}
 return {path,s,min};
}
const api={missions,HZ,DT,LOCK,G,DEADLINE,DEG,LIMITS,AUTO,AID,DIRECT,HUB,PAD_FEET,feet,keys,rng,mix,clamp,smooth,buildTerrain,create,contacts,plan,tilt,planar,advance,issues,predict};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Orbit=api;
})(globalThis);

