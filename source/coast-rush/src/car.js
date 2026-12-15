// All shells use +Z for the tail and share the same physical suspension points.
import * as T from 'three';
import {PI,TAU,cos,sin,vec,clamp,damp,Batch,canvas,tex} from './core.js';
import {paints} from './data.js';
import {body,wheel,outlets} from './coachwork.js';
import {carMaterial} from './finish.js';
let shade,glare,headlight;
// The same player/AI shell is reused across the grid. Keep at most eighteen geometries
// of each kind, and let the scene manager reclaim materials and per-car lights.
const models=new Map();
function carParts(id,detail,mat){
 const key=2*id+Number(detail);
 if(!models.has(key)){
   const cage=body(id,detail),shell=cage.geo(),tire=wheel(mat,id,detail).geometry;
   const travel=new Float32Array(cage.p.length/3);
   if(id===2)for(let i=cage.wingStart;i<cage.wingEnd;i++){
    const y=cage.p[i*3+1],z=cage.p[i*3+2];travel[i]=clamp((y-.79)/.14)*(.177+(z-2.08)*.381);
   }
   shell.setAttribute('wing',new T.BufferAttribute(travel,1));
   tire.setAttribute('wing',new T.BufferAttribute(new Float32Array(tire.attributes.position.count),1));
   shell.userData.shared=tire.userData.shared=true;
   models.set(key,{shell,tire});
 }
 return models.get(key);
}

function alphaPlane(texture,x,y,z,w,h,op,mode=false){let m=new T.MeshBasicMaterial({map:texture,transparent:true,opacity:op,depthWrite:false,blending:mode?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide});let obj=new T.Mesh(new T.PlaneGeometry(w,h),m);obj.position.set(x,y,z);return obj}
export function makeCar(id=0,color=paints[0][1],stripe=0,sky,detail=true){
 if(!shade){shade=tex(canvas(256,512,(c,w,h)=>{c.filter='blur(13px)';c.fillStyle='#040313';c.fillRect(28,39,200,434);c.filter='blur(5px)';c.fillRect(39,47,178,418)}));shade.shared=true;glare=tex(canvas(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'#ff2a16c9');g.addColorStop(.45,'#ff0d1450');g.addColorStop(1,'#ff142000');c.fillStyle=g;c.fillRect(0,0,128,128)}));glare.shared=true;
   headlight=tex(canvas(256,128,c=>{let g=c.createRadialGradient(128,64,2,128,64,60);g.addColorStop(0,'#dfffffd7');g.addColorStop(.24,'#56f4ff54');g.addColorStop(1,'#22aeff00');c.fillStyle=g;c.fillRect(0,0,256,128);c.filter='blur(3px)';c.fillStyle='#98ecff87';c.fillRect(0,62,256,4)}));headlight.shared=true
 }
 const root=new T.Group(),chassis=new T.Group(),mat=carMaterial(sky,id,color,stripe),parts=carParts(id,detail,mat),wheels=[],light=[],leds=[];
 const hull=new T.Mesh(parts.shell,mat),tire=new T.Mesh(parts.tire,mat);root.add(chassis);chassis.add(hull);if(detail)hull.layers.enable(3);
 for(let s of [-1,1]){
  for(let z of [-1.383,1.366]){const w=new T.Group(),m=tire.clone();w.position.set((z>0?.889:.871)*s,.366,z);m.scale.x=s;if(detail)m.layers.enable(3);w.add(m);root.add(w);wheels.push([w,m,z]);if(detail&&id!==5){const cal=new T.Mesh(new T.BoxGeometry(.019,.201,.106),new T.MeshBasicMaterial({color:id===2?0xf22a12:0xffb813}));cal.position.set((z>0?1.036:1.018)*s,.366,z+.155);chassis.add(cal)}}
  let glow=alphaPlane(glare,s*.63,[.699,.757,.657][id%3],2.383,1.061,.531,.37,true);chassis.add(glow);light.push(glow);
  if(detail){let bloom=alphaPlane(headlight,.647*s,[.516,.61,.431,.528,.63,.376,.634,.809,.524][id],id===5?-2.478:-2.396,id===5?2.36:1.24,.592,.6,true);bloom.material.color.set(id===4?0xffe293:0xe2fcff);chassis.add(bloom);leds.push(bloom)}
 }
 const flame=new Batch();for(let s of [-1,1])for(let [x,y,sr] of outlets[id])for(let j=0;j<7;j++){let p=(a,r,z)=>[s*x+cos(a)*r*sr*11,y+sin(a)*r*sr*10,z];let a=j*TAU/7,d=a+TAU/7;flame.face(p(a,.003,1.3),p(d,.003,1.3),p(d,.136,0),p(a,.136,0),0xffffff,6)}
 let jet=flame.mesh(mat);jet.geometry.setAttribute('wing',new T.BufferAttribute(new Float32Array(flame.p.length/3),1));jet.position.z=2.425;chassis.add(jet);jet.visible=false;
 let base=alphaPlane(shade,.022,.024,.035,3.09,5.85,.89);base.material.color.set(0x251f2d);base.rotation.x=-PI/2;root.add(base);
 root.scale.set(id===2?1.024:1,1,id%3===1?.906:1);
 const uni=mat.uniforms;
 return {root,chassis,mat,wheels,uni,id,base,paint(c,st){uni.tone.value.copy(vec(c));uni.stripe.value=st},
  update(dt,speed,turn,roll,brake,boost,night,tunnel){
   for(let [w,m,z] of wheels){m.rotation.x-=speed*dt/.365;w.rotation.y=z<0?-turn*.257:0}chassis.rotation.z=roll;if(id===2){const amount=clamp((speed-30)/33)*(.57+.58*brake);uni.lift.value=damp(uni.lift.value,amount,6,dt)}
   uni.brake.value=brake;uni.boost.value=boost;uni.night.value=night;uni.tunnel.value=tunnel;
   for(let g of light)g.material.opacity=.29+.36*night+brake*.59+.24*tunnel;
   for(let g of leds)g.material.opacity=(id===5?.82:.161)+.32*night+.31*tunnel+.07*boost;
   jet.visible=boost>.04;jet.scale.z=boost*(.72+Math.random()*.51);
  }}
}

