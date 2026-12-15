import assert from 'node:assert/strict';
import * as T from 'three';
import {forest} from '../src/forest.js';
import {crown} from '../src/arbor.js';
import {U} from '../src/core.js';
import {roamEcology} from '../src/nature.js';
import {climate,districts} from '../src/roam/atlas.js';

const ranges=[];
for(let kind=0;kind<3;kind++)for(let shape=0;shape<6;shape++){
 const sizes=[];
 for(let lod of [0,3,4,2]){
  let total=0;
  for(const g of crown(shape,lod,kind).filter(Boolean)){
   const [p,c,u,n,index]=g;
   for(const values of [p,c,u,n])assert(values.every(Number.isFinite));
   assert(index.every(i=>i*3<p.length));total+=index.length/3
  }
  sizes.push(total)
 }
 assert(sizes[0]>sizes[1]&&sizes[1]>sizes[2]&&sizes[2]>100&&sizes[3]===4);
 assert(sizes[1]<1600&&sizes[2]<450);
 const near=crown(shape,0,kind);
 assert.equal(near.length,2);
 const [p,c,uv,,index]=near[1];
 assert(sizes[0]<21500&&index.length/3>4000&&p.length%3===0);
 // Indexed petals must curve away from their own anchor. Shared shoot
 // vertices must agree exactly between the near and middle models.
 const shell=[],mid=crown(shape,3,kind)[1][0];
 let rim=0,core=0;
 for(let j=0;j<p.length/3;j++){
  const k=j*4;
  if(c[k+3]===2)shell.push(...p.subarray(j*3,j*3+3));
  else{
   const dr=Math.hypot(p[j*3]-c[k+1],p[j*3+1]-c[k+2],p[j*3+2]-uv[j*2]);
   if(dr>.02)rim++;
   if(dr<.001)core++
  }
 }
 assert(core>600&&rim>2600);
 assert.deepEqual(Float32Array.from(shell),mid);
 const [,target,axis]=crown(shape,3,kind)[1],far=crown(shape,4,kind)[1][0];
 const targets=new Set();
 for(let i=0;i<target.length/4;i++)targets.add([target[i*4+1],target[i*4+2],axis[i*2]].join());
 for(let i=0;i<far.length;i+=3)assert(targets.has(far.subarray(i,i+3).join()));
 assert(sizes[2]<200&&p.length<index.length*3);
 assert(uv.length===p.length/3*2);
 assert(near[0][4].length>5000);
 ranges.push(sizes)
}
const scene=new T.Group(),trees=forest(scene,{rangeEnd:U(500)});
const cam=new T.PerspectiveCamera(55,2,.12,720);
const records=new Float32Array([0,0,-12,10,0,1,2,0,.87,0,0,-55,10,0,1,1,0,.95,
  0,0,-129,10,0,1,0,0,.9,0,0,23,10,0,1,2,1,1]);
trees.add(1,records);
const prepare=()=>{cam.updateMatrixWorld();trees.prepare(cam,2,false)};
const active=()=>scene.children[0].children.filter(m=>m.visible);
const versions=()=>active().map(m=>[m.instanceMatrix.version,m.instanceColor.version,m.count]);
prepare();
const main=active().filter(m=>m.layers.isEnabled(0)),aux=active().filter(m=>m.layers.isEnabled(1));
assert.equal(main.length,4);assert.equal(aux.length,1);
assert(main.some(m=>m.material.defines?.SOLID===1));
assert.equal(main.filter(m=>m.material.defines?.MODELED===1).length,2);
assert(main.every(m=>m.geometry.index.count>12&&!m.material.defines?.CARD));
assert.equal(aux[0].count,4);assert.equal(aux[0].geometry.index.count,12);
assert(aux[0].layers.isEnabled(2)&&!aux[0].layers.isEnabled(0));
assert(main.every(m=>!m.layers.isEnabled(1)&&!m.layers.isEnabled(2)));
assert.equal(main[0].instanceMatrix,main[1].instanceMatrix);
// The same camera can switch off MSAA when the target becomes large.
// Only leaf ranges then use a cutout shader, with no re-upload.
const before=versions();
trees.prepare(cam,2,false,cam.position,false);
for(const mesh of main.filter(m=>Array.isArray(m.material))){
 const [stem,leaf]=mesh.material;
 assert(!stem.defines.CUTOUT&&leaf.defines.CUTOUT);
 const [a,b]=mesh.geometry.groups;
 assert.equal(a.start,0);assert.equal(a.count,b.start);
 assert.equal(b.start+b.count,mesh.geometry.index.count)
}
assert.equal(main.filter(m=>Array.isArray(m.material)).length,2);
prepare();assert.deepEqual(versions(),before);
assert(!main.some(m=>Array.isArray(m.material)));
const first=versions();prepare();cam.position.x+=.4;prepare();assert.deepEqual(versions(),first);
cam.position.x+=2;prepare();assert.deepEqual(versions(),first);
cam.rotation.y=Math.PI;prepare();assert.notDeepEqual(versions(),first);
trees.remove(1);prepare();assert.equal(active().length,0);
trees.dispose();assert.equal(scene.children.length,0);
const eco=roamEcology();
for(const [id,channel] of [[4,0],[7,1],[2,2],[0,3]]){
 const {x,z}=districts[id],c=climate(x,z);
 const update=(t,q,m)=>eco.update(t,x,z,4,c,q,m);
 update(2,2,true);assert(eco.group.visible);
 const [p,bird]=eco.group.children;
 assert(p.visible&&p.material.uniforms.weights.value.getComponent(channel)>.9);
 const old=bird.position.clone();update(3,2,true);assert(!bird.position.equals(old));
 update(4,0,true);assert(!eco.group.visible);update(5,2,false);assert(!eco.group.visible)
}
console.log('PASS foliage and bark, 18 shapes, proxy layers, cached transforms, rotation, removal and four climates');
console.log([0,1,2,3].map(l=>[Math.min(...ranges.map(v=>v[l])),Math.max(...ranges.map(v=>v[l]))]));
