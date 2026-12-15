import assert from 'node:assert/strict';
import {MeshData} from '../src/core.js';
import {closest,spots} from '../src/roam/atlas.js';
import {teaRow} from '../src/roam/tea.js';
import {groundHeight} from '../src/roam/trip.js';

const tiles=[];
for(const spot of spots.filter(s=>s.area===3)){
 const {edge}=spot,start=closest(spot.x,spot.z).i;
 const patch=new MeshData();
 for(let i=start-12;i<start+12;i++){
  const p=edge.points[i-1],q=edge.points[i];
  for(const side of [-1,1])teaRow(patch,p,q,edge,i,side,()=>true);
 }
 tiles.push(patch);
}
for(const patch of tiles){
 assert(patch.i.length>1000,'tea hedges should be visible on both approaches');
 assert(patch.fine.length>0,'keep silhouette shoots in the near draw range');
 assert(patch.i.length<=24*2*3*48*3,'keep hedges within the geometry budget');
 assert(patch.p.length/3<=24*2*3*(35+16*12),'indexed foliage budget');
 let tallest=0,buried=0;
 for(let i=0;i<patch.p.length/3;i++){
  const [x,y,z]=patch.p.slice(i*3,i*3+3),base=groundHeight(x,z),above=patch.u[i*2+1];
  const road=closest(x,z);
  assert(road.gap-road.edge.w>4.15,'leaves must stay clear of the road shoulder');
  assert(Math.abs(y-base-above)<1e-8,'every vertex records its height from the rendered terrain');
  assert.equal(patch.c[i*4+3],38);
  assert(patch.n.slice(i*3,i*3+3).every(Number.isFinite),'normals are finite');
  if(above<-.08)buried++;
  tallest=Math.max(tallest,above);
 }
 assert(buried>100,'tea rows sink their outer edges into the terrain');
 assert(tallest>.6&&tallest<1.22,'tea bushes should remain low and rounded');
}
const b=new MeshData(),{edge}=spots[6],i=14;
teaRow(b,edge.points[i-1],edge.points[i],edge,i,1,()=>false);
assert.equal(b.i.length,0,'reserved footprints must stay clear');
console.log('Tea rows follow both scenic approaches, remain below 1.22 m, and avoid the road and reserved footprints.');
