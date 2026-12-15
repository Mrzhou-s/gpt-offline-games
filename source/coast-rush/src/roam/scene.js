import {garden} from '../garden.js';
import {skyLight} from '../atmosphere.js';
import {forest} from '../forest.js';
import {roamEcology} from '../nature.js';
import * as T from 'three';
import {U,shader,unpack,dispose,vec,clamp,damp,sin,cos,PI,canvas} from '../core.js';
import {roamSurfaces} from '../world.js';
import {weather} from '../pavement.js';
import {makeCar} from '../car.js';
import {showroom} from './showcase.js';
import {groundCover} from './ground-cover.js';
import {loadSky} from '../sky.js';
import {paints} from '../data.js';
import {districts,TILE,climate,field,angleDiff} from './atlas.js';
import {makeTile,makeHorizon} from './land.js';
import {floor,groundHeight,ride} from './trip.js';
import {contacts} from './contact.js';
import {skyVertex,panorama,landVertex,landFragment} from './light.js';

const twilight=[0,0,0,0,.14,0,1,1,0],stars=[0,0,1,0,0,.92,.02,0,1];
const tints=[0x19aec7,0x419893,0x193454,0x208879,0x50a8aa,0x162752,0x92543d,0xc85e51,0x115577].map(vec);
const air=[0x5793a7,0x709b98,0x2b4564,0x639485,0xa4909d,0x243e65,0xad5a48,0x995265,0x19405a].map(vec);
const frame=()=>new Promise(r=>requestAnimationFrame(r));
const soil=districts.map(d=>vec(d.soil));
// The original vehicle shader takes a single panorama in addition to its
// cube probe. Blend a small reflection panorama only while crossing biomes.
function paintSky(skies){
 const image=canvas(1024,256,()=>{}),ctx=image.getContext('2d');
 const pan=new T.CanvasTexture(image);pan.wrapS=T.RepeatWrapping;pan.shared=true;
 const weights=new Float32Array(skies.length),last=new Float32Array(skies.length);
 function sample(c){
  weights.fill(0);
  for(let i=0;i<4;i++)weights[districts[c.ids[i]].sky]+=c.weights[i];
  const single=weights.findIndex(w=>w>.999);
  if(single>=0)return skies[single];
  if(weights.some((w,i)=>Math.abs(w-last[i])>.014)){
   ctx.clearRect(0,0,image.width,image.height);ctx.globalCompositeOperation='lighter';
   for(let i=0;i<weights.length;i++)if(weights[i]>0){
    ctx.globalAlpha=weights[i];ctx.drawImage(skies[i].image,0,0,image.width,image.height)
   }
   last.set(weights);pan.needsUpdate=true
  }
  return pan
 }
 return {sample,dispose(){pan.dispose()}}
}
function stream(group,material,settings,trees,plants3D){
 const loaded=new Map(),pending=new Set();
 const contact=contacts(groundHeight);
 const view=new T.Frustum(),matrix=new T.Matrix4(),corner=new T.Vector4();
 let worker,active=new Set(),last='';
 function stop(){worker?.terminate();worker=null;pending.clear()}
 if(typeof Worker!=='undefined'&&typeof __ROAM__==='string'){
  const url=URL.createObjectURL(new Blob([__ROAM__],{type:'text/javascript'}));
  try{
   worker=new Worker(url);
   worker.onmessage=({data})=>{
    const key=data.i+','+data.j;pending.delete(key);
    if(active.has(key)&&!loaded.has(key))attach(key,data)
   };
   worker.onerror=e=>{e.preventDefault();stop();last=''}
  }catch{stop()}finally{URL.revokeObjectURL(url)}
 }
 function attach(key,{buffers,solid,coarseCount,limits,patches,water:rectangles}){
  trees.add(key,buffers[5]);plants3D.add(key,buffers[6]);
  const geo=unpack(buffers),mesh=new T.Mesh(geo,patches.length?[material]:material);
  if(patches.length)geo.addGroup(0,coarseCount);
  for(const patch of patches){
   const box=patch.box;
   patch.bounds=new T.Box3(new T.Vector3().fromArray(box),new T.Vector3().fromArray(box,3)).expandByScalar(.27)
  }
  mesh.onBeforeRender=()=>{geo.setDrawRange(0,limits[material.uniforms.pass.value])};
  mesh.layers.enable(1);if(limits[1])mesh.layers.enable(2);
  mesh.geometry.computeBoundingBox();
  // Only a visible water surface warrants another render of the world.
  const water=rectangles.map(([x,z,u,v])=>new T.Box3(new T.Vector3(x,0,z),new T.Vector3(u,0,v)));
  contact.add(key,solid);
  loaded.set(key,{mesh,water,coarseCount,patches});group.add(mesh)
 }
 function sync(x,z,instant,yaw=0){
  const i=Math.floor(x/TILE),j=Math.floor(z/TILE),reach=settings.quality?3:2;
  const ax=Math.floor((x+Math.sin(yaw)*117)/TILE)-i,az=Math.floor((z-Math.cos(yaw)*117)/TILE)-j;
  const k=i+','+j+':'+reach+':'+ax+','+az;
  // Leave a margin for the mirror camera and the local light map.
  for(const {mesh} of loaded.values()){
   const {min,max}=mesh.geometry.boundingBox;
   const dx=Math.max(0,min.x-x,x-max.x),dz=Math.max(0,min.z-z,z-max.z);
   const distanceSq=dx*dx+dz*dz;
   mesh.visible=distanceSq<(settings.quality?569:378)**2
  }
  if(!instant&&last===k)return;
  last=k;
  const queue=[];active=new Set();
  for(let a=Math.min(-reach,-reach+ax);a<=Math.max(reach,reach+ax);a++)for(let b=Math.min(-reach,-reach+az);b<=Math.max(reach,reach+az);b++){
   const u=i+a,v=j+b,key=u+','+v,rank=a*a+b*b;
   active.add(key);
   if(!loaded.has(key))queue.push({u,v,key,rank})
  }
  for(const [key,{mesh}] of loaded)if(!active.has(key)){
   group.remove(mesh);mesh.geometry.dispose();trees.remove(key);plants3D.remove(key);loaded.delete(key);contact.remove(key)
  }
  const priority=({u,v,rank})=>rank<3?rank-5:(u-i-ax*.64)**2+(v-j-az*.64)**2;
  for(const {u,v,key,rank} of queue.sort((a,b)=>priority(a)-priority(b))){
   if(!worker||rank<=2)attach(key,makeTile(u,v));
   else if(!pending.has(key)){pending.add(key);worker.postMessage([u,v])}
  }
 }
 return {sync,cull(cam,limit){
  view.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(const {mesh,coarseCount,patches} of loaded.values()){
   // Keep the auxiliary camera layers independent from the driver's view.
   const geo=mesh.geometry,box=geo.boundingBox,dist=box.distanceToPoint(cam.position);
   if(!mesh.visible||dist>=limit+3||!view.intersectsBox(box)){mesh.layers.disable(0);continue}
   mesh.layers.enable(0);
   if(!patches.length)continue;
   geo.groups.length=1;
   let range=geo.groups[0];range.count=coarseCount;
   const reach=settings.quality?126:91;
   if(dist>=reach)continue;
   for(const {start,count,bounds,grass} of patches){
    if(bounds.distanceToPoint(cam.position)>(grass?82:reach)||!view.intersectsBox(bounds))continue;
    if(range.start+range.count===start)range.count+=count;
    else {geo.addGroup(start,count);range=geo.groups.at(-1)}
   }
  }
 },lakeWindow(cam,mirror,target){
  // Project the actual water patches into the mirror, keeping the same
  // projection and texel density. Include a guard band for distorted UVs.
  matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  let left=1,bottom=1,right=0,top=0;
  for(const {mesh,water} of loaded.values()){
   if(!mesh.layers.isEnabled(0))continue;
   for(const box of water){
    if(box.distanceToPoint(cam.position)>358||!view.intersectsBox(box))continue;
    for(let j=0;j<4;j++){
     corner.set(j&1?box.min.x:box.max.x,0,j&2?box.min.z:box.max.z,1).applyMatrix4(matrix);
     if(corner.w<=.01){target.scissorTest=false;return true}
     const x=.5+.5*corner.x/corner.w,y=.5+.5*corner.y/corner.w;
     left=Math.min(left,x);bottom=Math.min(bottom,y);
     right=Math.max(right,x);top=Math.max(top,y)
    }
   }
  }
  if(right<=left||top<=bottom)return false;
  const x=Math.floor(clamp(left-.035)*target.width),y=Math.floor(clamp(bottom-.075)*target.height);
  target.scissor.set(x,y,Math.ceil(clamp(right+.035)*target.width)-x,Math.ceil(clamp(top+.075)*target.height)-y);
  target.scissorTest=true;
  return true
 },blocked:contact.blocked,camera:contact.camera,footprints:contact.footprints,get ready(){return active.size===loaded.size},close(){
  stop();active.clear();
  for(const {mesh} of loaded.values()){group.remove(mesh);mesh.geometry.dispose()}
  loaded.clear();contact.clear()
 }}
}
export async function makeExcursion(render,lens,prefs,trip){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.16,1940);
 const small=matchMedia('(pointer:coarse)').matches||prefs.quality===0;
 const skies=[];
 for(let i=0;i<6;i++)skies.push(await loadSky(i,Math.min(small?2048:4096,render.capabilities.maxTextureSize)));
 const maps=await roamSurfaces();
 maps.cover=groundCover();
 const fallback=paintSky(skies);
 const uniforms={...weather(0,maps.facade),...skyLight(skies[0],new T.Vector3(),5),...Object.fromEntries(Object.entries(maps).map(([k,m])=>[k,U(m)])),
   lakeMap:U(null),lakeClip:U(new T.Matrix4()),lakeLight:U(0),polar:U(0),rangeEnd:U(502),dusk:U(0),midnight:U(0),elapsed:U(0),aim:U(new T.Vector3()),beams:U(0),seaTint:U(new T.Vector3()),fogCol:U(new T.Vector3()),roamCar:U(new T.Vector4(1e6,1e6,0,1))};
 const light={s0:U(null),s1:U(null),s2:U(null),s3:U(null),weights:U(new T.Vector4()),polar:uniforms.polar,sun:uniforms.sun,dusk:uniforms.dusk,midnight:uniforms.midnight,elapsed:uniforms.elapsed};
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),shader(light,skyVertex,panorama,{depthWrite:false}));
 sky.layers.enable(1);sky.renderOrder=1e3;sky.frustumCulled=false;
 const land=shader(uniforms,landVertex,landFragment),group=new T.Group(),life=roamEcology(uniforms);
 const horizon=new T.Group();
 for(const buffers of makeHorizon()){
  const mesh=new T.Mesh(unpack(buffers),land);mesh.renderOrder=2;horizon.add(mesh)
 }
 scene.add(sky,group,life.group,horizon);
 const trees=forest(group,uniforms),plants3D=garden(group,uniforms);
 const tiles=stream(group,land,prefs,trees,plants3D),p=trip.p;
 let hero,studio,orbit=p.yaw;
 function car(id){
  const swap=!!hero;
  if(swap)dispose(hero.root);
  trip.car=id;
  hero=makeCar(id,paints[prefs.paint[id]][1],prefs.stripe[id],skies[0]);scene.add(hero.root);
  // The opaque car covers a substantial patch of road in chase view.
  // Let that depth reject covered fragments before expensive soil shading.
  hero.root.traverse(obj=>{if(obj.isMesh&&!obj.material.transparent)obj.renderOrder=-1});
  if(swap)trip.ensureClear(tiles.blocked)
 }
 car(trip.car);
 const world={uniforms,trees,plants3D,lakeWindow:tiles.lakeWindow};
 const right=[1,0,0],forward=[0,0,-1];
 const route={frame:()=>({f:forward,r:right})};
 function draw(time,dt,print=false){
  tiles.sync(p.x,p.z,trip.changed,p.yaw);
  const c=climate(p.x,p.z),u=uniforms;
  light.weights.value.fromArray(c.weights);
  const dusk=u.dusk.value=field(c,twilight),night=u.midnight.value=field(c,stars);
  u.polar.value=field(c,[0,0,1,0,0,0,0,0,.16]);
  u.elapsed.value=prefs.motion?time:0;
  u.beams.value=night;u.rangeEnd.value=prefs.quality?534:342;
  u.sun.value.set(.785-.986*dusk-.28*night,.347-.14*dusk,-.614-.349*dusk-.19*night).normalize();
  u.fogCol.value.set(0,0,0);u.seaTint.value.set(0,0,0);
  u.skyTop.value.set(0,0,0);u.skyRim.value.set(0,0,0);u.bounce.value.set(0,0,0);
  for(let i=0;i<4;i++){
   const id=c.ids[i];light['s'+i].value=skies[districts[id].sky];
   const palette=light['s'+i].value.userData;
   u.skyTop.value.addScaledVector(palette.top,c.weights[i]);
   u.skyRim.value.addScaledVector(palette.rim,c.weights[i]);
   u.bounce.value.addScaledVector(soil[id],c.weights[i]);
   u.fogCol.value.addScaledVector(air[id],c.weights[i]);
   u.seaTint.value.addScaledVector(tints[id],c.weights[i])
  }
  hero.uni.pan.value=fallback.sample(c);
  const a=p.yaw,X=sin(a),Z=-cos(a),{h,grade,bank,pitch,roll}=ride(p.x,p.z,a,trip.car);
  right[0]=-Z;right[1]=bank;right[2]=X;
  forward[0]=X;forward[1]=grade;forward[2]=Z;
  u.aim.value.set(...forward);
  hero.root.position.set(p.x,h,p.z);hero.root.rotation.set(pitch,-a,roll,'YXZ');
  hero.update(dt,p.v,p.steer,p.steer*.012,p.brake,0,night,0);
  const photo=trip.mode==='photo'?trip.photo:null;
  hero.root.visible=!photo?.hide;
  u.roamCar.value.set(photo?.hide?1e6:p.x,photo?.hide?1e6:p.z,X,-Z);
  if(trip.changed)orbit=a;
  orbit+=angleDiff(a,orbit)*(1-Math.exp(-dt*9));
  trip.changed=false;
  const far=trip.cam===1,hood=trip.cam===2;
  const yaw=photo?photo.yaw:orbit+trip.look;
  const dist=photo?photo.distance:far?11:hood?-1.68:7.25;
  const lift=photo?photo.height:far?4.64:hood?1.59:2.37;
  let x=p.x-sin(yaw)*dist,z=p.z+cos(yaw)*dist;
  let y=Math.max(h+lift-grade*dist,floor(x,z)+.36,.45);
  let obstruction=0;
  if(dist>1){
   const eyeBase=h+.92,steps=Math.ceil(dist/1.45);
   for(let i=1;i<steps;i++){
    const f=i/steps,top=floor(p.x+(x-p.x)*f,p.z+(z-p.z)*f)+.31;
    y=Math.max(y,eyeBase+(top-eyeBase)/f)
   }
   const fraction=tiles.camera(p.x,eyeBase,p.z,x,y,z);
   x=p.x+(x-p.x)*fraction;z=p.z+(z-p.z)*fraction;y=eyeBase+(y-eyeBase)*fraction;
   // If a wall is closer than the rear bumper, lift the chase camera
   // above the roof and keep the car in shot as the view contracts.
   if(fraction<1&&!photo?.hide){
    obstruction=clamp((4.9-dist*fraction)/2.25);
    y=Math.max(y,h+1.32+obstruction*2.76,floor(x,z)+.39)
   }
  }
  life.update(time,p.x,p.z,h,c,prefs.quality,prefs.motion);
  cam.position.set(x,y,z);cam.aspect=render.domElement.clientWidth/Math.max(1,render.domElement.clientHeight);
  cam.fov=photo?photo.fov:hood?68:54+clamp(p.v/50)*4;
  if(photo){
   if(photo.hide)cam.rotation.set(photo.tilt,-yaw+photo.pan,0,'YXZ');
   else {cam.lookAt(p.x,h+photo.aim,p.z);cam.rotateY(photo.pan);cam.rotateX(photo.tilt)}
  }else{
   const follow=(far?-.226:hood?-.087:-.106)+grade*.76;
   const down=Math.atan2(h+.57-y,Math.hypot(x-p.x,z-p.z)+1.06);
   cam.rotation.set(follow+(down-follow)*obstruction,-yaw,.17*bank,'YXZ')
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld();tiles.cull(cam,u.rangeEnd.value);
  for(const m of horizon.children){
   const b=m.geometry.boundingSphere,dist=b.center.distanceToSquared(cam.position);
   m.visible=dist<(1930+b.radius)**2;
  }
  lens.shoot(scene,cam,{world,route,vehicles:[hero],index:0},hero,
   {t:time,actor:{d:0,v:Math.abs(p.v),brake:p.brake,boost:0},bloom:.139+.167*night,print,hideCar:!hero.root.visible,film:!!photo?.focus})
 }
 async function landAt(){
  tiles.sync(p.x,p.z,true,p.yaw);
  const limit=performance.now()+2200;
  while(!tiles.ready&&performance.now()<limit)await frame()
 }
 await landAt();
 // Older saves can resume at a position occupied by the updated scenery.
 if(trip.ensureClear(tiles.blocked))await landAt();
 return {draw,landAt,car,tiles,cam,scene,
  preview(id,rear){studio??=showroom(render,prefs,skies[0]);return studio.still(id,rear)},
  close(){
  studio?.close();
  tiles.close();plants3D.dispose();trees.dispose();land.dispose();maps.facade.dispose();maps.autumn.dispose();maps.cover.dispose();
  fallback.dispose();for(const t of skies)t.dispose();
  for(const obj of [...scene.children])dispose(obj)
 }}
}
