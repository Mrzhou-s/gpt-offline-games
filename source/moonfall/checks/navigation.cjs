'use strict';
const assert=require('node:assert/strict'),L=require('../orbit/navigation');
const near=(v,goal,tol=1e-8)=>assert(Math.abs(v-goal)<tol,`${v} expected ${goal}`);
function valid(s){
 for(const v of [s.u,s.f,(s.sun||L.sun(s.light))])near(L.dot(v,v),1);
 near(L.dot(s.u,s.f),0);
 assert(Number.isFinite(L.bearing(s.u,s.f)));
 assert(s.height>=2.5&&s.height<=3000&&s.speed>=0&&s.speed<=250);
}
// One complete great circle at each of three inclinations, without warp.
for(const az of [0,37,90]){
 const s=L.create();L.place(s,0,179.9,az);const u=s.u,f=s.f;
 s.speed=s.targetV=250;let nearSide=false,farSide=false;
 for(let i=0;i<3600;i++){
   L.step(s,Math.PI*2*L.R/250/3600);valid(s);
   if(s.u[2]>0)nearSide=true;else farSide=true;
   if(az===0&&(i===899||i===2699))near(Math.abs(L.geo(s.u).lat),90);
 }
 near(s.dist,2*Math.PI*L.R);near(L.angle(u,s.u),0);near(L.angle(f,s.f),0);
 assert(nearSide&&farSide&&s.route.length<=720);
}
let routes=0;
for(const from of L.sights){
 for(const dest of [...L.sights,{name:'antipode',lat:-from.lat,lon:from.lon+180},{name:'pole',lat:90,lon:0}]){
   const s=L.create();L.place(s,from.lat,from.lon);const distance=L.R*L.angle(s.u,L.normal(dest.lat,dest.lon));
   L.to(s,dest);for(let i=0;i<3000&&s.goal;i++){L.step(s,[1/60,.25,1/40,1/90][i%4]);valid(s)}
   assert.equal(s.arrived,dest.name);near(s.dist,distance,.0011);near(s.speed,0);near(L.angle(s.u,L.normal(dest.lat,dest.lon)),0);routes++;
 }
}
const s=L.create();L.to(s,L.sights[3]);L.step(s,.05,{right:true});assert.equal(s.goal,null);
s.running=false;const paused=JSON.stringify(s);L.step(s,.1,{boost:true});assert.equal(JSON.stringify(s),paused);
s.running=true;s.speed=s.targetV=0;const light=(s.sun||L.sun(s.light)),dir=s.f;
for(let i=0;i<55;i++)L.step(s,.1,{right:true,sink:true});
near(L.angle((s.sun||L.sun(s.light)),light),0);assert(L.angle(s.f,dir)>.1);near(s.targetH,2.5);
for(let i=0;i<6000;i++){L.step(s,.05,{rise:true,boost:true,right:i%450<15});valid(s)}
near(s.height,3000);near(s.speed,250);assert.equal(s.route.length,720);
console.log(`PASS 3 complete circuits, poles, date line, ${routes} routes, manual takeover, hover and long cruise`);
