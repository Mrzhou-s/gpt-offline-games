import {underTyres} from './under-tyres.js';
import * as T from 'three';
import {Batch,U,shader,add,mul,mix,norm,cross,sub,tint,blend,PI,TAU,cos,sin,rng} from './core.js';
import {shadowShader} from './lens.js';
import {daylightGLSL} from './atmosphere.js';

// A raised central rib divides the two edges, along the folded blade.
// All five vertices are in model space. No alpha texture or camera alignment.
function spear(b,base,tip,width,side,curve,color){
 const mid=add(mix(base,tip,.45),curve),a=add(mid,mul(side,width)),z=sub(mid,mul(side,width));
 const ridge=add(mid,[0,width*.56,0]);
 b.tri(base,a,ridge,tint(color,.85));b.tri(base,ridge,z,color);
 b.tri(ridge,a,tip,tint(color,1.03));b.tri(z,ridge,tip,tint(color,1.16));
}
export function fronds(detail=true){
 const level=detail===true?2:detail===false?1:detail;
 const b=new Batch();
 for(let i=0;i<19;i++){
  if(!level&&i%2)continue;
  const random=rng(10083+i*1613);
  const a=i*2.4+random(-.23,.23),x=cos(a),z=sin(a);
  const open=i/18,k=random(3.9,5.41)*(.57+.43*sin(PI*.79*open));
  const lift=3.03-5.3*open+random(-.34,.34),bow=random(1.08,1.67),lean=random(-.57,.57);
  const blade=blend(0x6aad31,0x085536,Math.sqrt(open)),rib=blend(0xaab346,0x82652a,open);
  function branch(t){
   return [x*k*t-z*t*t*lean,lift*t+bow*sin(PI*t)-.28*open,z*k*t+x*t*t*lean]
  }
  if(level===0){
   // Each distant frond keeps its arc and folded central rib.
   const side=[-z,0,x],rib=[0,.27,0];
   spear(b,branch(0),branch(.53),.39,side,rib,blade);
   spear(b,branch(.42),branch(1),.48,side,rib,tint(blade,1.12));
   continue
  }
  const arc=level===2?6:4;
  for(let j=0;j<arc;j++){
   const u=j/arc,v=(j+1)/arc;
   b.rod(branch(u),branch(v),.069*(1.-u)+.009,rib,0,level===2?4:3,.069*(1.-v)+.009)
  }
  const count=level===2?16:7;
  for(const s of [-1,1])for(let j=0;j<count;j++){
   const u=.076+.91*(j+random(.09,.83))/count;
   const p=branch(u),l=(.23+.73*sin(u*PI)**.79)*(1.-.31*u)*random(.84,1.14);
   const sweep=.28+.49*u,drop=l*(.17+.32*open+random(.04,.39));
   const tip=add(p,[(x*sweep-z*s)*l,-drop+(lift+bow*PI*cos(PI*u))*.053,(z*sweep+x*s)*l]);
   const axis=norm([x+s*z*sweep,random(-.28,.37),z-s*x*sweep]);
   const c=tint(blade,random(.83,1.23)*(.72+.42*u));
   spear(b,p,tip,(level===2?.128:level===1?.191:.272)*(.84+.2*sin(u*PI)),axis,[0,.21*l,0],c)
  }
 }
 return b
}
// Lavender whorls narrow up the stem. The outer florets break the
// silhouette, with a smaller set of broad heads left in the distance.
function flowerSpikes(detailed){
 const b=new Batch(),rand=rng(4177);
 for(let i=0;i<14;i++){
  const a=i*2.4,spread=rand(.12,.65),x=cos(a),z=sin(a);
  const height=rand(.48,.87)-spread*.17;
  const root=[x*spread*.53,-.09,z*spread*.53],tip=[x*spread,height,z*spread];
  const stem=mix(root,tip,.57);
  const petal=blend(0x6941c2,0xe695f5,rand(.07,.91));
  const green=blend(0x30522a,0x87af53,.81-spread);
  const base=add(root,[.19*z,.22,-.19*x]);
  spear(b,root,base,.074,[x,0,z],[0,.052,0],green);
  if(!detailed&&i%2)continue;
  b.rod(root,tip,.012,green,0,3,.005);
  const count=detailed?9:5;
  for(let j=0;j<count;j++){
   const u=j/count,t=a+j*2.4,p=mix(stem,tip,u);
   const w=(detailed?.065:.093)*(1.-u*.46),s=[-w*.7*sin(t),0,w*.7*cos(t)];
   const lip=add(p,[w*cos(t),w*.79,w*sin(t)]),end=mix(stem,tip,u+1.45/count);
   const tintA=tint(petal,.65+.35*u),tintB=tint(petal,1.06+.18*u);
   b.tri(p,sub(lip,s),end,[tintA,petal,tintB]);
   b.tri(end,add(lip,s),p,[tintB,tintB,tintA])
  }
 }
 return b
}
export function rosette(kind,detail=true){
 if(kind===3)return flowerSpikes(detail);
 const b=new Batch(),random=rng(kind*7313),dry=kind===4;
 const leaf=dry?0xa2944d:0x679936;
 for(let j=0;j<27;j++){
  const a=j*2.39996,o=[random(-.25,.25),-.037,random(-.25,.25)],w=random(.16,.49);
  const tip=add(o,[cos(a)*w,random(.11,.46),sin(a)*w]);
  const width=random(.028,.076),curve=random(.066,.18),color=tint(leaf,random(.53,1.27));
  if(detail?j%3!==2:j%3===0)spear(b,o,tip,width,[-sin(a),0,cos(a)],[0,curve,0],color)
 }
 const petals=[0,0xff7772,0xffd857,0xaf8df1,0xff973d,0xfff4d1];
 for(let i=0;i<7;i++){
  const a=i*2.39996,l=random(.06,.32),root=[l*cos(a),-.04,l*sin(a)];
  const bud=add(root,[cos(a)*.16,random(.39,.82),sin(a)*.16]);
  const elbow=add(mix(root,bud,.57),[.04,.014,-.048]);
  if(detail){
   b.rod(root,elbow,.011,leaf,0,3,.008);b.rod(elbow,bud,.009,leaf,0,3,.005);
   spear(b,elbow,add(elbow,[.18*cos(a),.09,.18*sin(a)]),.048,[-sin(a),0,cos(a)],[0,.053,0],leaf);
  }else if(i%2===0){
   b.rod(root,bud,.011,leaf,0,3,.005);
  }
  const up=norm([.57*cos(a),1,.57*sin(a)]),u=norm(cross(up,[0,0,1])),v=cross(up,u);
  const radius=random(.053,.101),shade=tint(petals[kind],random(.92,1.29));
  if(!detail&&i%2)continue;
  for(let j=0;j<6;j++){
   const t=j*TAU/6+a,radial=add(mul(u,cos(t)),mul(v,sin(t))),side=add(mul(v,cos(t)),mul(u,-sin(t)));
   const end=add(add(bud,mul(radial,radius)),mul(up,.032));
   const edge=add(mix(bud,end,.65),mul(side,radius*.42));
   const lip=add(mix(bud,end,.65),mul(side,radius*-.42));
   const center=tint(shade,.71),rim=tint(shade,1.12);
   if(detail)b.face(bud,edge,end,lip,[center,shade,rim,shade]);
   else b.tri(bud,edge,end,[center,shade,rim])
  }
  const center=add(bud,mul(up,.035));
  if(detail){
   b.rod(bud,center,.032,0xd2690d,0,4,.023);
   b.rod(center,add(center,mul(up,.016)),.023,0xffdc55,0,4,0)
  }
 }
 return b
}
// Each bough has a dark underside and its own convex snow cap.
function cedar(level){
 const b=new Batch();
 function bough(origin,tip,width,side,weight,c){
  const mid=mix(origin,tip,.47);
  const a=add(mid,mul(side,width)),z=sub(mid,mul(side,width));
  const bottom=add(mid,[0,-width*.59,0]),ridge=add(mid,[0,width*.84,0]);
  const top=blend(0x3b615a,0xeaf9ff,weight),edge=blend(c,0x93c7ef,weight*.78);
  b.tri(origin,a,bottom,c);b.tri(origin,bottom,z,tint(c,.77));
  b.tri(bottom,a,tip,tint(c,.9));b.tri(bottom,tip,z,c);
  b.tri(origin,ridge,a,[edge,top,edge]);b.tri(origin,z,ridge,[edge,c,top]);
  b.tri(a,ridge,tip,[edge,top,edge]);b.tri(z,tip,ridge,[c,edge,top])
 }
 for(let j=0;j<12;j++){
  if(!level&&j%2)continue;
  const t=j/12,radius=2.42*(1.-t)**.74,height=2.47+7.19*t;
  const count=(level?8:6)-Math.floor(t*3);
  const rand=rng(2816+j*1019);
  for(let i=0;i<count;i++){
   const a=i*TAU/count+2.4*j+rand(-.24,.24),s=[-sin(a),0,cos(a)];
   const len=radius*rand(.79,1.15),root=[0,height+rand(-.16,.19),0];
   const tip=add(root,[cos(a)*len,-len*rand(.21,.48)+t*.56,sin(a)*len]);
   const green=tint(0x396e61,rand(.63,1.18)),snow=rand(.54,1.);
   bough(root,tip,len*.34+.03,s,snow,green);
   if(level<2)continue;
   const lacy=rng(j*133+i*981);
   for(const sign of [-1,1])for(let k=0;k<2;k++){
    const u=.23+.234*k+lacy(-.038,.038),start=mix(root,tip,u);
    const end=add(mix(root,tip,u+.28),mul(s,len*(.4-u*.28)*sign));
    end[1]-=lacy(.085,.29)*len;
    bough(start,end,.135*len,s,snow*(.66+.19*k),green)
   }
  }
 }
 // Close the top with a tapered whorl. Per-vertex colour arrays need RGB triples throughout.
 for(let i=0;i<6;i++){
  const a=i*TAU/6;
  bough([0,9.39,0],[.39*cos(a),9.03,.39*sin(a)],.19,[-sin(a),0,cos(a)],.89,tint(0x294e46,1))
 }
 b.rod([0,9.28,0],[0,10.07,.04],.214,0x86a6ad,0,7,.014);
 return b
}
function bamboo(level){
 const b=new Batch();
 for(let i=0;i<7;i++){
  if(!level&&i%2)continue;
  const rand=rng(11704+i*571),t=i/7,a=i*2.4,reach=1.58-.66*t;
  const p=[0,4.55+5.13*t,0],tip=add(p,[cos(a)*reach,.86+.48*t,sin(a)*reach]);
  if(!level){
   spear(b,p,tip,.41,[-sin(a),0,cos(a)],[0,.36,0],blend(0x275839,0xa4bf54,rand(.13,.94)));
   spear(b,mix(p,tip,.31),add(tip,[-.59*sin(a),-.62,.59*cos(a)]),.31,[-sin(a),0,cos(a)],[0,.19,0],0x5c932e);
   continue
  }
  b.rod(p,tip,.029,0x617532,0,4,.007);
  for(let j=0;j<(level===2?12:level===1?7:4);j++){
   const u=rand(.18,1.),origin=mix(p,tip,u),theta=a+(j%2?1:-1)*rand(.34,1.78);
   const end=add(origin,[cos(theta)*.74,rand(-.52,.26),sin(theta)*.74]);
   spear(b,origin,end,level===2?.108:.156,[-sin(theta),0,cos(theta)],[0,.159,0],blend(0x275839,0xabc846,rand(.0,1.)))
  }
 }
 return b
}
export function gardenModel(kind,detail=true){
 const level=detail===true?2:detail===false?1:detail;
 return kind===0?fronds(level):kind===6?cedar(level):kind===7?bamboo(level):rosette(kind,level===2)
}
const vs=`
 attribute vec4 color;
 varying vec3 paint,P,N;
 uniform float elapsed,pass,flowerRange;
 #ifdef ROAM_FLOWER
  ${underTyres}
 #endif
 void main(){
  vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
  vec3 root=instanceMatrix[3].xyz;
  float wave=sin(elapsed*1.24+root.x*.51+root.z*.37)+.33*sin(root.z*1.46-elapsed*2.47);
  #ifdef TREE
    float t=length(position.xz)+max(0.,position.y-3.)*.24;
    if(pass!=1.)p+=vec3(.027,.073,.045)*wave*smoothstep(.31,4.92,t);
    paint=color.rgb*instanceColor*(.68+.39*smoothstep(0.,3.1,t));
  #else
    float fade=smoothstep(flowerRange*.78,flowerRange,length(cameraPosition-root));
    p=mix(p,root,fade*.99);
    p.xz+=vec2(.093,.039)*wave*max(0.,position.y)*(1.-fade);
    #ifdef ROAM_FLOWER
     // Fold whole stems together. The wind still moves the tips outside the tires.
     float compression=flattening(p.xz);
     p.y=mix(p.y,root.y-.12,compression);
    #endif
    paint=color.rgb*instanceColor*(.56+.64*smoothstep(.03,.59,position.y));
  #endif
  P=p;N=mat3(instanceMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const fs=`
 varying vec3 paint,P,N;
 uniform float pass,dusk,midnight;
 uniform vec3 sun,fogCol;
 ${shadowShader}
 ${daylightGLSL}
 void main(){
  if(pass==1.){gl_FragColor=vec4(1.);return;}
  vec3 eye=cameraPosition-P;
  float d=length(eye);eye/=max(.001,d);
  vec3 n=normalize(N);if(dot(n,eye)<0.)n=-n;
  float k=pass==0.?daylight(P):1.;
  float facing=dot(n,sun);
  float light=.47+.43*max(0.,facing)+.1*abs(facing);
  vec3 key=mix(vec3(1.12,1.16,.986),vec3(1.38,.84,.56),dusk);
  vec3 shade=mix(vec3(.325,.597,.722),vec3(.54,.35,.47),dusk);
  vec3 c=paint*mix(shade,key,light*k);
  float through=max(0.,-dot(eye,sun));
  through*=through*through;
  c+=paint*vec3(.67,.59,.29)*through*k*(.37+.63*max(0.,-facing));
  c*=mix(vec3(1.),vec3(.24,.36,.593),midnight);
  gl_FragColor=vec4(aerial(c,P,d,dot(-eye,sun),fogCol,dusk,midnight),1.);
 }`;
const models=new Map(),species=8;
const crownKind=kind=>kind===0||kind>=6;
const proxyKey=species*3;

function geometryFor(kind,level){
 const key=kind*3+level;
 if(!models.has(key)){
  const geometry=gardenModel(kind,level).geo();
  geometry.userData.shared=true;
  models.set(key,geometry)
 }
 return models.get(key)
}

export function garden(parent,uniforms,index=0){
 const plots=new Map(),batches=new Map();
 const flowerRange=U(64);
 const input={...uniforms,flowerRange,dusk:uniforms.dusk??U(+(index===1)),midnight:uniforms.midnight??U(+(index===2))};
 const palm=shader(input,vs,fs,{defines:{TREE:1}}),flowers=shader(input,vs,fs,uniforms.roamCar?{defines:{ROAM_FLOWER:1}}:{});
 const group=new T.Group();group.name='Botanical meshes';parent.add(group);

 const buckets=Array.from({length:proxyKey+3},()=>[]);
 const volume=new T.Frustum(),clip=new T.Matrix4(),sphere=new T.Sphere();
 const lastEye=new T.Vector3(),lastAnchor=new T.Vector3(),lastRot=new T.Quaternion(),lastProj=new T.Matrix4();
 let dirty=true,lastRange,lastQ,lastPrint;

 function add(key,data){
  const entries=[],bounds=new T.Sphere();
  for(let i=0;i<data.length;i+=7){
   const x=data[i],y=data[i+1],z=data[i+2],s=data[i+3],angle=data[i+4],kind=data[i+5],l=data[i+6];
   const matrix=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(s,s,s)).setPosition(x,y,z);
   const offset=kind===6?5.5:kind===7?7.1:kind===0?0:.4;
   const radius=s*(kind===0?6.8:kind===6?6:kind===7?4.7:1.15);
   const center=new T.Vector3(x,y+s*offset,z);
   bounds.union(sphere.set(center,radius));
   entries.push({kind,matrix,center,radius,color:new T.Color().setRGB(l,l,l)})
  }
  if(entries.length){plots.set(key,{entries,bounds});dirty=true}
  else remove(key)
 }

 function remove(key){if(plots.delete(key))dirty=true}

 function upload(list,key){
  let batch=batches.get(key);
  if(!list.length){if(batch)batch.mesh.visible=false;return}
  if(!batch||list.length>batch.mesh.instanceMatrix.count){
   if(batch){group.remove(batch.mesh);batch.mesh.dispose()}
   const proxy=key>=proxyKey;
   const kind=proxy?[0,6,7][key-proxyKey]:Math.floor(key/3),level=proxy?0:key%3;
   const capacity=Math.max(8,T.MathUtils.ceilPowerOfTwo(list.length));
   const mesh=new T.InstancedMesh(geometryFor(kind,level),crownKind(kind)?palm:flowers,capacity);
   mesh.name=kind===0?'Palm fronds':kind===6?'Cedar boughs':kind===7?'Bamboo':'Wildflowers';
   mesh.frustumCulled=false;
   if(proxy){mesh.layers.set(1);mesh.layers.enable(2)}
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage);
   group.add(mesh);batch={mesh,slots:[]};batches.set(key,batch)
  }
  const {mesh,slots}=batch;
  mesh.visible=true;mesh.count=list.length;
  let lo=list.length,hi=-1;
  for(let i=0;i<list.length;i++){
   if(slots[i]===list[i])continue;
   const plant=slots[i]=list[i];
   mesh.setMatrixAt(i,plant.matrix);mesh.setColorAt(i,plant.color);
   lo=Math.min(lo,i);hi=i
  }
  slots.length=list.length;
  if(hi>=lo)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
   attr.addUpdateRange(lo*attr.itemSize,(hi-lo+1)*attr.itemSize);
   attr.needsUpdate=true
  }
 }

 function prepare(cam,q,print,anchor=cam.position){
  const eye=cam.position,range=uniforms.rangeEnd.value;
  if(!dirty&&range===lastRange&&q===lastQ&&print===lastPrint&&lastEye.distanceToSquared(eye)<1.44&&
     lastAnchor.distanceToSquared(anchor)<2.25&&Math.abs(lastRot.dot(cam.quaternion))>.99996&&
     lastProj.equals(cam.projectionMatrix))return;
  lastRange=range;lastQ=q;lastPrint=print;dirty=false;
  lastEye.copy(eye);lastAnchor.copy(anchor);lastRot.copy(cam.quaternion);lastProj.copy(cam.projectionMatrix);
  const flowerEnd=print?99:[26,45,68][q],flowerNear=print?37:[9,16,25][q];
  const treeNear=print?105:[24,39,63][q],treeMid=print?230:[71,119,174][q];
  flowerRange.value=flowerEnd;
  clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  volume.setFromProjectionMatrix(clip);
  for(const bucket of buckets)bucket.length=0;
  for(const {entries,bounds} of plots.values()){
   const auxiliary=bounds.distanceToPoint(anchor)<214;
   sphere.set(bounds.center,bounds.radius+16);
   const main=bounds.distanceToPoint(eye)<range+4&&volume.intersectsSphere(sphere);
   if(!main&&!auxiliary)continue;
   for(const plant of entries){
    const {kind,center,radius}=plant,tree=crownKind(kind);
    if(auxiliary&&tree&&center.distanceToSquared(anchor)<(214+radius)**2)
     buckets[proxyKey+(kind===0?0:kind-5)].push(plant);
    if(!main)continue;
    const d2=center.distanceToSquared(eye);
    if(d2>(tree?range+radius+4:flowerEnd+1.6)**2)continue;
    sphere.set(center,radius+2+Math.sqrt(d2)*.024);
    if(!volume.intersectsSphere(sphere))continue;
    // Hysteresis keeps one representation stable around a detail boundary.
    const near=(tree?treeNear:flowerNear)*(plant.level===2?1.09:1);
    const mid=treeMid*(plant.level===1?1.06:1);
    plant.level=d2<near**2?2:!tree||d2<mid**2?1:0;
    buckets[kind*3+plant.level].push(plant)
   }
  }
  buckets.forEach(upload)
 }

 return {add,prepare,remove,dispose(){
  for(const {mesh} of batches.values())mesh.dispose();
  group.removeFromParent();batches.clear();plots.clear();palm.dispose();flowers.dispose()
 }}
}
