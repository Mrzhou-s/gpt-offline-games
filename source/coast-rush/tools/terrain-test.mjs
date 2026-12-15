import assert from 'node:assert/strict';
import {Vector3,DoubleSide,Mesh,MeshBasicMaterial,Raycaster} from 'three';
import {makeRoute} from '../src/route.js';
import {cell,bank,mountain} from '../src/terrain.js';
import {reserve} from '../src/reserve.js';
import {expedition} from '../src/expedition.js';
import {MeshData,unpack} from '../src/core.js';
import {sectorFactory} from '../src/sector.js';

const v=a=>new Vector3(...a);
const ray=new Raycaster(),material=new MeshBasicMaterial({side:DoubleSide});
function hits(mesh,from,dir,range){
 ray.set(v(from),v(dir).normalize());ray.near=.001;ray.far=range;
 return ray.intersectObject(mesh,false).length>0
}
let portals=0,spans=0,roofs=0,sections=0;
for(let id=0;id<3;id++)for(const book of [0,1,2]){
 const route=makeRoute(id,book),w=route.w,build=sectorFactory(route);
 for(let n=0;n<=Math.floor(route.length/80);n++){
  const lo=n*80,hi=lo+80;
  const b=new MeshData();
  if(book===2)reserve(b,route,lo,hi);
  else for(let t=lo;t<hi;t+=4){
   if(cell(route,t)==='land')bank(b,route,t);
   if(cell(route,t)==='bore')mountain(b,route,t)
  }
  if(book!==2)expedition(b,route,lo,hi,false);
  if(b.i.length){
   const mesh=new Mesh(unpack(b.pack()),material);
   for(let d=lo+.5;d<hi;d+=2){
    const f=route.frame(d),kind=cell(route,Math.floor(d/4)*4);
    for(const x of [-w+.5,0,w-.5]){
     assert(!hits(mesh,f.point(x,.08),[0,1,0],4.72),'blocked lane '+[id,book,d,x]);
     if(id<2&&kind==='bore'){
      assert(hits(mesh,f.point(x,7.62),[0,1,0],116),'open roof '+[id,book,d,x]);roofs++
     }
    }
   }
   mesh.geometry.dispose()
  }
  // Test the actual sector data used by the worker, not just the helpers.
  for(const [p,c,uv,norm,index] of build(n).filter(Boolean)){
   for(const buffer of [p,c,uv,norm])assert(buffer.every(Number.isFinite));
   assert(index.every(i=>i*3<p.length));
  }
  sections++
 }
 for(let t=4;t<route.length;t+=4){
  const a=cell(route,t-4),z=cell(route,t);
  if(a===z)continue;
  const f=route.frame(t),b=new MeshData();
  if(a==='span'||z==='span'){
   if(book===2)reserve(b,route,t-4,t+4);
   else bank(b,route,a==='span'?t:t-4);
   const mesh=new Mesh(unpack(b.pack()),material);
   for(const x of [-w-14,-w-4,0,w+2.2,w+6.1]){
    const dir=a==='span'?1:-1;
    assert(hits(mesh,f.point(x,-8,-dir*1.2),f.f.map(q=>q*dir),2.8),'bridge daylight '+[id,book,t,x]);
   }
   mesh.geometry.dispose();spans++
  }
  if(id===2||a!=='bore'&&z!=='bore')continue;
  const dir=a==='bore'?-1:1,axis=f.f.map(q=>q*dir);
  mountain(b,route,a==='bore'?t-4:t);
  const mesh=new Mesh(unpack(b.pack()),material);
  for(let x=-w-15;x<=w+15;x+=1.25)for(const y of [1.8,4.1,9,12.2]){
   if(Math.abs(x)>w&&Math.abs(x)<w+1)continue;
   const cover=hits(mesh,f.point(x,y,-dir*.54),axis,1.43);
   assert.equal(cover,Math.abs(x)>w||y>7.55,'portal '+[id,book,t,x,y])
  }
  mesh.geometry.dispose();portals++
 }
}
console.log({portals,spans,roofs,sections});

