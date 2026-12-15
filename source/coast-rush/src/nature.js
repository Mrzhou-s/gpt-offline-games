import * as T from 'three';
import {beamGLSL} from './weather.js';
import {Batch,U,shader,rng,cos,sin,PI,TAU,clamp,smooth,add,mix,mul,mod} from './core.js';

// Match the two actual triangles in the pavement ribbon, including changes of bank.
export function asphaltAt(r,d,x){
 const a=4*Math.floor(d/4),v=(d-a)/4,w=r.w+.52,u=clamp(.5+.5*x/w);
 const p=r.xyz(a,-w),q=r.xyz(a+4,w);
 return u>v?add(add(mul(p,1-u),mul(r.xyz(a,w),u-v)),mul(q,v)):
  add(add(mul(p,1-v),mul(r.xyz(a+4,-w),v-u)),mul(q,u))
}
export function leafState(age){
 const t=clamp(age/4.6);
 return {t,alpha:smooth(clamp(age/.48))*(1-smooth(clamp((age-5.03)/1.32))),lift:1-t,flutter:clamp((1-t)*9)}
}
const leafVS=`
 attribute vec4 color; varying vec4 pigment;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   pigment=vec4(color.rgb,color.a*smoothstep(1.85,4.1,-p.z));
   gl_Position=projectionMatrix*p;
  }
`;
const leafFS=`varying vec4 pigment;void main(){gl_FragColor=pigment;}`;
export function falling(r){
 const autumn=r.index===1,flowers=r.book===2;
 const max=16*13,n=10,positions=new T.BufferAttribute(new Float32Array(max*n*3),3).setUsage(T.DynamicDrawUsage);
 const colors=new T.BufferAttribute(new Float32Array(max*n*4),4).setUsage(T.DynamicDrawUsage);
 const indices=[];
 for(let i=0;i<max;i++)for(let k=0;k<9;k++)indices.push(i*n,i*n+1+k,i*n+1+(k+1)%9);
 const geo=new T.BufferGeometry();
 geo.setIndex(indices);geo.setAttribute('position',positions);geo.setAttribute('color',colors);
 const obj=new T.Mesh(geo,shader({},leafVS,leafFS,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 obj.frustumCulled=false;obj.renderOrder=3;
 const sectors=new Map();
 const palette=autumn?[[1,.41,.049],[1,.67,.104],[.88,.15,.041],[1,.256,.054]]:flowers?[[.99,.68,.96],[.96,.93,.81],[.97,.77,.29]]:[[.71,.763,.18],[.42,.56,.09],[.91,.71,.19]];
 const edges=[[0,-1.2],[.21,-.53],[.82,-.68],[.49,-.19],[.9,.24],[.14,.55],[-.51,.49],[-.76,-.16],[-.3,-.44]];
 function cluster(cell){
  if(sectors.has(cell))return sectors.get(cell);
  const rand=rng(82231+cell*367),list=[];
  for(let i=0;i<(autumn?13:6);i++){
   const d=cell*8+rand(0,8),s=autumn&&rand()<.5?1:-1;
   if(r.isTube(d)||r.isBridge(d)||r.isTube(d-5))continue;
   const x=rand(-r.w+.26,r.w-.26),ground=asphaltAt(r,d,x);
   const start=r.xyz(d-rand(1,6),s*(r.w+rand(.5,2.6)),rand(4.3,8.32));
   const tone=palette[Math.floor(rand(0,palette.length))];
   list.push({ground,start,tone,phase:rand(0,6.4),yaw:rand(0,TAU),size:rand(.062,.143)*(autumn?1:.81),bank:r.at(d).b,slope:r.at(d).h})
  }
  sectors.set(cell,list);return list
 }
 function update(clock,d,enabled){
  obj.visible=enabled&&r.index!==2&&!(flowers&&autumn);if(!obj.visible)return;
  const base=Math.floor(d/8);
  for(const i of sectors.keys())if(Math.abs(i-base)>15)sectors.delete(i);
  let count=0;
  for(let i=base-4;i<=base+11;i++){
   const gap=i*8-d,fade=clamp((96-gap)/21)*clamp((gap+32)/12);
   for(const leaf of cluster(i)){
    const {ground,start,tone,phase,yaw,size,bank,slope}=leaf;
    const age=mod(clock*(.96+.08*sin(phase))+phase,6.4);
    const {t,alpha,lift,flutter}=leafState(age);
    if(alpha<=.001)continue;
    const p=mix(start,ground,t);
    p[0]+=flutter*1.18*sin(age*2.64+yaw);
    p[1]+=.031+lift*.41*sin(4.7*age+phase);
    p[2]+=flutter*.82*cos(age*2.7+phase);
    const turn=yaw+Math.min(4.6,age)*2.55,roll=sin(age*5.7+yaw)*flutter,co=cos(turn),si=sin(turn);
    const k=count++*n;
    positions.setXYZ(k,...p);colors.setXYZW(k,tone[0],tone[1],tone[2],alpha*fade);
    for(let j=0;j<9;j++){
     const [a,z]=edges[j],x=(a*co-z*si)*size,y=(a*si+z*co)*size;
     const h=size*(roll*(z*.78+a*.51)+flutter*.21*Math.abs(a))+x*bank-y*slope;
     const light=(j<5?1:.72)*(.88+.11*roll+.42*flutter*Math.max(0,cos(turn)*roll));
     positions.setXYZ(k+j+1,p[0]+x,p[1]+h,p[2]+y);
     colors.setXYZW(k+j+1,tone[0]*light,tone[1]*light,tone[2]*light,alpha*fade)
    }
   }
  }
  positions.needsUpdate=colors.needsUpdate=true;geo.setDrawRange(0,count*27)
 }
 return {obj,update}
}

function birdMesh(batch){
 const mat=shader({time:U(0)},`
  uniform float time;attribute vec4 color;varying vec3 tone;
  void main(){
   vec3 p=position;tone=color.rgb;float tag=color.a;
   if(tag>3.5){
    float wing=sin(time*5.6);
    p.y+=abs(p.x)*(.39*wing+.09);
    p.x*=1.-.19*wing*wing;
   }
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,`varying vec3 tone;void main(){gl_FragColor=vec4(tone,1.);}`);
 return batch.mesh(mat)
}
function oval(b,x,y,z,rx,ry,rz,col,tag=0){
 const at=(a,h)=>[x+rx*cos(a)*cos(h),y+ry*sin(h),z+rz*sin(a)*cos(h)];
 for(let i=0;i<8;i++)for(let j=-3;j<3;j++){
  const a=i*TAU/8,q=(i+1)*TAU/8,k=j*PI/6,l=k+PI/6;
  const c=[(col>>16)/255,((col>>8)&255)/255,(col&255)/255];
  b.face(at(a,k),at(q,k),at(q,l),at(a,l),mul(c,.82+.19*sin(k)+.081*cos(a)),tag)
 }
}
function bird(dark){
 const b=new Batch(),feather=dark?0x3a2931:0xf9eee0,ink=0x233047;
 oval(b,0,0,.031,.081,.094,.327,feather);
 oval(b,0,.054,.294,.074,.074,.086,feather);
 b.tri([-.04,.061,.346],[.04,.061,.346],[0,.032,.5],0xe78c36);
 for(let k of [-1,1]){
  const p=(x,y,z)=>[k*x,y,z];
  b.face(p(.032,.03,.2),p(.51,.23,.12),p(.53,.208,-.091),p(.031,.028,-.223),feather,4);
  b.face(p(.51,.23,.12),p(.937,.116,-.073),p(.84,.114,-.17),p(.53,.208,-.091),dark?ink:0xb4c4cd,4);
  for(let i=0;i<4;i++)b.tri(p(.83,.14,-.03*i),p(1.22-.049*i,.037,-.142-.053*i),p(.81,.14,-.12-.021*i),ink,4);
  b.tri(p(0,0,-.17),p(.165,.04,-.448),p(0,.018,-.413),feather)
 }
 return birdMesh(b)
}
export function ecology(route){
 const group=new T.Group(),leaves=falling(route);
 group.add(leaves.obj);
 const birds=[],red=route.index===1,night=route.index===2;
 if(!night)for(let i=0;i<7;i++){
  const mesh=bird(red);birds.push(mesh);group.add(mesh)
 }
 function update(t,d,on){
  group.visible=on&&!night;if(!group.visible)return;
  leaves.update(t,d,true);
  // World-space flight paths with a staggered V formation and a gliding phase.
  const station=Math.floor((d+153-38)/181)*181+38;
  for(let i=0;i<birds.length;i++){
   const m=birds[i],s=i%2?-1:1,j=Math.ceil(i/2),u=sin(.41*t+station*.031+1.16),a=station+j*2.43;
   m.visible=!route.isTube(a)&&Math.abs(d-a)<142;
   m.scale.setScalar(smooth(clamp((142-Math.abs(d-a))/31)));
   if(!m.visible)continue;
   const x=u*15+j*s*2.91;
   m.position.set(...route.xyz(a,x,8.13+sin(i*.74+t*.97)*1.18+j*.63));
   const right=cos(.41*t+station*.031+1.16);
   m.rotation.set(.074,-route.at(a).a+right*.97,sin(i+t)*.19,'YXZ');
   m.material.uniforms.time.value=t+.33*i+.14*sin(3*t)
  }
 }
 return {group,update}
}

// Static particle seeds. Wrap world positions around the camera so petals
// drift past the car instead of following it at road speed.
const driftVS=`
 ${beamGLSL}
 attribute vec4 color;
 attribute vec4 seed;
 uniform vec4 weights;
 uniform vec3 origin,sun;
 uniform float time,desert;
 varying vec4 pigment;
 varying vec2 st;
 varying float kind;
 void main(){
  kind=seed.w;
  float w=kind>3.5?desert:weights[min(3,int(kind))];
  if(w<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
  float age=time*seed.z+seed.y;
  float life=fract(age*(kind==2.?.126:.167));
  vec2 wind=kind>3.5?vec2(3.27,.41):vec2(.68,.33);
  vec2 delta=mod(position.xz-origin.xz+vec2(25.)+age*wind,50.)-25.;
  delta+=vec2(sin(age*1.57),cos(age*1.19))*.72;
  float height=kind==3.?position.y+.31*sin(age):10.8-life*10.91;
  if(kind>3.5)height=.09+position.y*.24*(.67+.43*sin(age+position.z))+
        dot(delta,forward.xz)*forward.y;
  vec3 world=origin+vec3(delta.x,height,delta.y);
  vec3 tone=color.rgb;
  float a=seed.y+age*(kind==2.?.59:1.43);
  st=2.*uv-1.;
  vec2 turn=vec2(cos(a),sin(a));
  if(kind<1.5){
   // Bent, spinning leaves and petals are real fans in world space.
   float roll=sin(age*3.1)*1.26,curve=.19*abs(st.x);
   vec2 folded=vec2(st.x,st.y*cos(roll))*seed.x;
   world.xz+=mat2(turn.x,-turn.y,turn.y,turn.x)*folded;
   world.y+=seed.x*(st.y*sin(roll)+curve);
   float through=max(0.,dot(normalize(world-cameraPosition),sun));
   tone*=.74+.31*abs(cos(roll))+.27*st.x+.49*through*through;
  }
  vec4 center=viewMatrix*vec4(world,1.);
  if(kind>1.5){
   float beam=kind==2.?flakeLight(world):0.;
   float sparkle=pow(max(0.,sin(a*6.2)),10.);
   vec2 scale=kind>3.5?vec2(2.6,.57):vec2(1.+.41*beam);
   center.xy+=st*scale*seed.x;
   if(kind==2.){
    tone*=.59+.33*sparkle+(2.76+1.15*sparkle)*beam;
    w*=.61+.47*beam;
   }
   if(kind==3.){
    float glow=pow(max(0.,dot(normalize(world-cameraPosition),sun)),4.);
    tone+=glow*vec3(1.12,.75,.43);w*=.44+.56*glow;
   }
  }
  w*=smoothstep(1.8,4.,-center.z)*(1.-smoothstep(18.,25.,length(delta)));
  pigment=vec4(tone,color.a*w*smoothstep(.01,.1,life)*(1.-smoothstep(.9,1.,life)));
  gl_Position=projectionMatrix*center;
 }`;
const driftFS=`
 varying vec4 pigment;
 varying vec2 st;
 varying float kind;
 void main(){
  float r=length(st);
  float opacity=kind<1.5?1.:1.-smoothstep(.12,1.,r);
  gl_FragColor=vec4(pigment.rgb,pigment.a*opacity);
 }`;
export function roamEcology(light={}){
 const group=new T.Group(),cloud=new Batch(),seed=[],random=rng(71029);
 const tones=[[0xff94b0,0xffdfec],[0xff5722,0xffb321],[0xc2defb,0xffffff],[0xb8e9f4,0xfff4cc],[0xf9b26b,0xffcd8c]];
 for(let type=0;type<5;type++){
  for(let i=0;i<[64,60,590,77,168][type];i++){
   const p=[random(0,50),random(.7,4.9),random(0,50)];
   const size=random(.048,.128)*[.88,1.24,.39,.29,.97][type],phase=random(0,TAU),speed=random(.71,1.46);
   const first=cloud.p.length/3,tone=tones[type][i%2];
   if(type<2){
    const uv=j=>{
     const a=j*TAU/10,r=type===1&&j%2?.48:1;
     return [.5+.46*r*cos(a),.5+.5*r*sin(a)]
    };
    for(let j=0;j<10;j++)cloud.face(p,p,p,null,tone,.96,[[.5,.5],uv(j),uv(j+1)])
   }else cloud.face(p,p,p,p,tone,type===3?.63:type===4?.39:.95);
   for(let j=first;j<cloud.p.length/3;j++)seed.push(size,phase,speed,type)
  }
 }
 const uniforms={time:U(0),weights:U(new T.Vector4()),origin:U(new T.Vector3()),desert:U(0),
   driver:light.driver??U(new T.Vector3()),forward:light.forward??U(new T.Vector3(0,0,-1)),
   beams:light.beams??U(0),sun:light.sun??U(new T.Vector3(0,1,0))};
 const particles=cloud.mesh(shader(uniforms,driftVS,driftFS,{transparent:true,depthWrite:false}));
 particles.geometry.setAttribute('seed',new T.BufferAttribute(new Float32Array(seed),4));
 particles.frustumCulled=false;particles.renderOrder=4;group.add(particles);
 const birds=Array.from({length:4},(_,i)=>bird(i===2));group.add(...birds);
 const regions=[3,-1,2,-1,0,3,-1,1,3];
 function update(t,x,z,y,climate,quality,motion){
  group.visible=motion&&quality>0;
  if(!group.visible)return;
  const weights=uniforms.weights.value.set(0,0,0,0);
  for(let i=0;i<4;i++){
   const channel=regions[climate.ids[i]];
   if(channel>=0)weights.setComponent(channel,weights.getComponent(channel)+climate.weights[i])
  }
  const strength=quality===1?.67:1;
  const sand=climate.ids.indexOf(6);
  uniforms.desert.value=sand<0?0:strength*climate.weights[sand];
  weights.multiplyScalar(strength);
  uniforms.origin.value.set(x,y,z);uniforms.time.value=t;
  particles.visible=weights.lengthSq()>.001||uniforms.desert.value>.01;
  for(let i=0;i<birds.length;i++){
   const m=birds[i],f=t*.157+i*.32,k=i%2?1:-1;
   m.visible=i<quality*2&&weights.z<.5&&uniforms.desert.value<.5;
   const radius=24+k*i*1.81;
   m.position.set(x+sin(f)*radius,y+8.2+sin(f*2.1)*1.48+i*.65,z+cos(f)*radius);
   m.rotation.set(.045+sin(f)*.05,f+PI*.5,k*.127,'YXZ');
   m.scale.setScalar(.52+.32*weights.w);
   m.material.uniforms.time.value=t+i*.31
  }
 }
 return {group,update}
}
