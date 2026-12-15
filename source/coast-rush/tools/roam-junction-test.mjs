import assert from 'node:assert/strict';
import {nodes,roads,spots,distance,closest,sample,angleDiff,nearestRoad} from '../src/roam/atlas.js';
import {floor,guard,junction,newTrip,roadHeight} from '../src/roam/trip.js';
import {rng} from '../src/core.js';

let triangles=0,rails=0,checks=0,minEdge=Infinity;
for(const node of nodes){
 const {corners,mouths,surfaces}=junction(node);
 assert.equal(corners.length,node.links.length);
 // Every asphalt boundary must join another triangle, a shoulder, or
 // the exact profile on a connecting carriageway. Count unordered edges.
 const segments=new Map();
 function addEdge(a,b){
  const key=[a.join(','),b.join(',')].sort().join(':');
  segments.set(key,(segments.get(key)||0)+1)
 }
 for(const {a,b,c,d,tag} of surfaces){
  for(const [u,v,w] of d?[[a,b,c],[c,d,a]]:[[a,b,c]]){
   const area=(v[0]-u[0])*(w[2]-u[2])-(v[2]-u[2])*(w[0]-u[0]);
   assert(area>0,'inverted junction triangle at '+node.id);
   const x=(u[0]+v[0]+w[0])/3,z=(u[2]+v[2]+w[2])/3,y=(u[1]+v[1]+w[1])/3;
   assert(Math.abs(roadHeight(x,z)-y)<.0001,'missing or overlapping road triangle at '+[node.id,x,z]);
   if(tag===31){addEdge(u,v);addEdge(v,w);addEdge(w,u)}
   triangles++
  }
 }
 for(const m of mouths){addEdge(m.left.lip,m.center);addEdge(m.right.lip,m.center)}
 for(const curve of corners)for(let i=1;i<curve.length;i++){
  addEdge(curve[i-1].lip,curve[i].lip);
  const fence=guard(curve[i-1],curve[i]);
  if(!fence)continue;
  rails++;
  const [x,z,r,l,a]=fence;
  for(const t of [-l,0,l]){
   const n=closest(x+t*Math.sin(a),z-t*Math.cos(a),true);
   minEdge=Math.min(minEdge,n.gap-n.edge.w-r);
   assert(minEdge>=0,'bridge rail intrudes on driveable width at '+node.id)
  }
 }
 for(const count of segments.values())assert.equal(count,2,'unmatched junction seam at '+node.id)
}
// Compare recovery with a separate exhaustive search over line segments.
// Include positions outside any loaded tile, short side roads and nodes.
const rand=rng(33601),starts=nodes.map(n=>({x:n.x,z:n.z,yaw:rand(-3,3)}));
for(const edge of roads){
 const a=sample(edge,edge.length*.39),offset=rand(-240,240);
 starts.push({x:a.x+offset*Math.cos(a.yaw),z:a.z+offset*Math.sin(a.yaw),yaw:a.yaw+2.95})
}
for(let i=0;i<55;i++)starts.push({x:rand(-4250,4250),z:rand(-4250,4250),yaw:rand(-3.14,3.14)});
const trip=newTrip(5);
// A junction with a wider but slightly more distant centreline. The map,
// manual recovery and automatic cruise must agree on the nearer edge.
const split={x:-2602.0800592742203,z:-3976.5926370073107,yaw:5.93436};
const wide=nearestRoad(split),narrow=closest(split.x,split.z,true);
assert(wide.gap>narrow.gap&&wide.verge<narrow.gap-narrow.edge.w);
trip.place(split);trip.navigate(spots[3],false);
assert(distance(wide,trip.route[0])<1e-5);
trip.navigate(spots[3],true);assert(distance(wide,trip.p)<1e-5);
starts.push(split);
for(const start of starts){
 let best=Infinity;
 for(const e of roads)for(let i=1;i<e.points.length;i++){
  const u=e.points[i-1],v=e.points[i],L=v.d-u.d,X=start.x-u.x,Z=start.z-u.z;
  const q=((v.x-u.x)*X+(v.z-u.z)*Z)/L;
  const d=q<=0?distance(start,u):q>=L?distance(start,v):Math.abs((v.z-u.z)*X-(v.x-u.x)*Z)/L;
  best=Math.min(best,Math.max(0,d-e.w))
 }
 const found=nearestRoad(start);
 assert(Math.abs(found.verge-best)<1e-5);
 trip.place(start);trip.odometer=701;trip.p.v=36;
 if(checks%21===0)trip.navigate(spots[4],false);
 const dest=trip.goal;
 trip.recover();
 assert(distance(found,trip.p)<1e-6&&closest(trip.p.x,trip.p.z,true).gap<1e-5);
 assert(Math.abs(angleDiff(trip.p.yaw,start.yaw))<=Math.PI*.5+.000001);
 assert.equal(trip.goal,dest);assert.equal(trip.odometer,701);
 assert.equal(trip.p.v,0);assert(floor(trip.p.x,trip.p.z)>0);
 if(dest)assert(distance(trip.p,trip.route[0])<1e-5);
 checks++
}
console.log({junctions:nodes.length,triangles,rails,minEdge,nearestRoadChecks:checks});
