// Offline capture harness. The only hook inserted into the bundled replay
// renderer is a camera callback immediately before final exposure.
import {makeView} from '../../src/view.js';
import {layout} from '../../src/viewport.js';
import {makeRoute} from '../../src/route.js';
import {makeRace,gameStep} from '../../src/race.js';
import {tape} from '../../src/replay.js';
import {motors} from '../../src/data.js';
import {clamp,lerp} from '../../src/core.js';
import {newTrip,ride} from '../../src/roam/trip.js';
import {spots,sample} from '../../src/roam/atlas.js';
const prefs={quality:2,book:0,paint:[0,2,4,4,4,7,3,1,5],stripe:[3,1,2,3,3,3,3,3,3],car:3,motion:true,cam:0};
const canvas=document.getElementById('view');
layout();const view=makeView(canvas,prefs);
const surface=document.createElement('canvas');
surface.width=canvas.width;surface.height=canvas.height;
const ctx=surface.getContext('2d',{alpha:false});
const routes={coast:[0,0,3],port:[2,0,5],maple:[1,0,4],mesa:[1,2,7],ice:[2,2,8],hills:[0,2,6]};
const reels={};
for(const [key,[id,book,car]] of Object.entries(routes)){
 const route=makeRoute(id,book),r=makeRace(route,car,'single',1),film=tape(r);
 const p=r.p,k={gas:true,turn:0};
 for(let i=0;i<40000&&!r.finish;i++){
  k.manual=r.count<=.3;
  if(i%6===0){
   const d=p.d,cv=route.at(d+p.v*.24).k,next=r.pads[r.nextPad];
   let lane=next&&next.d-d<130?next.x:Math.sign(cv)*1.87;
   if(d<125)lane=1.12;
   k.turn=clamp((cv*p.v*p.v*.217+(lane-p.x)*2.56-p.vy*.41)/((7.18+.099*p.v)*motors[car].grip),-1,1);
   k.drift=Math.abs(cv)>.0047&&Math.abs(p.x)<5.45;
   k.nitro=p.energy>3&&Math.abs(cv)<.0038&&p.v>28&&d>202;
  }
  r.step(gameStep,k);film.record();
 }
 reels[key]={r,route,film};
}
const fps=60;
window.plan=list=>list.map(s=>{
 const {d,env,rate,cam}=s,len=s.end-s.start;
 if(env==='free'){s.v0=s.v1=rate*3.6;return s}
 const {film,r,route}=reels[env];
 let t=0;while(t<film.length-.025&&film.sample(t).p.d<d)t+=.025;
 t=s.finish?film.length-len*rate+.157:Math.min(t,film.length-len*rate);
 s.t=t;
 const a=film.sample(t);
 s.v0=a.p.v*3.6;s.x=a.p.x;
 const b=film.sample(t+len*rate);
 s.v1=b.p.v*3.6;
 s.states=Array.from({length:5},(_,i)=>{
  const {p,ai}=film.sample(t+rate*len*i/4);
  return [p.d,p.x,p.v*3.6,p.slide,p.boost,ai.find(a=>Math.abs(a.d-p.d)<10)?.x??-100].map(x=>+x.toFixed(2))
 });
 return s
});
// Use a shared tangent at each road sample so neither the car nor the
// chase camera snaps to a new heading when it crosses a segment boundary.
function tourRoadPose(edge, distance){
 const points=edge.points;
 const d=clamp(distance,0,edge.length);
 const index=points.findIndex((point,i)=>i>0&&point.d>=d);
 const i=index>0?index:points.length-1;
 const a=points[i-1],b=points[i];
 const before=points[Math.max(0,i-2)],after=points[Math.min(i+1,points.length-1)];
 const span=b.d-a.d,t=(d-a.d)/span,t2=t*t,t3=t2*t;
 const interpolate=(axis)=>{
  const delta=b[axis]-a[axis];
  const startSlope=span*(b[axis]-before[axis])/(b.d-before.d);
  const endSlope=span*(after[axis]-a[axis])/(after.d-a.d);
  const position=a[axis]+(3*t2-2*t3)*delta+(t3-2*t2+t)*startSlope+(t3-t2)*endSlope;
  const tangent=(6*t-6*t2)*delta+(3*t2-4*t+1)*startSlope+(3*t2-2*t)*endSlope;
  return [position,tangent];
 };
 const [x,dx]=interpolate('x'),[z,dz]=interpolate('z');
 return {x,z,yaw:Math.atan2(dx,-dz)};
}
let env='',tour,scene,shot,keys;
window.load=async s=>{
 shot=s;
 prefs.cam=s.cam==='hood'?2:0;
 if(env!==s.env){
  if(scene){scene.close();scene=null}
  if(s.env==='free'){tour=newTrip(s.car);scene=await view.excursion(tour);}
  else{const {r}=reels[s.env];await view.prepare(r.route.index,false,r)}
  env=s.env;
 }
 if(env==='free'){
  const spot=spots[s.d],sign=spot.id%2?1:-1;
  const at=(d,x=0)=>{
   const distance=spot.d+sign*d;
   const pt=s.cam==='tour'?tourRoadPose(spot.edge,distance):sample(spot.edge,distance);
   const yaw=pt.yaw+(sign<0?Math.PI:0);
   return {x:pt.x+Math.cos(yaw)*x,z:pt.z+Math.sin(yaw)*x,yaw}
  };
  window.at=at;
  if(s.car!==tour.car)scene.car(s.car);
  tour.place(s.cam==='scenic'?at(s.a[1],s.a[0]):at(s.from));
  await scene.landAt();
  if(!scene.tiles.ready)await scene.landAt()
 }
 view.resetBudget();
};
window.operator=(cam,hero,r,route,cars)=>{
 if(!keys)return;
 const {p,ai}=r;
 const [x,z,h,f,lx,lz,lh,roll]=keys;
 const fr=route.frame(p.d);
 const ox=clamp(p.x+x,-route.w+.64,route.w-.64);
 const pos=fr.point(ox,h,z);
 cam.position.set(...pos);cam.lookAt(...fr.point(p.x+lx,lh,lz));
 cam.rotateZ(roll*Math.PI/180);
 cam.fov=shot.cam==='pass'?clamp(310/Math.hypot(ox-p.x,z),23,62):f;
 cam.updateProjectionMatrix();
 if(shot.cam==='detail'||shot.cam==='rig'||shot.cam==='pass'||shot.cam==='finish')for(const other of cars)other.root.visible=false;
};
const pi=Math.PI;
function draw(s,u,delta,first){
 const time=(s.end-s.start)*u;
 const v=s.cam==='pass'?u:u*.67+.33*u*u*(3-2*u);
 keys=s.a?.map((x,i)=>lerp(x,s.b[i],v));
 if(env==='free'){
  tour.mode='photo';
  if(s.cam==='tour'){
   const pose=window.at(s.from+time*s.rate);
   Object.assign(tour.p,pose,{v:s.rate});
   const [turn,distance,height,fov,aim,tilt]=keys;
   tour.photo={distance,height,fov,aim,tilt,yaw:pose.yaw+turn,pan:0,hide:false,focus:false};
  }else{
   const [x,d,h,fov,X,D,H,roll]=keys;
   const p=window.at(d,x),to=window.at(D,X);Object.assign(tour.p,p);
   const yaw=Math.atan2(to.x-p.x,p.z-to.z);
   // World-space dolly. Keep the flight smooth when the hidden proxy crosses a bridge.
   const ground=(q)=>ride(q.x,q.z,q.yaw,s.car).h;
   const height=h+lerp(ground(window.at(s.a[1],s.a[0])),ground(window.at(s.b[1],s.b[0])),v)-ground(p);
   tour.photo={distance:0,yaw,height,fov,tilt:Math.atan2(H-h,Math.hypot(to.x-p.x,to.z-p.z)),pan:0,hide:true,focus:false}
  }
  scene.draw(9.73+time,delta);
  return null
 }
 const {film,r}=reels[s.env];
 const t=s.t+time*s.rate,a=film.sample(t);
 // Extend the replay by nine frames of straight runout to clear the timing line.
 if(s.finish && t>film.length)a.p.d+=a.p.v*(t-film.length);
 view.film(s.rate?t:1.8+time*.47,s.rate?delta*s.rate:delta,a,keys?3:1,first);
 const p=a.p;
 return [Math.round(p.v*3.6),Math.round(p.d),+p.energy.toFixed(2),1+a.ai.filter(x=>x.d>p.d).length,+p.boost.toFixed(2),+p.slide.toFixed(2)];
}
window.capture=(u,first,preview)=>{
 const s=shot;
 const tourShot=s.env==='free'&&s.cam==='tour';
 const shutter=!preview&&(tourShot||s.env!=='free'&&s.rate>.28);
 const len=s.end-s.start;
 if(first){
  draw(s,u,0,true);
  draw(s,u,0,false)
 }
 // Integrate real subframes across the shutter. Evenly spaced samples
 // prevent the double contours that a two-exposure mix leaves on signs.
 const fastShot=s.env==='port'||s.cam==='play'||s.cam==='hood';
 const count=shutter?(tourShot?4:(fastShot?8:6)):1;
 const width=shutter?(tourShot?.44:.345):0;
 let info=draw(s,u,(1-width)/fps,false);
 ctx.globalAlpha=1;ctx.drawImage(canvas,0,0);
 for(let j=1;j<count;j++){
  const dt=width/((count-1)*fps);
  draw(s,u+j*dt/len,dt,false);
  ctx.globalAlpha=1/(j+1);ctx.drawImage(canvas,0,0)
 }
 return [info,surface.toDataURL('image/jpeg',.976).split(',')[1]]
};
window.ready=true;
