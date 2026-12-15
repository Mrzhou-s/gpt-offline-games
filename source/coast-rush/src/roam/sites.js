import {sin,cos,mix} from '../core.js';
import {TILE} from './atlas.js';
import {terrainCell,groundStep} from './trip.js';

// Clip terrain triangles to the footprint. The highest point can lie on a
// triangle edge cutting through the plot, not at a corner of the building.
export function reliefAt([x,z,w,l=w,a=0]){
 const r=Math.hypot(w,l),c=cos(a),s=sin(a),step=groundStep;
 let low=Infinity,high=-Infinity;
 function clip(vertices,index,side,limit){
  const result=[];
  let p=vertices.at(-1);
  for(const q of vertices){
   const u=side*p[index]-limit,v=side*q[index]-limit;
   if((u>0)!==(v>0))result.push(mix(p,q,u/(u-v)));
   if(v<=0)result.push(q);
   p=q
  }
  return result
 }
 for(let X=step*Math.floor((x-r)/step);X<=x+r;X+=step)
 for(let Z=step*Math.floor((z-r)/step);Z<=z+r;Z+=step){
  for(const tri of terrainCell(X,Z)){
   let poly=tri.map(({v:[u,y,v]})=>[(u-x)*c+(v-z)*s,y,(u-x)*s-(v-z)*c]);
   for(const sign of [1,-1]){
    poly=clip(poly,0,sign,w);poly=clip(poly,2,sign,l)
   }
   for(const [,y] of poly){low=Math.min(low,y);high=Math.max(high,y)}
  }
 }
 return {low,high}
}

export function clearOf([X,Z,w,l=0,a=0],x,z,r){
 const u=x-X,v=z-Z;
 if(!l)return u*u+v*v>(w+r)**2;
 const c=cos(a),s=sin(a);
 return Math.max(0,Math.abs(u*c+v*s)-w)**2+Math.max(0,Math.abs(u*s-v*c)-l)**2>r*r
}

// Every worker evaluates the same candidates on both sides of a tile seam.
// Priority depends only on the site, never on generation or arrival order.
export function planner(candidates){
 const plans=new Map();
 function block(i,j){
  const key=i+','+j;
  if(!plans.has(key)){
   if(plans.size>=128)plans.delete(plans.keys().next().value);
   plans.set(key,candidates(i,j))
  }
  return plans.get(key)
 }
 return function plan(i,j,landmarks){
  const X=i*TILE,Z=j*TILE,proposals=[],fences=[];
  const near=(x,z,r)=>x>=X-r&&x<X+TILE+r&&z>=Z-r&&z<Z+TILE+r;
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   const {sites,guards}=block(u,v);
   for(const a of guards)if(near(a[0],a[1],80))fences.push(a);
   for(const site of sites){
    if(near(site.x,site.z,76)&&landmarks.every(shape=>clearOf(shape,site.x,site.z,site.space)))
     proposals.push(site)
   }
  }
  const visible=[],hard=[...landmarks,...fences];
  for(const a of proposals){
   if(!near(a.x,a.z,28)||fences.some(f=>!clearOf(f,a.x,a.z,a.shape[2]+.17)))continue;
   const lost=proposals.some(b=>{
    if(a.rank>b.rank||a===b||a.rank===b.rank&&(a.x>b.x||a.x===b.x&&a.z>b.z))return false;
    return (a.x-b.x)**2+(a.z-b.z)**2<(a.space+b.space)**2
   });
   if(lost)continue;
   hard.push(a.shape);
   if(near(a.x,a.z,0))visible.push(a)
  }
  const clear=(x,z,r)=>hard.every(shape=>clearOf(shape,x,z,r));
  const {patches,guards}=block(i,j);
  return {visible,clear,patches,guards}
 }
}
