// Evaluate the whole driving area, including hard props whose owner is a
// different tile. Explicitly test the mutual spacing the lane audit misses.
import assert from 'node:assert/strict';
import {makeTile} from '../src/roam/land.js';
import {WORLD,TILE,closest,roads} from '../src/roam/atlas.js';
import {groundHeight} from '../src/roam/trip.js';
import {clearOf} from '../src/roam/sites.js';
import {contacts,carFootprints} from '../src/roam/contact.js';
const world=contacts(groundHeight);
const cells=new Map(),issues=[],plants=[],trees=[];
const rail=s=>s[2]===.155,light=s=>s[2]===.37||s[2]===.24;
const key=(x,z)=>Math.floor(x/32)+Math.floor(z/32)*1000;
const n=Math.ceil(WORLD/TILE);
let tiles=0,towers=0,tea=0,lights=0,minLamp=Infinity,sites=0,rails=0,flowers=0;
function overlap(a,b){
 if(!a[3])return !clearOf(b,a[0],a[1],a[2]);
 if(!b[3])return !clearOf(a,b[0],b[1],b[2]);
 function separated(u,v){
  const x=v[0]-u[0],z=v[1]-u[1],c=Math.cos(u[4]),s=Math.sin(u[4]);
  const p=Math.abs(Math.cos(u[4]-v[4])),q=Math.abs(Math.sin(u[4]-v[4]));
  return Math.abs(x*c+z*s)>=u[2]+p*v[2]+q*v[3]||Math.abs(x*s-z*c)>=u[3]+q*v[2]+p*v[3]
 }
 return !separated(a,b)&&!separated(b,a)
}
function each(x,z,fn,range=1){
 const center=key(x,z);
 for(let i=-range;i<=range;i++)for(let j=-range;j<=range;j++){
  const cell=cells.get(center+i*1000+j);
  if(cell)for(const b of cell)fn(b)
 }
}
for(let i=-n;i<n;i++)for(let j=-n;j<n;j++){
 const {solid,buffers:[p,c,uv,,,wood,garden]}=makeTile(i,j);tiles++;
 world.add(i+','+j,solid);
 for(const a of solid){
  assert(a.every(Number.isFinite));
  const [x,z,w,l,r]=a;
  each(x,z,b=>{
   if(rail(a)&&rail(b))return; // Posts and rails intentionally join end to end.
   if(overlap(a,b))issues.push(['overlap',a,b])
  },2);
  if(rail(a)){
   rails++;
   for(const v of [-l,0,l]){
    const road=closest(x+v*Math.sin(r),z-v*Math.cos(r));
    if(road.gap<road.edge.w+w-.005)issues.push(['rail',a,road.gap-road.edge.w]);
   }
  }
  if(light(a))lights++;
  if(w===8.95*.89+1||w===8.95*.83+1){
   let bottom=Infinity;
   for(let k=0;k<p.length/3;k++){
    if(c[4*k+3]===0&&Math.abs(c[4*k]-153/255*.91)<.00001&&Math.abs(c[4*k+1]-42/255*.91)<.00001)
     bottom=Math.min(bottom,p[k*3+1])
   }
   assert(Number.isFinite(bottom));
   const e=(w-1)*10.5/8.95;
   for(let u=-e;u<e;u+=.42)for(let v=-e;v<e;v+=.42){
    if(groundHeight(x+u,z+v)>bottom-.5)issues.push(['buried tower',a])
   }
   towers++
  }
  if(!cells.has(key(x,z)))cells.set(key(x,z),[]);
  cells.get(key(x,z)).push(a);sites++
 }
 for(let k=0;k<wood.length;k+=9)trees.push([wood[k],wood[k+2]]);
 for(let k=0;k<garden.length;k+=7){
  const type=garden[k+5];
  if(type>0&&type<6){
   plants.push([garden[k],garden[k+2],.74*garden[k+3]]);flowers++
  }
 }
 for(let k=0;k<p.length/3;k++){
  const tag=c[k*4+3];
  if(tag!==38&&tag!==46)continue;
  const x=p[k*3],y=p[k*3+1],z=p[k*3+2],up=uv[k*2+1];
  if(Math.abs(y-groundHeight(x,z)-up)>.003)issues.push(['elevation',x,z,tag]);
  if(tag===38&&up>0&&uv[k*2]===0){
   tea++;
   if(k%4===0)plants.push([x,z,.018])
  }
 }
}
for(const [x,z] of trees)each(x,z,a=>{
 if(!light(a))return;
 const d=Math.hypot(a[0]-x,a[1]-z);
 minLamp=Math.min(minLamp,d);
 if(d<6.5)issues.push(['lamp next to trunk',x,z,d])
});
for(const [x,z,r] of plants)each(x,z,a=>{
 if(!clearOf(a,x,z,r))issues.push(['plant',x,z,r,a])
});
console.log({tiles,sites,rails,trees:trees.length,lights,minLamp,flowers,tea,towers,issues:issues.length});
if(issues.length){
 const counts={};for(const [name] of issues)counts[name]=(counts[name]||0)+1;
 console.log(counts);
 for(const name in counts)console.log(JSON.stringify(issues.filter(a=>a[0]===name).slice(0,4)))
}
assert.equal(issues.length,0);assert.equal(towers,6);
assert(tea>5000&&lights>1200&&flowers>20000&&rails>100);


// Query actual footprints after the entire world is registered. This also
// catches obstacles whose mesh belongs to a tile on the other side of the road.
let poses=0;
for(const road of roads)for(const p of road.points)for(const u of [-1.8,0,1.8]){
 const x=p.x+u*Math.cos(p.yaw),z=p.z+u*Math.sin(p.yaw);
 for(let id=0;id<carFootprints.length;id++){
  assert(!world.blocked(x,z,p.yaw,id),`car ${id} blocked along road ${road.id} at ${p.d} m, offset ${u}`);
  poses++;
 }
}
console.log({roads:roads.length,cars:carFootprints.length,poses});
