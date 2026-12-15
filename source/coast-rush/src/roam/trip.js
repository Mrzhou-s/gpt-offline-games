import {endNode,makeCrossing} from './crossing.js';
import {sin,cos,smooth,clamp,lerp,damp} from '../core.js';
import {spots,distance,angleDiff,closest,climate,itinerary,WORLD,field,nearby,nearestRoad} from './atlas.js';
import {footprint} from './contact.js';

const heights=[4,16,9,23,6,6,18,16,5];
export function elevation(x,z){
 const c=climate(x,z);
 return Math.max(2.6,field(c,heights)+2.23*sin(x*.0082+z*.004)+1.43*cos(z*.0121-x*.006)+.54*sin(x*.026-z*.012))
}
export function basin(x,z){
 // Irregular bays interleave the same road grid. Roads over them become bridges.
 const shore=sin(.019*x+.012*z)*9+7*cos(.031*z);
 let depth=0;
 for(const [a,b,rx,rz] of lakes){
  if(Math.abs(x-a)>rx+61||Math.abs(z-b)>rz+61)continue;
  depth=Math.max(depth,smooth(clamp((1-Math.hypot((x-a)/rx,(z-b)/rz))*Math.min(rx,rz)/52+.44+shore/52)))
 }
 return depth
}
export const lakes=[
 [-2360,-2568,253,409],[-1690,-2820,366,230],[-2160,-2220,416,584],[-3030,-3320,746,388],[-3800,-1910,642,493],
 [3060,-2140,453,625],[3540,-2880,531,490],[1950,-3150,580,397],
 [122,58,194,81],[1038,226,279,208],[333,310,315,457],[736,-315,455,351],[-567,686,405,429],
 [2900,440,347,662],[3440,-308,540,414],[1970,732,448,395],
 [2768,2677,208,222],[3060,2180,432,713],[3550,2850,562,480],[2050,3194,617,550],[3100,3900,986,554],
 [-1860,628,332,461],[-3000,-397,273,269],[-460,2130,376,441],[533,3190,450,312],
 [-864,-3110,292,391],[458,-2020,291,340],[-3290,3100,439,282]
];
export function surface(x,z,near=closest(x,z)){
 const gap=near?near.gap-near.edge.w:70;
 const roll=smooth(clamp((gap-11)/30));
 const relief=(7+4*sin(.021*x)+4*cos(.023*z)+3*sin(.033*(x-z)))*roll;
 const lake=basin(x,z);
 const road=elevation(x,z);
 return {road,ground:lerp(road+relief,-3.9,lake),gap,lake}
}
// The render mesh and all contact queries use these same vertices and diagonals.
// Shoreline cells refine both sides of a shared edge using the same heights.
export const groundStep=12;
const groundCache=new Map(),cells=new Map();
function cached(map,key,make,limit){
 let v=map.get(key);
 if(v===undefined){
  if(map.size>=limit)map.delete(map.keys().next().value);
  map.set(key,v=make())
 }
 return v
}
export function groundVertex(x,z){
 return cached(groundCache,x+','+z,()=>{
  const p=surface(x,z);return {...p,v:[x,p.ground-.083,z]}
 },12000)
}
export function terrainCell(x,z){
 return cached(cells,x+','+z,()=>{
  const s=groundStep,v=[groundVertex(x,z),groundVertex(x+s,z),groundVertex(x+s,z+s),groundVertex(x,z+s)];
  const splits=v.map((a,i)=>{
   const y=a.v[1],q=v[(i+1)%4].v[1];if(Math.min(y,q)<1.3&&Math.max(y,q)>-1.55)return 5;
   // The bed stays submerged under a bridge. Keep the dense grid at
   // the shoreline and dry shoulders, not under a flat stretch of water.
   if(Math.max(y,q)<-1.55)return 1;
   const g=a.gap,h=v[(i+1)%4].gap;
   return Math.min(g,h)<10&&Math.max(g,h)>-6?3:1
  });
  if(splits.every(n=>n===1))return [[v[0],v[1],v[2]],[v[2],v[3],v[0]]];
  const mid=groundVertex(x+s/2,z+s/2),out=[];
  for(let i=0;i<4;i++){
   const a=v[i],b=v[(i+1)%4],n=splits[i];let p=a;
   for(let j=1;j<=n;j++){
    const q=j===n?b:groundVertex((a.v[0]*(n-j)+b.v[0]*j)/n,(a.v[2]*(n-j)+b.v[2]*j)/n);
    out.push([mid,p,q]);p=q
   }
  }
  return out
 },3500)
}
export function triangleHeight(x,z,a,b,c){
 const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],px=x-a[0],pz=z-a[2];
 const det=ux*vz-uz*vx;
 if(Math.abs(det)<1e-9)return -Infinity;
 const u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;
 return Math.min(u,v,1-u-v)<-1e-7?-Infinity:a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])
}
export function groundHeight(x,z){
 const s=groundStep;
 for(const [a,b,c] of terrainCell(s*Math.floor(x/s),s*Math.floor(z/s))){
  const h=triangleHeight(x,z,a.v,b.v,c.v);if(Number.isFinite(h))return h
 }
 return groundVertex(x,z).v[1]
}
const sections=new WeakMap();
export function roadPoint(p,offset,y=0){
 const x=p.x+cos(p.yaw)*offset,z=p.z+sin(p.yaw)*offset;return [x,elevation(x,z)+.14+y,z]
}
// A common roadside profile in both road strips and junction fillets.
function vergeAt(lip,offset){
 const ground=groundHeight(lip[0],lip[2]);
 const span=smooth(clamp(Math.max((basin(lip[0],lip[2])-.019)/.18,(lip[1]-ground-.27)/.73)));
 const curb=offset(.49,-.104+span*.075);
 const shoulder=offset(lerp(1.61,.63,span)),apron=offset(lerp(3.49,.79,span));
 const bed=groundHeight(shoulder[0],shoulder[2]),outer=groundHeight(apron[0],apron[2]);
 shoulder[1]=lerp(Math.min(lip[1]-.063,bed+.071),lip[1]-.12,span);
 // The dry end must disappear into the bank. Even a raised 1 cm edge
 // casts a perfectly straight dark hairline in the chase camera.
 apron[1]=lerp(outer-.031,lip[1]-.31,span);
 const skirt=apron.slice();
 skirt[1]=Math.min(apron[1]-.21-span*.93,Math.max(outer-.17,apron[1]-1.31));
 return {lip,curb,shoulder,apron,skirt,span}
}
export function roadSection(p,edge){
 if(sections.has(p))return sections.get(p);
 const w=edge.w,center=roadPoint(p,0,.063);
 const side=k=>vergeAt(roadPoint(p,k*w,-.053),(d,h)=>roadPoint(p,k*(w+d),h));
 const left=side(-1),right=side(1);
 const points=[left.apron,left.shoulder,left.curb,left.lip,center,right.lip,right.curb,right.shoulder,right.apron];
 const section={points,left,right};sections.set(p,section);return section
}
const junctions=new WeakMap();
export function junction(node){
 if(!junctions.has(node))junctions.set(node,makeCrossing(node,roadSection,vergeAt,elevation));
 return junctions.get(node)
}
// Collision and visible rails share the full run, including curved bridge ends.
export function guard(a,b){
 if(Math.max(a.span,b.span)<=.06)return null;
 const u=a.curb,v=b.curb,dx=v[0]-u[0],dz=v[2]-u[2];
 return [(u[0]+v[0])/2,(u[2]+v[2])/2,.155,.5*Math.hypot(dx,dz)+.045,
  Math.atan2(dx,-dz),Math.min(u[1],v[1])-.14,Math.max(u[1],v[1])+1.10]
}
export function roadHeight(x,z){
 let h=-Infinity,seen=null;
 for(const {p,q,edge,i} of nearby(x,z)){
  const node=endNode(edge,i);
  if(node){
   if(node!==seen&&Math.abs(node.x-x)<51&&Math.abs(node.z-z)<51){
    seen=node;
    const key=Math.floor(x/5)+10000*Math.floor(z/5);
    for(const tri of junction(node).bins.get(key)||[])h=Math.max(h,triangleHeight(x,z,...tri))
   }
   continue
  }
  const pad=edge.w+3.5;
  if(x<Math.min(p.x,q.x)-pad||x>Math.max(p.x,q.x)+pad||z<Math.min(p.z,q.z)-pad||z>Math.max(p.z,q.z)+pad)continue;
  const a=roadSection(p,edge).points,b=roadSection(q,edge).points;
  for(let j=0;j<a.length-1;j++){
   // Both verge strips run from their asphalt lip outwards.
   const l=j<3?j+1:j,r=j<3?j:j+1;
   h=Math.max(h,triangleHeight(x,z,a[l],a[r],b[r]),triangleHeight(x,z,b[r],b[l],a[l]))
  }
 }
 return h
}
export function floor(x,z){return Math.max(groundHeight(x,z),roadHeight(x,z))}
// Contact points use the wheel positions and the lowest shell surfaces in
// car.js and coachwork.js. The splitter and diffuser overhang the axles.
const tires=[[-.871,1.383],[.871,1.383],[-.889,-1.366],[.889,-1.366]];
const underside=[
 [0,0,.055],[0,2.45,.074],[0,-2.48,.046],
 ...[-1,1].flatMap(side=>[
  [side*.69,2.43,.073],[side*.91,-2.41,.046],
  [side*.84,2.26,.076],[side*.865,-2.25,.057],
  [side*.99,.59,.061],[side*.99,-.59,.061],
  [side*.52,1.52,.066],[side*.52,-1.52,.062],
 ]),
];
export function ride(x,z,yaw,id=0){
 const r=cos(yaw),f=sin(yaw),sample=(u,v)=>floor(x+u*r+v*f,z+u*f-v*r);
 const scaleX=id===2?1.024:1,scaleZ=id%3===1?.906:1;
 const wheels=tires.map(([u,v])=>sample(u*scaleX,v*scaleZ)),[a,b,c,d]=wheels;
 const pitch=Math.asin(clamp((a+b-c-d)/(2*2.749*scaleZ),-.43,.43));
 const roll=Math.asin(clamp((b+d-a-c)/(2*1.76*scaleX*cos(pitch)),-.42,.42));
 const sp=sin(pitch),cp=cos(pitch),sr=sin(roll),cr=cos(roll);
 // The renderer rotates about Z, X, then Y. Find the ground under the
 // transformed points so the same bumper corners clear diagonal slopes.
 const clearance=(u,v,y)=>{
  const side=u*scaleX*cr-y*sr,up=u*scaleX*sr+y*cr;
  return sample(side,v*scaleZ*cp-up*sp)-up*cp-v*scaleZ*sp;
 };
 let h=-Infinity;
 for(const [i,[u,v]] of tires.entries()){
  const wheel=wheels[i]-u*scaleX*cp*sr-v*scaleZ*sp;
  h=Math.max(h,wheel,clearance(u,v,0));
 }
 for(const [u,v,y] of underside)h=Math.max(h,clearance(u,v,y));
 return {h:h+.018,pitch,roll,grade:Math.tan(pitch),bank:Math.tan(roll)}
}
export function flood(x,z){
 if(basin(x,z)<.025)return false;
 return groundHeight(x,z)<.09&&roadHeight(x,z)<.12
}
// A parked car needs the same clearance as its first centimetre of travel.
// Older saves allowed the overhangs to extend beyond the world or over water.
function placementTest(p,car,blocked,x=p.x,z=p.z){
 const [halfWidth,halfLength]=footprint(car);
 const scaleZ=car%3===1?.906:1;
 const mayReachWater=basin(p.x,p.z)>.012||basin(x,z)>.012;
 const deck=mayReachWater&&roadHeight(p.x,p.z)-groundHeight(p.x,p.z)>.46;
 const waterProbes=deck?[
  [halfWidth,halfLength],[halfWidth,-halfLength],[-halfWidth,halfLength],[-halfWidth,-halfLength],
 ]:tires;
 return (X,Z,A)=>{
  const c=cos(A),s=sin(A);
  if(Math.abs(X)+Math.abs(c)*halfWidth+Math.abs(s)*halfLength>=WORLD||
     Math.abs(Z)+Math.abs(s)*halfWidth+Math.abs(c)*halfLength>=WORLD||
     blocked(X,Z,A,car))return true;
  if(flood(X,Z))return true;
  if(!mayReachWater)return false;
  const level=deck?floor(X,Z):0;
  return waterProbes.some(([u,v])=>{
   if(!deck)v*=scaleZ;
   const a=X+u*c+v*s,b=Z+u*s-v*c;
   return flood(a,b)||deck&&basin(a,b)>.11&&floor(a,b)<level-.62
  })
 };
}
export function newTrip(car,last){
 const p={x:0,z:0,yaw:0,v:0,steer:0,brake:0,slide:0,boost:0,gas:false};
 const t={car,p,auto:false,mode:'drive',cam:0,route:null,goal:null,cursor:0,remaining:0,look:0,odometer:0,at:null,changed:true};
 function place(point){
  Object.assign(p,{x:point.x,z:point.z,yaw:point.yaw,v:0,steer:0,brake:0,gas:false,loose:0,boost:0,slide:0});
  t.changed=true;t.auto=false;t.look=0;t.route=null;t.goal=null;t.remaining=0;t.cursor=0;t.obstacle=false;
  locate()
 }
 function locate(){
  t.area=climate(p.x,p.z).id;t.at=spots.find(s=>distance(s,p)<54)??null;
 }
 function recover(){
  const n=nearestRoad(p),goal=t.goal;
  place(n);
  if(goal)navigate(goal,false);
  return n.gap
 }
 function ensureClear(blocked){
  if(!placementTest(p,t.car,blocked)(p.x,p.z,p.yaw))return false;
  recover();
  return true
 }
 function navigate(s,auto){
  t.auto=false;t.goal=s;t.route=null;t.remaining=0;t.cursor=0;
  if(!s)return;
  if(auto){
   const n=nearestRoad(p);
   // Turning in place to face a new route can swing the rear over a
   // narrow bridge rail. Keep room for the full diagonal before turning.
   if(n.gap>Math.min(3.5,n.edge.w-Math.hypot(...footprint(t.car))))place(n);
   t.goal=s
  }
  t.route=itinerary(p,s);t.auto=auto;t.remaining=t.route[0].remaining+distance(t.route[0],p);
  if(auto&&t.route.length>1){
   let q=t.route[Math.min(t.route.length-1,4)];
   p.yaw=Math.atan2(q.x-p.x,p.z-q.z);p.v=0;t.changed=true;
  }
 }
 function progress(){
  const route=t.route;
  if(!route)return;
  let index=t.cursor,short=distance(p,route[index]);
  for(let i=index+1;i<=Math.min(index+24,route.length-1);i++){
   const gap=distance(p,route[i]);if(gap<short){index=i;short=gap}
  }
  t.cursor=index;t.remaining=route[index].remaining+short;
  if(distance(p,t.goal)<(t.auto?2.2:22)){
   if(t.auto)p.v=0;
   t.arrived=t.goal.name;navigate(null,false)
  }else if(!t.auto&&short>40&&closest(p.x,p.z)?.gap<16)navigate(t.goal,false)
 }
 function step(dt,k,blocked=()=>false){
  if(t.mode!=='drive')return;
  progress();
  if(t.auto&&(k.turn||k.manual||k.brake||k.drift))t.auto=false;
  const near=closest(p.x,p.z),on=near&&near.gap<near.edge.w+1;
  // A pair of tyres moves off the asphalt before the centre of the car.
  // These three signals drive sound only, never traction or acceleration.
  p.loose=near?smooth(clamp((near.gap-near.edge.w+.92)/2.85)):1;
  p.boost=+!!(!t.auto&&on&&k.manual&&k.nitro&&!k.brake&&!k.drift);
  p.slide=+!!(!t.auto&&k.drift);
  let yaw=p.yaw,speed=p.v;
  if(t.auto){
   const path=t.route,i=t.cursor,end=path.length-1;
   const q=path[Math.min(end,i+3)],goal=Math.atan2(q.x-p.x,p.z-q.z);
   let bend=0;
   for(let j=i+1;j<=Math.min(i+13,end-1);j++){
    const a=path[j-1],b=path[j],c=path[j+1];
    bend=Math.max(bend,Math.abs(angleDiff(Math.atan2(c.x-b.x,b.z-c.z),Math.atan2(b.x-a.x,a.z-b.z))))
   }
   const far=path[Math.min(end,i+11)],next=Math.atan2(far.x-q.x,q.z-far.z);
   const error=angleDiff(goal,p.yaw);
   const curve=Math.max(Math.abs(error),far===q?0:Math.abs(angleDiff(next,goal)),bend);
   const v=Math.min(33,Math.sqrt(17*t.remaining),curve>.47?8.2:curve>.23?19:33);
   speed+=clamp(v-speed,-12*dt,7*dt);
   yaw+=clamp(error,-2.5*dt,2.5*dt);
   p.steer=clamp(error*3,-1,1);p.brake=v<speed-.3?1:0;p.gas=v>speed;
  }else{
   p.steer=damp(p.steer,k.turn||0,10,dt);
   const vMax=on?(k.nitro?61:44):15;
   const target=k.drift?0:k.brake?-10:k.manual?vMax:0;
   const a=k.drift?35:target*speed<0?26:Math.abs(speed)>vMax?19:!target?6.9:11;
   if(k.drift&&Math.abs(speed)<.91)speed=0;
   speed+=clamp(target-speed,-a*dt,a*dt);
   yaw+=p.steer*Math.sign(speed)*Math.min(1.46,Math.abs(speed)*.174)*dt/(1+Math.abs(speed)*.027);
   p.brake=k.drift||k.brake&&speed>0?1:0;p.gas=k.manual;
  }
  const travel=speed*dt,x=p.x+sin(yaw)*travel,z=p.z-cos(yaw)*travel;
  const radius=Math.hypot(...footprint(t.car));
  const unsafe=placementTest(p,t.car,blocked,x,z);
  const rotation=yaw-p.yaw;
  if(Math.abs(travel)+Math.abs(rotation)>1e-6){
   // Subdivide by the distance traveled by the outermost corner, which
   // accounts for fast movement and rotation beside a narrow post.
   const checks=Math.ceil((Math.abs(travel)+Math.abs(rotation)*radius)/.32);
   for(let i=1;i<=checks;i++){
    const k=i/checks;
    if(!unsafe(lerp(p.x,x,k),lerp(p.z,z,k),p.yaw+rotation*k))continue;
    let safe=(i-1)/checks,hit=k;
    for(let j=0;j<4;j++){
     const middle=(safe+hit)*.5;
     if(unsafe(lerp(p.x,x,middle),lerp(p.z,z,middle),p.yaw+rotation*middle))hit=middle;
     else safe=middle;
    }
    t.odometer+=Math.abs(travel)*safe;
    Object.assign(p,{x:lerp(p.x,x,safe),z:lerp(p.z,z,safe),yaw:p.yaw+rotation*safe,v:0,gas:false});
    t.auto=false;t.obstacle=true;locate();return
   }
  }
  t.odometer+=Math.abs(travel);
  Object.assign(p,{x,z,yaw,v:speed});locate();
 }
 Object.assign(t,{place,step,navigate,locate,recover,ensureClear});
 place(last??spots[8]);return t
}
