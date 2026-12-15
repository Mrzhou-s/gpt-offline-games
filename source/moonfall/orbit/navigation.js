// A surface-normal vector and a tangent track, not longitude addition: a pilot
// can go over a pole or through the date line without resetting yaw or position.
(function(root){
'use strict';
const R=1737.4,D=Math.PI/180;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
const unit=u=>{const s=Math.hypot(...u)||1;return [u[0]/s,u[1]/s,u[2]/s]};
const pair=(u,v,c,s)=>[u[0]*c+v[0]*s,u[1]*c+v[1]*s,u[2]*c+v[2]*s];
const turn=(u,v,a)=>pair(u,v,Math.cos(a),Math.sin(a));
const normal=(lat,lon)=>[Math.sin(lon*D)*Math.cos(lat*D),Math.sin(lat*D),Math.cos(lon*D)*Math.cos(lat*D)];
const geo=u=>({lat:Math.atan2(u[1],Math.hypot(u[0],u[2]))/D,lon:Math.atan2(u[0],u[2])/D});
const angle=(a,b)=>Math.atan2(Math.hypot(...cross(a,b)),clamp(dot(a,b),-1,1));
const east=u=>Math.hypot(u[0],u[2])>1e-10?unit([u[2],0,-u[0]]):[1,0,0];
const bearing=(u,f)=>{const e=east(u);return (Math.atan2(dot(e,f),dot(cross(u,e),f))/D+360)%360};
// Scenic waypoints, in degrees, north and east positive. A waypoint is an
// illustrative view in its region, not a claim about the cartographic centre.
const sights=[
 ['哥白尼环形山',9.62,-20.08,35],['雨海',32.8,-15.6,100],['静海',8.5,31.4,45],['第谷环形山',-43.3,-11.36,45],
 ['东方海',-19.4,-92.8,115],['齐奥尔科夫斯基环形山',-20.4,129.1,63],['科罗廖夫盆地',-4.2,-157.4,125],['南极高地',-88.3,34,32],['北极高地',88.3,-26,32],
 ['地出观景点',-19.7,-101.2,42,79],['青辉岭',-74,12,36,180],['暮色谷',4,-170,27,88],['绛霞湾',4,-161,68,262]
].map(([name,lat,lon,height,az=0])=>({name,lat,lon,height,az,u:normal(lat,lon)}));
const start=sights[9];
function place(s,lat,lon,az=0){
 s.u=normal(lat,lon);const e=east(s.u);s.f=unit(turn(cross(s.u,e),e,az*D));s.goal=null;s.turn=0;s.bank=0;s.arrived='';
 s.route=[s.u];
}
function create(){
 const s={height:start.height,targetH:start.height,speed:7.2,targetV:7.2,dist:0,elapsed:0,light:0,mode:0,running:true,look:0,pitch:0,zoom:1};
 place(s,start.lat,start.lon,start.az);return s;
}
function toward(s,u){
 const side=cross(s.u,u);
 // At the antipode any initial bearing is valid. The map must agree with flight.
 return Math.hypot(...side)>1e-9?unit(cross(side,s.u)):s.f;
}
function to(s,point){
 const u=point.u||normal(point.lat,point.lon);s.goal=point.u?point:{...point,u};s.arrived='';s.running=true;
 const dist=R*angle(s.u,u);s.targetV=Math.max(1,Math.min(215,dist/10));s.speed=Math.min(s.speed,s.targetV);
 s.destinationH=point.height||s.targetH;
 if(dist>55&&s.destinationH<35)s.targetH=42;else s.targetH=s.destinationH;
 s.f=toward(s,u);
 s.turn=0;s.bank=0;
}
function ease(a,b,h){const v=clamp((h-a)/(b-a),0,1);return v*v*(3-2*v)}
function follow(h){return 1-ease(6,24,h)}
function speedLimit(h){
 // Kilometres per second. Separate the observation range from fast transit.
 return Math.min(250,.14*h+247*ease(10,40,h));
}
function step(s,dt,keys={}){
 if(!s.running||dt<=0)return;
 const manual=(keys.right?1:0)-(keys.left?1:0),climb=(keys.rise?1:0)-(keys.sink?1:0),throttle=(keys.faster?1:0)-(keys.slower?1:0);
 if(manual||throttle||keys.boost){s.goal=null;s.arrived=''}
 if(climb)s.destinationH=null;
 if(climb)s.targetH=clamp(s.targetH*Math.exp(climb*dt*1.15),2.5,3000);
 if(throttle){
   const max=speedLimit(s.height),idle=Math.min(2,max*.55);
   s.targetV=clamp((Math.min(s.targetV,max)+idle)*Math.exp(throttle*dt*1.43)-idle,0,max);
 }
 s.height+=(s.targetH-s.height)*(1-Math.exp(-dt*4.3));
 s.turn+=(manual-s.turn)*(1-Math.exp(-dt*6));s.bank+=(-s.turn*.39-s.bank)*(1-Math.exp(-dt*5));
 if(Math.abs(s.turn)>1e-7)s.f=unit(turn(s.f,unit(cross(s.f,s.u)),s.turn*dt*1.25));
 const remaining=s.goal?R*angle(s.u,s.goal.u):Infinity;
 const ceiling=speedLimit(s.height);
 const requested=Math.min(ceiling,keys.boost?250:Math.min(s.targetV,Math.max(2,remaining*.78)));
 s.speed=Math.min(ceiling,s.speed+(requested-s.speed)*(1-Math.exp(-dt*4)));
 if(s.speed<.002&&requested===0)s.speed=0;
 const move=Math.min(remaining,s.speed*dt),a=move/R;
 const reached=s.goal&&remaining-move<.001;
 if(move||reached){
   const prev=s.u;
   s.u=reached?s.goal.u:unit(turn(prev,s.f,a));
   // Parallel transport the heading across poles. The sun stays in world space.
   const bisector=pair(prev,s.u,1,1),den=1+dot(prev,s.u);
   const transport=v=>unit(pair(v,bisector,1,-dot(v,s.u)/den));
   s.f=transport(s.f);
   if(dot(s.u,s.route.at(-1))<Math.cos(.012)){s.route.push(s.u);if(s.route.length>720)s.route.shift()}
 }
 s.dist+=move;s.elapsed+=dt;
 if(reached){
   if(s.destinationH)s.targetH=s.destinationH;
   s.arrived=s.goal.name;s.arrivalTime=s.elapsed;s.goal=null;s.speed=s.targetV=0;
 }
}
// A time-of-day change selects a new world-space key. Travel never moves it.
function sun(index,origin){
 if(!origin)return [normal(25,-19),normal(-19,-101),normal(-21,174)][index];
 const e=east(origin),north=cross(origin,e);
 const across=turn(north,e,[1.03,.6,-1.18][index]);
 return unit(turn(across,origin,[.077,1.1,.012][index]));
}
const api={speedLimit,follow,sun,R,D,clamp,angle,dot,unit,turn,cross,geo,normal,sights,bearing,place,create,toward,to,step};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Luna=api;
})(globalThis);
