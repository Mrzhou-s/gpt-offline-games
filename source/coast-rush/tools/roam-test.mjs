import assert from 'node:assert/strict';
import {nodes,roads,districts,spots,km,TILE,closest,itinerary,distance,climate,angleDiff} from '../src/roam/atlas.js';
import {newTrip,basin,elevation} from '../src/roam/trip.js';
import {makeTile} from '../src/roam/land.js';
assert.equal(districts.length,9);assert.equal(spots.length,18);
assert.equal(roads.length,102);assert(km>140);
const reached=new Set();
function visit(n){
 if(reached.has(n))return;reached.add(n);
 for(const e of nodes[n].links)visit(e.a===n?e.b:e.a)
}
visit(0);
assert.equal(reached.size,nodes.length);
assert(nodes.every(n=>n.links.length>=2));
let worst=0,grade=0;
for(const e of roads){
 assert(distance(nodes[e.a],e.points[0])<.01&&distance(nodes[e.b],e.points.at(-1))<.01);
 let last;
 for(const p of e.points){
  const y=elevation(p.x,p.z);
  if(last)grade=Math.max(grade,Math.abs(y-last.y)/(p.d-last.d));
  last={y,d:p.d};
  assert(y>.08);
  const c=climate(p.x,p.z),q=climate(p.x+.1,p.z+.1);
  assert(Math.abs(c.weights.reduce((a,b)=>a+b)-1)<.00001);
  for(let i=0;i<9;i++){
   const delta=Math.abs((c.weights[c.ids.indexOf(i)]??0)-(q.weights[q.ids.indexOf(i)]??0));
   assert(delta<.002)
  }
 }
}
for(let a of spots){
 assert.equal(climate(a.x,a.z).id,a.area);
 assert(closest(a.x,a.z).gap<.01);
 for(let b of spots){
  if(a===b)continue;
  const path=itinerary(a,b);
  assert(distance(a,path[0])<.01&&distance(path.at(-1),b)<.01);
  for(let i=1;i<path.length;i++)assert(distance(path[i],path[i-1])<4.01)
 }
}
console.log('connected roads, 306 itineraries, continuous blend, km / grade',km,grade);
const t=newTrip(1);
for(const s of spots){
 t.navigate(s,true);
 for(let k=0;k<40000&&t.auto;k++){
  t.step(1/60,{});
  if(k%4===0){
   const n=closest(t.p.x,t.p.z);worst=Math.max(worst,n.gap-n.edge.w)
  }
 }
 assert(distance(t.p,s)<3,'cruise '+s.name);
 assert(!t.obstacle);
}
assert.equal(worst,0);console.log('cruise kilometres / outside',t.odometer/1000,worst);
t.place(spots[8]);t.step(.01,{});assert.equal(t.p.v,0);
for(let i=0;i<160;i++)t.step(.01,{manual:true});
assert(t.p.v>10);
t.navigate(spots[0],true);t.step(.01,{turn:1});assert(!t.auto);
t.step(.01,{brake:true});assert(t.p.v<0);
t.mode='photo';const keep={...t.p};t.step(.02,{manual:true});assert.deepEqual(t.p,keep);
for(let s of spots){
 const {buffers,solid}=makeTile(Math.floor(s.x/TILE),Math.floor(s.z/TILE));
 for(let a of buffers)assert(a.every(Number.isFinite));
 const bad=solid.filter(([x,z,r,l,yaw])=>{
  // Rails belong to the raised curb 49 cm beyond the edge of the deck.
  // Check both ends as well as the centre against the actual lane edge.
  if(r===.155&&l)return [-l,0,l].some(v=>{
   const n=closest(x+v*Math.sin(yaw),z-v*Math.cos(yaw),true);
   return n.gap<n.edge.w+r
  });
  const n=closest(x,z,true);
  return n.gap<n.edge.w+r+1
 });
 assert.equal(bad.length,0,'Objects obstructing road in '+s.name);
}

