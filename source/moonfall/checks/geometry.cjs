'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),strict=require('node:assert/strict');
const Orbit=require('../orbit/sim.js'),LunarGeometry=require('../orbit/vendor/geometry.js');
const ctx={Orbit,LunarGeometry};vm.createContext(ctx);
for(const name of ['models','quality','tide','renderer'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../orbit',name+'.js'),'utf8'),ctx);
let resizes=0,now=100;ctx.fit=()=>resizes++;
const display=vm.runInContext('quality',ctx);
const frames=(n,gap)=>{for(let i=0;i<n;i++)display.observe(now+=gap,true)};
frames(80,16);strict.equal(display.level,2);display.observe(now,false);
frames(21,39);strict.equal(display.level,1);
frames(6,120);strict.equal(display.level,0);strict.equal(resizes,2);
display.choice='high';display.apply(false);frames(50,110);strict.equal(display.level,3);
console.log('PASS automatic quality step-down and explicit high-quality override');
const rng=Orbit.rng(959),near=(a,b,eps=1e-7)=>strict(Math.abs(a-b)<eps,`${a} / ${b}`);
let feet=0,projected=0;
for(let scene=0;scene<3;scene++){
 const w=Orbit.buildTerrain(scene),s=Orbit.create(w);
 const mesh=ctx.landscape(w);strict.equal(mesh.indices.length,(w.N-1)**2*6);
 if(scene===0){
   const tiles=ctx.tiledSurface(w),B=40;
   strict.equal(tiles.tiles.length*B*B,(w.N-1)**2);
   for(const tile of tiles.tiles)for(const [count,start] of tile.ranges){
     const edges=new Set();let twiceArea=0;
     for(let k=start;k<start+count;k+=3){
       const points=[0,1,2].map(i=>{
         const v=tiles.indices[k+i]-tile.base,x=v%w.N,z=Math.floor(v/w.N);
         strict(x>=0&&x<=B&&z>=0&&z<=B);
         if(!x||x===B||!z||z===B)edges.add(v);
         return [x,z];
       });
       const [[x,z],[a,b],[c,d]]=points,area=(b-z)*(c-x)-(a-x)*(d-z);
       strict(area>0);twiceArea+=area;
     }
     strict.equal(twiceArea,2*B*B);strict.equal(edges.size,4*B);
   }
   console.log('PASS terrain patches cover every tile and share unit-spaced edges at all detail levels');
 }
 for(let i=0;i<800;i++){
   const dist=i%3===0?500:23;
   Object.assign(s,{r:rng()-.5,p:rng()-.5,x:dist*(rng()-.5)*2,z:dist*(rng()-.5)*2,y:rng()*165});
   const frame=ctx.pose(s),info=Orbit.contacts(w,s);
   let count=0,min=s.y+1.1-w.surface(s.x,s.z),reach=0;
   for(const [lx,lz] of Orbit.feet){
     const [x,y,z]=frame.toWorld([lx,0,lz]);
     const inside=Math.hypot(x,z)<=w.m.rad;if(inside)count++;
     const u=x/w.CELL+(w.N-1)/2,v=z/w.CELL+(w.N-1)/2,a=Math.floor(u),b=Math.floor(v);
     const start=(b*(w.N-1)+a)*6+(u-a+v-b<1?0:3);
     const points=[0,1,2].map(k=>{const o=mesh.indices[start+k]*10;return mesh.vertices.subarray(o,o+3)});
     const [A,B,C]=points;
     const area=(P,Q)=>(P[0]-x)*(Q[2]-z)-(P[2]-z)*(Q[0]-x);
     const ground=(A[1]*area(B,C)+B[1]*area(C,A)+C[1]*area(A,B))/(area(B,C)+area(C,A)+area(A,B));
     near(ground,w.floor(x,z));min=Math.min(min,y-(inside?0:ground));reach=Math.max(reach,Math.hypot(x,z));feet++;
   }
   near(min,info.gap);near(reach,info.reach);strict.equal(count,info.on);
   const W=i%2?390:1440,H=i%2?644:678;
   const camera=ctx.cameraFor({mode:i%3,zoom:1,yaw:rng()-.5,pitch:0},w,s,W,H);
   const point=frame.toWorld([0,4.8,0]),screen=camera.project(point),delta=point.map((p,k)=>p-camera.eye[k]);
   const dot=d=>d.reduce((sum,t,k)=>sum+t*delta[k],0);
   if(screen.z>1){near(screen.x,W*(.5+.5*dot(camera.r)/screen.z/camera.sx));near(screen.y,H*(.5-.5*dot(camera.u)/screen.z/camera.sy));projected++}
 }
}
console.log('3D mesh / contact / camera agreement:',feet,'feet,',projected,'visible projections');
