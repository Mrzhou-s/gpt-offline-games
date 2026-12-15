import {gardenModel} from '../src/garden.js';
// Check the loaded meshes along the complete network. Only test geometry in
// the three-metre driving corridor; exclude paint, asphalt and the water plane.
import assert from 'node:assert/strict';
import {crown} from '../src/arbor.js';
import {TILE,roads,closest} from '../src/roam/atlas.js';
import {makeTile} from '../src/roam/land.js';
import {elevation,roadHeight} from '../src/roam/trip.js';
const tiles=new Set(),issues=[];
for(const e of roads)for(const p of e.points)tiles.add(Math.floor(p.x/TILE)+','+Math.floor(p.z/TILE));
// Resolve all visible forest geometries, skipping only bounds clear of the lane.
const crowns=new Map();
let count=0,props=0,instances=0,treeProblems=0,petalVertices=0,maxPetalLift=0;
function checkTrees(key,trees){
 assert(trees.every(Number.isFinite)&&trees.length%9===0);
 for(let i=0;i<trees.length;i+=9){
  const [x,y,z,h,yaw,w,kind,shape]=trees.subarray(i,i+8);
  const scale=h/10,wide=scale*w,near=closest(x,z);
  instances++;
  if(!near||near.gap>3.15+8*wide)continue;
  const id=6*kind+shape;
  if(!crowns.has(id))crowns.set(id,[0,3,4].flatMap(lod=>crown(shape,lod,kind).filter(Boolean).map(b=>b[0])));
  const c=Math.cos(yaw)*wide,s=Math.sin(yaw)*wide;
  const limit=near.gap-3.15;
  for(const p of crowns.get(id)){
   for(let j=0;j<p.length;j+=3){
    const dx=c*p[j]+s*p[j+2],dz=c*p[j+2]-s*p[j];
    if(dx*dx+dz*dz<limit*limit)continue;
    const X=x+dx,Z=z+dz,H=y+p[j+1]*scale-elevation(X,Z);
    if(H<=.2||H>=3.4)continue;
    const q=closest(X,Z);
    if(q?.gap<=3.15){
     issues.push([key,'tree',kind,shape,x,z,h,w,q.gap,H]);
     treeProblems++;break
    }
   }
  }
 }
}
const models=new Map();
let foliage=0;
function checkGarden(key,data){
 assert(data.length%7===0&&data.every(Number.isFinite));
 for(let i=0;i<data.length;i+=7){
  const [x,y,z,s,yaw,kind]=data.subarray(i,i+6);
  foliage++;
  assert(kind>=0&&kind<=7&&Number.isInteger(kind)&&s>0);
  if(!models.has(kind)){
   const versions=(kind===0||kind>=6?[2,1,0]:[2,1]).map(detail=>gardenModel(kind,detail));
   models.set(kind,versions.map(b=>{
    const buffers=b.pack(),p=buffers[0];
    assert(buffers.every(a=>a.every(Number.isFinite)));
    assert(buffers[4].every(i=>i*3<p.length));
    let radius=0;
    for(let k=0;k<p.length;k+=3)radius=Math.max(radius,Math.hypot(p[k],p[k+2]));
    return {p,radius}
   }))
  }
  const c=Math.cos(yaw)*s,t=Math.sin(yaw)*s;
  const closestRoad=closest(x,z);
  for(const {p,radius} of models.get(kind)){
   if(!closestRoad||closestRoad.gap>3.15+radius*s+.21)continue;
   for(let j=0;j<p.length;j+=3){
    const X=x+c*p[j]+t*p[j+2],Z=z-t*p[j]+c*p[j+2];
    const h=y+s*p[j+1]-elevation(X,Z);
    if(h<.2||h>3.4)continue;
    if(closest(X,Z)?.gap<=3.15){issues.push([key,'garden',kind,X,Z,h]);break}
   }
  }
 }
}
for(const key of tiles){
 const [i,j]=key.split(',').map(Number);
 const {buffers:[p,col,uv,n,idx,trees,plants],solid}=makeTile(i,j);
 checkTrees(key,trees);checkGarden(key,plants);
 assert([p,col,uv,n].every(a=>a.every(Number.isFinite))&&idx.every(v=>v<p.length/3),key);
 for(const [x,z,r] of solid){
  const near=closest(x,z);
  if(near&&near.gap<r+3.15)issues.push([key,'solid',x,z,r,near.gap]);
  props++
 }
 for(let k=0;k<p.length;k+=3){
  const tag=col[k/3*4+3];
  if([30,31,32,36,26,17,25,33,34,39,41,42].includes(tag))continue;
  const x=p[k],z=p[k+2],y=p[k+1];
  if(tag===45){
   // Check each petal against the curved deck instead of the terrain datum.
   const lift=y-roadHeight(x,z);
   petalVertices++;
   maxPetalLift=Math.max(maxPetalLift,lift);
   if(!Number.isFinite(lift)||lift>.042||lift<-.008)issues.push([key,'petal',x,z,lift]);
   continue;
  }
  if(y<0||y>40)continue;
  const q=closest(x,z);
  if(!q||q.gap>3.15)continue;
  const height=y-elevation(x,z);
  if(height>.2&&height<3.4)issues.push([key,tag,x,z,q.gap,height]);
  count++
 }
}
console.log('Road tiles:',tiles.size,'props:',props,'central vertices:',count,'trees:',instances,'tree problems:',treeProblems,'issues:',issues.length,issues.slice(0,8));
assert.equal(issues.length,0);
assert(petalVertices>0);
console.log('Petal vertices:',petalVertices,'largest deck clearance in metres:',maxPetalLift.toFixed(3));
console.log('Checked',foliage,'garden instances');

