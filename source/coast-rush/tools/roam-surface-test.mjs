import assert from 'node:assert/strict';
import {TILE,spots,sample,nodes} from '../src/roam/atlas.js';
import {makeTile} from '../src/roam/land.js';
import {floor,ride,groundHeight,roadHeight,basin,newTrip,triangleHeight} from '../src/roam/trip.js';

// Independent height lookup over the packed renderer buffers, including
// neighbours that own a road segment crossing a streaming boundary.
const cache=new Map(),contactTags=new Set([30,31,32,39,41]);
function lookup(i,j){
 const tile=i+','+j;
 if(cache.has(tile))return cache.get(tile);
 const {buffers:[p,c,,,index]}=makeTile(i,j),bins=new Map();
 for(let k=0;k<index.length;k+=3){
  if(!contactTags.has(c[index[k]*4+3]))continue;
  const tri=[index[k],index[k+1],index[k+2]].map(v=>p.slice(3*v,3*v+3));
  const xs=tri.map(v=>v[0]),zs=tri.map(v=>v[2]);
  for(let a=Math.floor(Math.min(...xs)/8);a<=Math.floor(Math.max(...xs)/8);a++){
   for(let b=Math.floor(Math.min(...zs)/8);b<=Math.floor(Math.max(...zs)/8);b++){
    const key=a+','+b;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(tri)
   }
  }
 }
 if(cache.size===36)cache.delete(cache.keys().next().value);
 cache.set(tile,bins);return bins
}
function rendered(x,z){
 const i=Math.floor(x/TILE),j=Math.floor(z/TILE),key=Math.floor(x/8)+','+Math.floor(z/8);
 let h=-Infinity;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
  for(const t of lookup(i+a,j+b).get(key)||[]){
   const y=triangleHeight(x,z,...t);if(y>h)h=y
  }
 }
 return h
}
const at=(p,u,v=0)=>[p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),p.z+u*Math.sin(p.yaw)-v*Math.cos(p.yaw)];
let maxError=0,points=0,hills=0,bridge=null;
function compare(x,z){
 const mesh=rendered(x,z),contact=floor(x,z);
 if(mesh>-.08){
  const e=Math.abs(mesh-contact);maxError=Math.max(maxError,e);points++;
  assert(e<.007,JSON.stringify({x,z,e,mesh,contact}));
 }
}
for(const s of spots)for(const delta of [-28,10,96]){
 const p=sample(s.edge,s.d+delta);
 for(const side of [-1,1])for(const offset of [0,2,5.1,6.9,7.54,8.39,9.93,14.07,33.3,59.19]){
  const [x,z]=at(p,side*offset,.091);
  compare(x,z);
  if(groundHeight(x,z)<.12)continue;
  for(const yaw of [p.yaw,p.yaw+1.1]){
   const pose=ride(x,z,yaw),right=Math.cos(pose.pitch)*Math.sin(pose.roll),forward=Math.sin(pose.pitch);
   for(const [u,v] of [[-.871,1.383],[.871,1.383],[-.889,-1.366],[.889,-1.366]]){
    assert(pose.h+u*right+v*forward>=floor(...at({x,z,yaw},u,v))-.001);
   }
   if(Math.abs(pose.pitch)>.13||Math.abs(pose.roll)>.13)hills++;
  }
 }
}
for(const n of nodes.filter((_,i)=>i%5===0))for(const [u,v] of [[0,0],[7,6],[-7,-6],[4,-8]])compare(n.x+u+.009,n.z+v+.007);
const sakura=spots[8];
for(let d=62;d<sakura.edge.length-30;d+=5){
 const p=sample(sakura.edge,d);
 if(basin(...at(p,10))>.91&&roadHeight(p.x,p.z)>2.8&&groundHeight(p.x,p.z)<-1){bridge=p;break}
}
assert(bridge,'deep water bridge test location');
const t=newTrip(0,{...bridge,yaw:bridge.yaw+Math.PI/2});
for(let i=0;i<240&&!t.obstacle;i++)t.step(1/60,{manual:true});
assert(t.obstacle&&Math.hypot(t.p.x-bridge.x,t.p.z-bridge.z)<sakura.edge.w+.2);
assert(floor(t.p.x,t.p.z)>2);
t.place(bridge);
assert(!t.obstacle,'placing the car clears the previous contact warning');
assert(hills>=8&&points>700);

// Lighting normals must agree across streaming boundaries where neighboring
// terrain triangles meet, including cells adaptively split at the shore.
const seamTiles=new Set(),seamVertices=new Map();
for(const {edge,d} of spots){
 const p=sample(edge,d+44),i=Math.floor(p.x/TILE),j=Math.floor(p.z/TILE);
 for(const [a,b] of [[i,j],[i+1,j],[i,j+1]])seamTiles.add(a+','+b);
}
let sharedNormals=0,normalMismatch=0,unitError=0;
for(const tile of seamTiles){
 const [i,j]=tile.split(',').map(Number),{buffers:[p,c,,n]}=makeTile(i,j);
 for(let k=0;k<p.length/3;k++){
  if(c[k*4+3]!==30)continue;
  const x=p[k*3],y=p[k*3+1],z=p[k*3+2],v=n.subarray(k*3,k*3+3);
  unitError=Math.max(unitError,Math.abs(1-Math.hypot(...v)));
  if(x%TILE!==0&&z%TILE!==0)continue;
  const key=[x,y,z].map(q=>Math.round(q*1e5)).join(','),previous=seamVertices.get(key);
  if(previous){
   normalMismatch=Math.max(normalMismatch,Math.hypot(v[0]-previous.n[0],v[1]-previous.n[1],v[2]-previous.n[2]));
   if(tile!==previous.tile)sharedNormals++;
  }else seamVertices.set(key,{tile,n:Array.from(v)});
 }
}
assert(sharedNormals>100&&normalMismatch<1e-5&&unitError<1e-6,{sharedNormals,normalMismatch,unitError});
console.log({samples:points,steepContacts:hills,maxHeightErrorMeters:maxError,bridgeGuard:true,sharedNormals,normalMismatch,unitError});
