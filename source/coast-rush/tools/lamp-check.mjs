// Check actual emitted lamp bases rather than the nominal road centre.
import assert from 'node:assert/strict';
import {TILE,roads} from '../src/roam/atlas.js';
import {makeTile} from '../src/roam/land.js';
import {groundHeight,triangleHeight,roadHeight} from '../src/roam/trip.js';
import {rgb} from '../src/core.js';

const tiles=new Set();
for(const edge of roads)for(const p of edge.points)tiles.add(Math.floor(p.x/TILE)+','+Math.floor(p.z/TILE));
let deck=0,land=0,minimum=Infinity;
for(const key of tiles){
 const {buffers:[p,c],solid}=makeTile(...key.split(',').map(Number));
 const lamps=solid.filter(s=>s[2]===.37);
 if(!lamps.length)continue;
 const vertex=i=>p.subarray(i*3,i*3+3);
 function paint(i,hex){
  return c[i*4+3]===20&&rgb(hex).every((v,j)=>Math.abs(v-c[i*4+j])<1e-5)
 }
 for(let i=0;i<p.length/3-48;i++){
  const bridge=paint(i,0x58636a),stone=bridge?0x58636a:0x82766c;
  if(!bridge&&!paint(i,stone)||!paint(i+24,stone))continue;
  const a=vertex(i),b=vertex(i+7),x=(a[0]+b[0])*.5,z=(a[2]+b[2])*.5;
  const index=lamps.findIndex(([u,v])=>Math.hypot(u-x,v-z)<.002);
  if(index<0)continue;
  lamps.splice(index,1);
  let surface=groundHeight(x,z);
  if(bridge){
   deck++;
   // The 5-sided strut follows a 24-vertex box. Read its upward face.
   const bracket=i-20-24;
   assert(paint(bracket,0x716e69),'missing cantilever at '+key);
   const [v,w,y,u]=[8,9,10,11].map(j=>vertex(bracket+j));
   surface=Math.max(triangleHeight(x,z,v,w,y),triangleHeight(x,z,y,u,v));
   const contact=[v,w,y,u].some(q=>Math.abs(roadHeight(q[0],q[2])-q[1])<.52);
   assert(contact,'cantilever must meet road at '+key);
  }else land++;
  const bottom=a[1],top=b[1];
  assert(surface>=bottom-.002&&surface<=top+.078,'unseated lantern '+[key,x,z,surface,bottom,top]);
  minimum=Math.min(minimum,surface-bottom);
  i+=47
 }
 assert.equal(lamps.length,0,'missing lamp base '+key)
}
assert(deck>0&&land>0);
console.log({tiles:tiles.size,deck,land,minimumOverlapMetres:minimum});


