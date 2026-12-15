import * as T from 'three';
import {U,shader,unpack,MeshData,rng} from './core.js';
import {crown} from './arbor.js';
import {daylightGLSL} from './atmosphere.js';

// Periodic 3-D clusters for the solid shoots. R stores distance to the
// closest petal, G its pigment. One mip-filtered lookup works at every
// viewing angle without projecting a flat texture across a branch.
let cards,clusters;
function bloomVolume(){
 if(clusters)return clusters;
 const n=64,bytes=new Uint8Array(n*n*n*2),rand=rng(73107);
 for(let i=0;i<7200;i++){
  const x=rand(0,n),y=rand(0,n),z=rand(0,n);
  const r=rand(1.48,3.37),lift=rand(-.55,.55),h=rand(.55,1.21);
  const ink=rand(24,232);
  for(let dz=-4;dz<=4;dz++)for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
   const a=(x|0)+dx,b=(y|0)+dy,c=(z|0)+dz;
   const q=(b-y+lift*(a-x))/h;
   const f=255-175*((a-x)**2+q*q+(c-z)**2)/(r*r);
   const off=2*((a&63)+n*((b&63)+n*(c&63)));
   if(f>bytes[off]){bytes[off]=f;bytes[off+1]=Math.max(0,Math.min(255,ink+q*21+12))}
  }
 }
 const t=clusters=new T.Data3DTexture(bytes,n,n,n);
 t.format=T.RGFormat;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 t.needsUpdate=t.shared=true;return t
}
const templates=new Map();
async function texture(src){
 const img=new Image();img.src=src;await img.decode();
 const tex=new T.Texture(img);tex.anisotropy=1;tex.shared=true;tex.needsUpdate=true;
 return tex
}
export async function loadCanopyProxies(){
 if(cards)return;
 // Build the reusable geometry once, in parallel with the startup image
 // decode. If a local browser blocks blob workers, template() builds on demand.
 const image=texture(__CROWNS__);
 if(typeof Worker!=='undefined'&&typeof __TREES__==='string'){
  const url=URL.createObjectURL(new Blob([__TREES__],{type:'text/javascript'}));
  let worker;
  try{
   worker=new Worker(url);
   await new Promise(resolve=>{
    const timeout=setTimeout(resolve,3000);
    const stop=()=>{clearTimeout(timeout);resolve()};
    worker.onmessage=({data})=>{
     if(!data)return stop();
     storeTemplate(data.key,data.buffers)
    };
    worker.onerror=e=>{e.preventDefault();stop()}
   })
  }catch{}finally{worker?.terminate();URL.revokeObjectURL(url)}
 }
 cards=await image
}
const shapes=18,levels=[0,3,4],proxy=shapes*levels.length;
function template(key){
 if(!templates.has(key)){
  const shape=key%shapes,level=Math.floor(key/shapes);
  const buffers=crown(shape%6,key===proxy?2:levels[level],Math.floor(shape/6)).filter(Boolean);
  storeTemplate(key,buffers)
 }
 return templates.get(key)
}
function storeTemplate(key,buffers){
 const combined=key>=shapes&&key!==proxy;
 const parts=combined?[merge(buffers)]:buffers;
 templates.set(key,parts.map(buf=>{
  const g=unpack(buf);g.userData.shared=true;
  // With MSAA the whole mesh can use one draw. Without it, only the
  // second range needs a cutout fragment shader. Keep bark on early Z.
  if(combined){
   const count=buffers[0][4].length;
   g.addGroup(0,count,0);g.addGroup(count,buffers[1][4].length,1)
  }
  return g
 }))
}
// The two ranges share a vertex buffer and per-instance attributes.
function merge(parts){
 const b=new MeshData();
 for(const [pos,col,uv,norm,index] of parts){
  const start=b.p.length/3;
  for(const i of index)b.i.push(i+start);
  for(const [to,from] of [[b.p,pos],[b.c,col],[b.u,uv],[b.n,norm]])for(const a of from)to.push(a)
 }
 return b.pack()
}
const vs=`
 attribute vec4 color;
 varying vec3 P,N,params,budPoint;
 varying vec2 st;
 varying float strength,localY,canopy;
 uniform float elapsed,extent,rangeEnd;
 void main(){
  vec3 p=position;
  params=instanceColor;
  localY=p.y;strength=color.r;st=uv;canopy=color.a;
  vec3 anchor=instanceMatrix[3].xyz;
  float phase=anchor.x*.53+anchor.z*.31;
  float gust=sin(elapsed*1.18+phase)*.075+sin(elapsed*1.96+phase*.41)*.033;

  #ifdef SOLID
   {
    vec3 root=vec3(color.gb,uv.x);
    float zoom=extent*clamp(instanceMatrix[1].y,.61,1.52)*projectionMatrix[1].y/1.92;
    float dist=length(cameraPosition-anchor-vec3(0.,5.*instanceMatrix[1].y,0.))/zoom;
    float growth=1.-smoothstep(8.,15.8,dist);
    p=mix(root,p,canopy<1.5?sqrt(growth):1.-.87*growth);
    if(canopy<1.5)p.xz+=vec2(.013,.021)*growth*sin(phase+dot(root,vec3(.6,.9,1.4))+elapsed*2.7);
   }
  #endif
  #ifdef MODELED
   if(canopy>1.5){
    float zoom=extent*clamp(instanceMatrix[1].y,.61,1.52)*projectionMatrix[1].y/1.92;
    float dist=length(cameraPosition-anchor-vec3(0.,5.*instanceMatrix[1].y,0.))/zoom;
    #ifdef MIDDLE
     p=mix(p,vec3(color.gb,uv.x),smoothstep(62.,90.,dist));
    #endif
   }
   // Retire the last silhouettes within the far terrain fog belt.
   float dist=length(anchor-cameraPosition);
   p.y-=11.*smoothstep(rangeEnd-83.,rangeEnd,dist);
  #endif
  #ifdef CARD
   st=(uv+vec2(params.z*2.,2.-params.x))/vec2(12.,3.);
  #endif
  budPoint=(mat3(instanceMatrix)*p+mod(anchor,vec3(17.)))*.533;
  p.x+=gust*smoothstep(1.,10.,p.y);
  P=(instanceMatrix*vec4(p,1.)).xyz;
  N=normalize(mat3(instanceMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`;
const fs=`
 ${daylightGLSL}
 uniform sampler2D occlusion;
 uniform mat4 lightClip;
 uniform float texel;
 // One depth comparison per shaded leaf. Interpolated normals and the
 // transmission term soften the result inside a crown.
 float foliageLight(vec3 p){
  if(texel==0.)return 1.;
  vec3 q=(lightClip*vec4(p,1.)).xyz*.5+.5;
  float fade=1.-smoothstep(.365,.488,max(abs(q.x-.5),abs(q.y-.5)));
  if(fade<=0.||q.z<=0.||q.z>=1.)return 1.;
  return mix(1.,smoothstep(-.002,.001,texture2D(occlusion,q.xy).r-q.z+.0011),fade*.84);
 }
 uniform sampler2D detail,cards;
 uniform highp sampler3D clusters;
 uniform float pass,midnight,dusk,rangeEnd;
 uniform vec3 sun,fogCol;
 varying vec3 P,N,params,budPoint;
 varying vec2 st;
 varying float strength,localY,canopy;
 void main(){
  vec3 v=cameraPosition-P;
  float d=length(v);
  vec3 col;float coverage=1.;
  #ifdef CARD
   vec4 sampleTree=texture2D(cards,st);
   if(sampleTree.a<.31||P.y<-.05)discard;
   if(pass==1.){gl_FragColor=vec4(1.);return;}

   float shade=sampleTree.r*1.22;
   float canopy=smoothstep(2.7,params.x>1.5?7.1:8.4,localY);
   shade*=.83+.27*canopy+.11*dot(sun,normalize(N))*sign(dot(N,v));
   vec3 pigment=params.x>1.5?mix(vec3(.74,.248,.35),vec3(1.19,.907,.975),sampleTree.g):
     params.x>.5?mix(vec3(.52,.052,.045),vec3(1.34,.548,.084),sampleTree.g):
     mix(vec3(.042,.213,.107),vec3(.493,.805,.192),sampleTree.g);
   col=mix(vec3(.31,.211,.16),pigment,smoothstep(.24,.77,sampleTree.b))*shade*(.82+.18*params.y);
  #else
   vec3 n=normalize(N);
   float facing=dot(n,sun),oc=foliageLight(P);
   float beam=clamp(.48+.52*facing,0.,1.)*(.42+.58*oc);
   #if defined(SOLID) || defined(MODELED)
   #ifdef MODELED
   if(canopy>.5){
   #endif
    v/=max(d,.001);
    float top=smoothstep(2.2,7.3,localY);
    float inner=clamp(.22+.39*top+.21*n.y+.22*strength,.08,1.);
    float thru=pow(max(0.,dot(-v,sun)),4.)*(.21+.79*oc);
    float detailTone=0.;
    if(canopy>1.5){
     // Vary the contour most on the exposed tips. Retain the solid
     // interior and fade fine holes out at subpixel distances.
     float level=clamp(log2(max(.035*d,.5)),0.,2.5);
     vec2 bud=textureLod(clusters,budPoint,level).rg;
     float rim=smoothstep(.48,1.,length(N))*.5+.5*(1.-abs(dot(n,v)));
     float pore=bud.r+.19-.81*rim;
     float farFade=smoothstep(54.,166.,d);
     coverage=smoothstep(.055,.38,mix(pore,.52,farFade*.74));
     #ifdef CUTOUT
      if(coverage<.41)discard;
     #endif
     detailTone=clamp(dot(bud-vec2(.53,.522),vec2(.29,.70)),-.43,.38);
     inner=clamp(inner+detailTone*.65,.13,1.);
    }
    float hue=(params.y-.95)*1.31;
    float glow=clamp((strength-.38)*1.31+detailTone+hue*.76,0.,1.);
    vec3 albedo=params.x>1.5?mix(vec3(.754,.265,.359),vec3(1.09,.878,.933),glow):
       params.x>.5?mix(vec3(.57,.046,.02),vec3(1.39,.66,.081),glow):mix(vec3(.026,.19,.113),vec3(.34,.677,.206),glow);
    vec3 ambient=mix(vec3(.54,.59,.76),skyRim,.23);
    vec3 lit=params.x>1.5?vec3(1.18,1.125,1.13):params.x>.5?vec3(1.24,.98,.53):vec3(1.1,1.13,.90);
    beam=(.28+.29*abs(facing)+.38*oc)*(.61+.39*inner);
    float ao=.61+.39*inner;
    col=albedo*mix(ambient,lit,beam)*ao*(.96+.19*hue+.14*detailTone);
    if(params.x>1.5)col+=vec3(.11,.057,.104)*(1.-beam)*(.63+.37*glow);
    col+=mix(vec3(.14,.062,.026),vec3(.32,.17,.131),step(1.5,params.x))*thru*(.23+.77*glow);
   #ifdef MODELED
   }else{
   #endif
   #endif
   #if !defined(SOLID)
    vec3 bark=texture2D(detail,vec2(st.x*3.,st.y*.39)).rgb;
    float vein=st.x*16.+.58*bark.g+.18*sin(st.y*3.+st.x*18.85);
    float fine=texture2D(detail,vec2(vein*.75,st.y*.94)).r;
    float ridge=sin(vein*6.283185+fine*3.);
    float relief=(1.-smoothstep(.25,1.5,fwidth(vein)))*smoothstep(.46,.98,ridge)*(.42+.58*fine);
    float groove=clamp(.79*bark.r+.37*fine-.27*relief,0.,1.);
    vec3 wood=mix(vec3(.177,.102,.079),vec3(.496,.347,.233),groove);
    if(params.x>1.5)wood*=vec3(.97,.868,.951);
    float moss=(1.-smoothstep(.39,1.29,localY+.52*bark.g))*smoothstep(.24,.74,fine);
    wood=mix(wood,vec3(.16,.213,.084)*(.67+.7*bark.g),moss*.77);
    col=wood*strength*mix(vec3(.49,.53,.65),vec3(1.22,1.07,.937),clamp(beam+.13*(fine-.5)-.12*relief,0.,1.));
    #ifdef MODELED
    }
    #endif
   #endif
  #endif
  col*=mix(vec3(1.),vec3(1.083,.817,.711),dusk);
  col*=mix(vec3(1.),vec3(.247,.358,.6),midnight);
  gl_FragColor=vec4(aerial(col,P,d,dot(normalize(P-cameraPosition),sun),fogCol,dusk,midnight),coverage);
 }`;

// Freeze transforms at tile attachment. Only camera membership changes later.
function stand(records){
 const trees=[],bounds=new T.Sphere(),sphere=new T.Sphere();
 for(let i=0;i<records.length;i+=9){
  const x=records[i],y=records[i+1],z=records[i+2],h=records[i+3],angle=records[i+4];
  const width=records[i+5]*h*.1,kind=records[i+6],shape=records[i+7];
  const c=Math.cos(angle)*width,s=Math.sin(angle)*width;
  const matrix=new T.Matrix4().set(c,0,s,x, 0,h*.1,0,y, -s,0,c,z, 0,0,0,1);
  const center=new T.Vector3(x,y+h*.5,z),radius=h*.94;
  bounds.union(sphere.set(center,radius));
  trees.push({matrix,center,radius,scale:Math.min(1.52,Math.max(.61,h*.1)),
   key:kind*6+shape,color:new T.Color().setRGB(kind,records[i+8],shape)})
 }
 return {trees,bounds}
}
export function forest(parent,uniforms,autumn=false){
 const group=new T.Group(),stands=new Map(),pool=new Map(),buckets=Array.from({length:proxy+1},()=>[]);
 parent.add(group);
 const inputs={...uniforms,extent:U(1),cards:U(cards),clusters:U(bloomVolume()),dusk:uniforms.dusk??U(autumn?1:0),midnight:uniforms.midnight??U(0)};
 const bark=shader(inputs,vs,fs,{side:T.FrontSide});
 const modeled=shader(inputs,vs,fs,{defines:{MODELED:1},alphaToCoverage:true,side:T.FrontSide});
 const middle=shader(inputs,vs,fs,{defines:{MODELED:1,MIDDLE:1},alphaToCoverage:true,side:T.FrontSide});
 const solidLeaf=shader(inputs,vs,fs,{defines:{SOLID:1},alphaToCoverage:true});
 const clippedNear=shader(inputs,vs,fs,{defines:{SOLID:1,CUTOUT:1}});
 const clippedMiddle=shader(inputs,vs,fs,{defines:{MODELED:1,MIDDLE:1,CUTOUT:1},side:T.FrontSide});
 const clippedFar=shader(inputs,vs,fs,{defines:{MODELED:1,CUTOUT:1},side:T.FrontSide});
 const groupedMid=[bark,clippedMiddle],groupedFar=[modeled,clippedFar];
 const card=shader(inputs,vs,fs,{defines:{CARD:1}});
 const proj=new T.Matrix4(),volume=new T.Frustum(),sphere=new T.Sphere();
 const lastEye=new T.Vector3(),lastAnchor=new T.Vector3(),lastRot=new T.Quaternion(),lastProj=new T.Matrix4();
 let dirty=true,lastRange,lastExtent,coverage;
 function material(key,part){
  if(key===proxy)return card;
  if(key>=2*shapes)return coverage?modeled:groupedFar;
  if(key>=shapes)return coverage?middle:groupedMid;
  return !part?bark:coverage?solidLeaf:clippedNear
 }
 function release(batch){
  for(const m of batch.meshes){m.dispose();group.remove(m)}
 }
 function upload(bucket,key){
  let batch=pool.get(key);
  const count=bucket.length;
  if(!count){if(batch)for(const m of batch.meshes)m.visible=false;return}
  if(!batch||batch.capacity<count){
   if(batch)release(batch);
   const capacity=Math.max(8,2**Math.ceil(Math.log2(count)));
   const meshes=template(key).map((geometry,i)=>{
    const m=new T.InstancedMesh(geometry,material(key,i),capacity);
    m.frustumCulled=false;m.renderOrder=key===proxy?3:i?2:0;
    if(key===proxy){m.layers.set(1);m.layers.enable(2)}
    group.add(m);return m
   });
   // Both trunk and flower draws read the same two GPU buffers.
   const first=meshes[0];
   first.instanceMatrix.setUsage(T.DynamicDrawUsage);
   first.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage);
   for(const m of meshes){m.instanceMatrix=first.instanceMatrix;m.instanceColor=first.instanceColor}
   batch={meshes,capacity,slots:[]};pool.set(key,batch)
  }
  const {meshes,slots}=batch,m=meshes[0];
  for(const part of meshes){part.visible=true;part.count=count}
  let lo=count,hi=-1;
  for(let i=0;i<count;i++){
   const t=bucket[i];
   if(slots[i]===t)continue;
   lo=Math.min(lo,i);hi=i;slots[i]=t;
   m.setMatrixAt(i,t.matrix);m.setColorAt(i,t.color)
  }
  slots.length=count;
  if(hi>=lo)for(const buffer of [m.instanceMatrix,m.instanceColor]){
   buffer.addUpdateRange(lo*buffer.itemSize,(hi-lo+1)*buffer.itemSize);
   buffer.needsUpdate=true
  }
 }
 function prepare(camera,quality,print,anchor=camera.position,msaa=quality===2){
  if(coverage!==msaa){
   coverage=msaa;
   for(const [key,batch] of pool)batch.meshes.forEach((m,i)=>{m.material=material(key,i)})
  }
  const eye=camera.position,range=uniforms.rangeEnd.value;
  const extent=print?1.47:[.61,.84,1][quality];
  if(!dirty&&range===lastRange&&extent===lastExtent&&lastEye.distanceToSquared(eye)<2.25&&
     lastAnchor.distanceToSquared(anchor)<2.25&&Math.abs(lastRot.dot(camera.quaternion))>.99996&&
     lastProj.equals(camera.projectionMatrix))return;
  inputs.extent.value=extent;lastEye.copy(eye);lastRot.copy(camera.quaternion);lastProj.copy(camera.projectionMatrix);
  lastAnchor.copy(anchor);lastRange=range;lastExtent=extent;dirty=false;
  proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);volume.setFromProjectionMatrix(proj);
  for(const bucket of buckets)bucket.length=0;
  for(const {trees,bounds} of stands.values()){
   // Light and cube probes can see trees behind the player's camera.
   const reflect=bounds.distanceToPoint(anchor)<202;
   sphere.set(bounds.center,bounds.radius+14);
   const main=bounds.distanceToPoint(eye)<range+2&&volume.intersectsSphere(sphere);
   if(!reflect&&!main)continue;
   for(const t of trees){
    if(reflect&&t.center.distanceToSquared(anchor)<(200+t.radius)**2)buckets[proxy].push(t);
    if(!main)continue;
    const d2=t.center.distanceToSquared(eye);
    if(d2>(range+t.radius+2)**2)continue;
    sphere.set(t.center,t.radius+1.6+Math.sqrt(d2)*.021);
    if(!volume.intersectsSphere(sphere))continue;
    const scale=extent*t.scale*camera.projectionMatrix.elements[5]/1.92;
    // The last individual petals fold into the shared shoot at 15.8 m.
    // Keep hysteresis close to that point, especially on the way out.
    const near=(t.lod===0?16.05:15.56)*scale,mid=(t.lod===1?93:90)*scale;
    t.lod=d2<near**2?0:d2<mid**2?1:2;
    const key=t.key+t.lod*shapes;
    if(t.lod===0){
     // A large spherical estimate is deliberately used for stands. Use
     // the actual crown for the expensive last few metres at camera sides.
     if(!t.crownBounds){
      t.crownBounds=template(key)[1].boundingSphere.clone().applyMatrix4(t.matrix);
      t.crownBounds.radius+=1.83
     }
     if(!volume.intersectsSphere(t.crownBounds)){
      buckets[t.key+shapes].push(t);continue
     }
    }
    buckets[key].push(t)
   }
  }
  buckets.forEach(upload)
 }
 return {prepare,add(id,records){
  const next=stand(records);
  if(next.trees.length){stands.set(id,next);dirty=true}
  else if(stands.delete(id))dirty=true
 },remove(id){if(stands.delete(id))dirty=true},dispose(){
  for(const batch of pool.values())release(batch);
  for(const mat of [bark,modeled,middle,solidLeaf,card,clippedNear,clippedMiddle,clippedFar])mat.dispose();
  group.removeFromParent();pool.clear();stands.clear()
 }}
}
