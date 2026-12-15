import {garden} from './garden.js';
import {forest,loadCanopyProxies} from './forest.js';
import {skyLight} from './atmosphere.js';
import * as T from 'three';
import {weather,streetShader} from './pavement.js';
import {cityMap} from './avenue.js';
import {sin,cos,vec,shader,U,unpack} from './core.js';
import {sectorFactory,span} from './sector.js';
import {asphalt,atlas,terrainDetail} from './art.js';

let road,cache,detail,plants;
const sheets=[__GROVE0__,__GROVE1__];
export async function loadSurfaces(id,wild=false){
 await loadCanopyProxies();
 if(cache?.id===id&&cache.wild===wild)return;
 if(!plants){
  const img=new Image();img.src=__BOTANY__;await img.decode();plants=new T.Texture(img);
  plants.needsUpdate=true;plants.anisotropy=2;plants.shared=true
 }
 let canopy=null;
 if(id!==2){
  const img=new Image();img.src=sheets[id];await img.decode();
  canopy=new T.Texture(img);canopy.needsUpdate=true;canopy.anisotropy=2;canopy.shared=true;
 }
 cache?.map.dispose();cache?.neon?.dispose();cache?.canopy?.dispose();
 road??=asphalt();detail??=terrainDetail();cache={id,wild,map:atlas(id,wild),neon:id===2&&!wild?cityMap():null,canopy}
}
export async function roamSurfaces(){
 await loadSurfaces(0);
 const image=new Image();image.src=sheets[1];await image.decode();
 const autumn=new T.Texture(image);autumn.needsUpdate=true;autumn.anisotropy=2;
 return {road,detail,plants,atlas:cache.map,canopy:cache.canopy,autumn,facade:cityMap()}
}
export function makeWorld(route,pan,showcase=false){
 const id=route.index,night=id===2,group=new T.Group(),chunks=new Map();
 const {map,canopy,neon}=cache;
 const mat=shader({...weather(id,neon),plants:U(plants),widthOfRoad:U(route.w),wild:U(+(route.book===2)),canopy:U(canopy),detail:U(detail),road:U(road),atlas:U(map),fogCol:U(vec((route.book===2?[0x7296a0,0xa96050,0x193552]:[0x538aaa,0x97505c,0x232d60])[id])),rangeEnd:U(8*span-12),mode:U(id),eye:U(new T.Vector3()),aim:U(new T.Vector3()),beams:U(0),shelter:U(0),elapsed:U(0)},`
  uniform float elapsed;attribute vec4 color; varying vec2 U;varying vec4 C;varying vec3 P,normalW;
  void main(){C=color;P=position;U=uv;normalW=normal;
   if(color.w>24.5&&color.w<26.5){
    float tip=mod(uv.y,.5)*2.;
    float wind=.68*sin(P.z*.71+P.x*.31+elapsed*2.6)+.32*sin(P.x*.92+elapsed*4.3);
    P.xz+=vec2(.182,.134)*wind*tip*tip*(color.w>25.5?1.:.52);
   }else if(color.w==21.&&position.y>39.){
    P.x+=1.26*sin(.116*elapsed);
    P.y+=.71*sin(.47*elapsed);
   }else if(color.w==17.){
    float amplitude=smoothstep(.025,.436,mod(uv.y,.5));
    float breeze=.054*sin(elapsed*1.15+P.x*.61+P.z*.56)+.019*sin(elapsed*1.93+P.z*1.3);
    P.xz+=amplitude*breeze*vec2(1.,.55);
   }else if(color.w>5.&&color.w<12.5){
    bool cabin=color.w>9.;float axis=color.w-(cabin?11.:7.);vec2 right=vec2(cos(axis),sin(axis));
    vec2 local=cabin?uv:vec2(dot(P.xz,right),P.y)-uv;
    float a=elapsed*.103;vec2 delta=mat2(cos(a),sin(a),-sin(a),cos(a))*local-local;
    P.xz+=delta.x*right;P.y+=delta.y;
   }else if(color.w>3.5&&color.w<4.5){float a=elapsed*.43; P.xy=uv+mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy-uv);}
   gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`,streetShader);mat.shared=true;
 const shadeMat=shader({atlas:U(map)},`attribute vec4 color; varying vec4 C; varying vec2 U; void main(){C=color;U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`uniform sampler2D atlas;varying vec4 C;varying vec2 U;void main(){vec4 col=C;if(C.a>.99)col.a=texture2D(atlas,U).a*.32;gl_FragColor=col;}`,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});

 const soil=(route.book===2?[0x94a352,0xc57f58,0xbfd9f1]:[0x7eaa77,0xb2654b,0x41688d])[id];
 Object.assign(mat.uniforms,skyLight(pan,vec(soil),[-6,2,0][id]));
 const trees=forest(group,mat.uniforms,id===1),plants3D=garden(group,mat.uniforms,id);
 const build=sectorFactory(route,showcase),future=new Map(),busy=new Set();
 let worker,needed=new Set(),last='';
 function stop(){worker?.terminate();worker=null;busy.clear();future.clear()}
 if(!showcase&&typeof Worker!=='undefined'&&typeof __STREAM__==='string'){
  const url=URL.createObjectURL(new Blob([__STREAM__],{type:'text/javascript'}));
  try{
   worker=new Worker(url);
   worker.onmessage=({data:{n,pieces}})=>{
    busy.delete(n);
    if(needed.has(n)&&!chunks.has(n))future.set(n,pieces)
   };
   worker.onerror=e=>{e.preventDefault();stop()};
   worker.postMessage({index:id,book:route.book})
  }catch{stop()}finally{URL.revokeObjectURL(url)}
 }
 function attach(n){
  // Direct builds also serve replay seeks and browsers blocking blob workers.
  const [main,detail]=future.get(n)??build(n);future.delete(n);
  trees.add(n,main[5]);plants3D.add(n,main[6]);
  const m=new T.Group(),terrain=new T.Mesh(unpack(main),mat);
  terrain.layers.enable(1);terrain.layers.enable(2);m.add(terrain);
  if(detail)m.add(new T.Mesh(unpack(detail),shadeMat));
  group.add(m);chunks.set(n,m)
 }
 function release(n,m){trees.remove(n);plants3D.remove(n);for(const c of m.children)c.geometry.dispose();group.remove(m);chunks.delete(n)}
 function update(d,p,full=true,other=d,reverse=false){
  const a=Math.floor(Math.min(d,other)/span),b=Math.floor(Math.max(d,other)/span);
  const back=showcase||reverse?7:1,key=[a,b,full,back].join(':');
  if(key!==last){
   last=key;const visible=new Set(),ahead=full?8:6;needed=new Set();
   // Start retiring distant scenery before it reaches the streaming boundary.
   mat.uniforms.rangeEnd.value=ahead*span-12;
   for(const base of a===b?[a]:[a,b]){
    for(let n=base-back;n<=base+ahead+3&&n*span<route.length+635;n++){
     if(n<=base+ahead)visible.add(n);
     needed.add(n)
    }
   }
   for(const [n,m] of chunks)if(!visible.has(n)&&!(a-7<=n&&n<a||b-7<=n&&n<b))release(n,m);
   for(const n of future.keys())if(!needed.has(n))future.delete(n);
   for(const n of visible)if(!chunks.has(n))attach(n);
   if(worker)for(const n of needed)if(!visible.has(n)&&!busy.has(n)&&!future.has(n)&&!chunks.has(n)){
    busy.add(n);worker.postMessage({n})
   }
  }
  let f=route.at(d);mat.uniforms.eye.value.set(...route.xyz(d,p,.54));mat.uniforms.aim.value.set(sin(f.a),f.h,-cos(f.a)).normalize();mat.uniforms.shelter.value=route.tunnel(d);
  mat.uniforms.beams.value=night?.97:mat.uniforms.shelter.value*.79;
 }
 return {group,trees,plants3D,uniforms:mat.uniforms,update,setTime(t){mat.uniforms.elapsed.value=t},clear(){
   stop();for(const [n,m] of chunks)release(n,m);
   trees.dispose();plants3D.dispose();mat.dispose();shadeMat.dispose();group.removeFromParent()
 }}
}




