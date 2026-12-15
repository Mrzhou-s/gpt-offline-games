import {viewport} from './viewport.js';
// HDR frame graph. Scene shaders work in the game's perceptual colour space;
// values above paper white are retained until the display pass.
import {frameBudget} from './budget.js';
import * as T from 'three';
import {U,shader,clamp} from './core.js';
export const sunPaths=[[.788,.344,-.616],[-.225,.212,-.974],[.47,.64,-.87]];
export const shadowShader=`
 uniform sampler2D occlusion;uniform mat4 lightClip;uniform float texel;
 float daylight(vec3 p){
  if(texel==0.)return 1.;
  vec3 sc=(lightClip*vec4(p,1.)).xyz*.5+.5;
  float fade=1.-smoothstep(.365,.488,max(abs(sc.x-.5),abs(sc.y-.5)));
  if(fade<.001||sc.z>=1.||sc.z<=0.)return 1.;
  float a=0.;
  for(int i=0;i<12;i++){
    float phi=float(i)*2.39996;
    float radius=sqrt((float(i)+.5)/12.)*.00131;
    vec2 uv=sc.xy+vec2(sin(phi),cos(phi))*radius;
    a+=smoothstep(-.00061,.00057,textureLod(occlusion,uv,0.).r-sc.z+.00067+radius*.32);
  }
  return mix(1.,a/12.,fade);
 }
`;
const quadVS=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const extract=`varying vec2 v;uniform sampler2D src;uniform vec2 pixel;uniform float threshold;
 vec3 bright(vec2 uv){vec3 c=texture2D(src,uv).rgb;if(any(isnan(c))||any(isinf(c)))return vec3(0.);c=clamp(c,0.,5.);float l=max(c.r,max(c.g,c.b));return c*(threshold<0.?1.:smoothstep(threshold-.18,threshold+.27,l));}
 void main(){
  vec2 p=pixel*.91;
  vec3 c=bright(v)*.25;
  c+=.1875*(bright(v+p)+bright(v-p)+bright(v+vec2(p.x,-p.y))+bright(v+vec2(-p.x,p.y)));
  gl_FragColor=vec4(c,1.);}`;
// Blur the wide highlights at quarter resolution, keeping the tight core sharp.
const scatter=`varying vec2 v;uniform sampler2D b1,b2,b3,b4;
 uniform vec2 pixel,climate;uniform float resolved,shaftSteps;uniform vec3 light;uniform sampler2D depthMap;
 vec3 blur(sampler2D t,vec2 uv,vec2 d){return (texture2D(t,uv+d).rgb+texture2D(t,uv-d).rgb+texture2D(t,uv+vec2(d.x,-d.y)).rgb+texture2D(t,uv+vec2(-d.x,d.y)).rgb)*.25;}

 void main(){
  vec3 bloom=texture2D(b1,v).rgb*.25+blur(b2,v,pixel*4.3)*.25+blur(b3,v,pixel*8.7)*.235+blur(b4,v,pixel*16.)*.25;
  if(climate.y>.001){
   vec3 flare=vec3(0.);for(int i=1;i<=5;i++){float x=float(i);vec2 k=vec2(x*x*pixel.x*2.,0);flare+=(texture2D(b1,v+k).rgb+texture2D(b1,v-k).rgb)*(6.-x)*.033;}
   // Keep streaks local to the emissive core so neighbouring signs stay distinct.
   bloom+=flare*vec3(.17,.205,.244)*smoothstep(.06,.49,max(flare.r,flare.b))*climate.y;
   vec3 glow=texture2D(b4,v).rgb;
   bloom+=vec3(.019,.112,.149)*min(.91,glow.g+glow.b)*climate.y;
  }
  if(light.z>.001&&shaftSteps>0.){
   vec2 delta=light.xy-v;
   float shafts=0.;
   float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   for(int i=0;i<32;i++){
    if(float(i)>=shaftSteps)break;
    float k=(float(i)+seed)/shaftSteps;
    vec2 at=v+delta*k*.91;
    float openSky=resolved>.5?step(.999998,texture2D(depthMap,at).r):1.;
    float strength=min(1.4,dot(texture2D(b2,at).rgb,vec3(.33,.55,.12)));
    shafts+=openSky*(strength+.185)*(1.-k*.67)*step(max(abs(at.x-.5),abs(at.y-.5)),.5);
   }
   vec3 gold=mix(vec3(1.,.872,.667),vec3(1.,.501,.224),climate.x);
   float radius=length(delta*vec2(pixel.y/pixel.x,1.));
   vec2 radiusUV=pixel*3.5;
   float visible=.25*(step(.999998,texture2D(depthMap,light.xy+radiusUV).r)+step(.999998,texture2D(depthMap,light.xy-radiusUV).r)
        +step(.999998,texture2D(depthMap,light.xy+vec2(radiusUV.x,-radiusUV.y)).r)+step(.999998,texture2D(depthMap,light.xy+vec2(-radiusUV.x,radiusUV.y)).r));
   float spike=exp(-abs(delta.y)*163.-abs(delta.x)*6.)*visible;
   bloom+=gold*light.z*(1.-climate.y)*(.97*shafts/shaftSteps*(1.-smoothstep(.0,.69,radius))+.65*spike+.56*visible*exp(-radius*11.));
  }
  gl_FragColor=vec4(bloom,1.);
 }`;
const display=`varying vec2 v;uniform sampler2D src,depthMap,b0,veil;uniform vec2 pixel,clip;
 #include <tonemapping_pars_fragment>
 uniform float adaptation;
 uniform vec2 climate,frustum;uniform float contact,focus,gain,velocity,sharp,blurFactor;
 float luma(vec3 c){return dot(c,vec3(.24,.63,.13));}
 vec3 smoothEdges(vec2 uv,vec3 c){
  vec3 a=texture2D(src,uv+pixel*vec2(-1.,-1.)).rgb,b=texture2D(src,uv+pixel*vec2(1.,-1.)).rgb;
  vec3 d=texture2D(src,uv+pixel*vec2(-1.,1.)).rgb,e=texture2D(src,uv+pixel*vec2(1.,1.)).rgb;
  vec4 ls=vec4(luma(a),luma(b),luma(d),luma(e));
  float mi=min(min(ls.x,ls.y),min(ls.z,ls.w)),ma=max(max(ls.x,ls.y),max(ls.z,ls.w));
  if(ma-mi<.064)return c+sharp*clamp(c-.25*(a+b+d+e),vec3(-.042),vec3(.042));
  vec2 dir=vec2(-(ls.x+ls.y-ls.z-ls.w),ls.x+ls.z-ls.y-ls.w);
  dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.064),-6.,6.)*pixel;
  vec3 s=.5*(texture2D(src,uv-dir*.167).rgb+texture2D(src,uv+dir*.167).rgb);
  vec3 f=s*.5+.25*(texture2D(src,uv-dir*.5).rgb+texture2D(src,uv+dir*.5).rgb);
  return mix(c,luma(f)<mi||luma(f)>ma?s:f,.83);
 }
 float depthAt(vec2 uv){return clip.x*clip.y/(clip.y-textureLod(depthMap,uv,0.).r*(clip.y-clip.x));}
 // Recover a view-space tangent from the neighbour on the same surface.
 vec3 positionAt(vec2 uv,float z){return vec3((uv*2.-1.)*frustum,-1.)*z;}
 vec3 tangentAt(vec3 pos,vec2 offset){
  vec3 f=positionAt(v+offset,depthAt(v+offset))-pos;
  vec3 b=pos-positionAt(v-offset,depthAt(v-offset));
  return abs(f.z)<abs(b.z)?f:b;
 }
 float contactShadow(float z){
  if(z>90.)return 0.;
  vec3 pos=positionAt(v,z);
  vec3 n=cross(tangentAt(pos,vec2(pixel.x,0.)),tangentAt(pos,vec2(0.,pixel.y)));
  n*=inversesqrt(max(1.e-15,dot(n,n)));
  float radius=min(1.55,.38+z*.041);
  float shadow=0.;
  vec2 disk=vec2(.819,.574);
  for(int i=0;i<12;i++){
   disk=mat2(-.73737,.67549,-.67549,-.73737)*disk;
   float f=(float(i)+.78)/12.;
   vec2 uv=v+disk*(.075+.89*f*f)*min(.093,radius/(2.*z*frustum.y))*vec2(frustum.y/frustum.x,1.);
   if(max(abs(uv.x-.5),abs(uv.y-.5))>=.5)continue;
   vec3 r=positionAt(uv,depthAt(uv))-pos;
   float d2=dot(r,r);
   float ramp=max(0.,(dot(n,r)-.012)*inversesqrt(.00001+d2)-.13);
   shadow+=ramp*(1.-smoothstep(.02,1.,d2/(radius*radius)));
  }
  return min(.33,shadow*.153)*(1.-smoothstep(29.,79.,z));
 }
 vec3 dof(float z,vec3 c){
  float d=abs(1.-focus/z);float radius=smoothstep(.302,.95,d)*blurFactor;
  if(radius<.001)return c;
  vec3 sum=c;float w=1.;
  for(int i=0;i<24;i++){
    float f=float(i);float a=f*2.39996;vec2 uv=v+vec2(cos(a),sin(a))*sqrt(.021+f*.04167)*pixel*radius;
    vec3 s=texture2D(src,uv).rgb;float od=depthAt(uv);
    float k=(1.+.75*min(1.8,luma(s)))*smoothstep(.065,.4,abs(1.-focus/od));
    // Avoid bleeding foreground silhouettes across focused details.
    k*=od<z?1.-smoothstep(.09,.41,1.-od/z):1.;
    sum+=s*k;w+=k;
  }
  return sum/w;
 }
 void main(){vec2 q=v-.5;float r=dot(q,q);vec3 c=texture2D(src,v).rgb;
  c=smoothEdges(v,c);
  if(contact>.0||blurFactor>.0){
   float z=depthAt(v);
   if(blurFactor>.0)c=dof(z,c);
   if(contact>.0)c*=1.-contact*contactShadow(z)*vec3(1.,.95,.86);
  }
  if(velocity>.01&&r>.066){vec3 acc=c;vec2 dir=(v-vec2(.5,.58))*r*velocity*.011;
   for(int i=1;i<=4;i++)acc+=texture2D(src,v-dir*(1.5*float(i))).rgb;
   c=mix(c,acc/5.,smoothstep(.066,.42,r)*.86);}
  c+=(texture2D(b0,v).rgb*.24+texture2D(veil,v).rgb)*gain;
  // Only the final composite enters the display transform. Convert the game's
  // perceptual colours to linear light before applying the bundled AgX curve.
  c=max(c,vec3(0.))*adaptation;
  float night=climate.y,dusk=climate.x;
  vec3 film=pow(AgXToneMapping(pow(c,vec3(2.2))*1.18),vec3(.454545));
  // Preserve the original neon hues and the low-end of the paint curve.
  vec3 excess=max(c-.635,vec3(0.));
  vec3 base=min(c,vec3(.635))+.348*(1.-exp(-excess*2.874));
  float peak=max(c.r,max(c.g,c.b));
  float roll=smoothstep(.36,1.37,peak);
  // A saturated red leaf can reach the shoulder long before its green and
  // blue channels. Let the hue survive until the highlight is nearly white.
  float chroma=(peak-min(c.r,min(c.g,c.b)))/max(.08,peak);
  float filmWeight=mix(.27+.48*roll,.125+.21*roll,night);
  c=mix(base,film,filmWeight*(1.-.67*smoothstep(.18,.69,chroma)));
  c=(c-.39)*mix(1.076,1.064,night)+.39;
  float density=luma(c);
  c=mix(vec3(density),c,1.04-.046*dusk-.024*roll);
  c+=vec3(.009,.018,.031)*(1.-smoothstep(.0,.47,density));
  c+=mix(vec3(.017,.006,-.011),vec3(.001,.004,.01),night)*smoothstep(.5,.94,density);
  c*=1.-smoothstep(.12,.61,r)*mix(.121,.178,night);
  float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  c+=(n-.5)*.01;
  gl_FragColor=vec4(c,1.);
 }`;
const matrix=c=>new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
const V=(x,y,z)=>new T.Vector3(x,y,z);
function target(w,h,type,depth=true){let rt=new T.WebGLRenderTarget(w,h,{type,depthBuffer:depth});rt.texture.shared=true;return rt}
export function makeLens(renderer,prefs){
 const floating=renderer.getContext().getExtension('EXT_color_buffer_float');
 const type=floating?T.HalfFloatType:T.UnsignedByteType;
 const budget=frameBudget(),hdr=target(4,4,type),mirrored=target(4,4,type),veil=target(4,4,type,false);
 const lakeCam=new T.PerspectiveCamera(),lake=target(4,4,type);
 const shadows=[0,1].map(()=>target(4,4,T.UnsignedByteType));
 for(let r of [hdr,...shadows]){r.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);r.depthTexture.shared=true;}
 const mirrorCam=new T.PerspectiveCamera(),sunCam=new T.OrthographicCamera(-48,48,48,-48,.3,265);sunCam.layers.set(2);
 const chain=Array.from({length:5},()=>target(4,4,type,false));
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);quad.frustumCulled=false;
 const down=shader({src:U(null),threshold:U(.9),pixel:U(new T.Vector2())},quadVS,extract,{depthTest:false,depthWrite:false});
 const glow=shader({light:U(V(0,0,0)),pixel:U(new T.Vector2()),climate:U(new T.Vector2()),depthMap:U(hdr.depthTexture),resolved:U(0),...Object.fromEntries(chain.map((t,i)=>['b'+i,U(t.texture)]))},quadVS,scatter,{depthTest:false,depthWrite:false});
 const finish=shader({src:U(hdr.texture),depthMap:U(hdr.depthTexture),pixel:U(new T.Vector2()),clip:U(new T.Vector2()),focus:U(8),contact:U(0),frustum:U(new T.Vector2()),climate:glow.uniforms.climate,gain:U(.3),velocity:U(0),sharp:U(0),blurFactor:U(0),b0:U(chain[0].texture),veil:U(veil.texture)},quadVS,display,{depthTest:false,depthWrite:false});
 const probes=[0,1].map(()=>{const rt=new T.WebGLCubeRenderTarget(320,{type,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});rt.texture.shared=true;let camera=new T.CubeCamera(.24,124,rt);camera.layers.set(1);return {camera,rt,anchor:V(0,-8000,0),origin:V(0,-8000,0),step:0}});
 glow.uniforms.shaftSteps=U(0);
 finish.uniforms.toneMappingExposure=U(1);
 finish.uniforms.adaptation=U(1);
 let prev=null;
 function captureLights(scene,state,hero,seat,menu,actor){
  const {index,world,vehicles}=state,wu=world.uniforms,u=wu.pass,prefsQ=prefs.quality,probe=probes[seat],pos=hero.root.position;
  const shadow=shadows[seat],shadowAnchor=probe.anchor;
  if(prev!==world){
   for(const p of probes){p.origin.y=p.anchor.y=-8000;p.adapt=0;p.lastT=undefined;p.lastProbe=-Infinity}
   prev=world
  }
  const sunlight=index!==2&&prefsQ>0;
  let redrewShadow=false;
  const mapSize=Math.min(renderer.capabilities.maxTextureSize,prefsQ===2?3072:1536);
  if(sunlight){
   if(shadow.width!==mapSize||pos.distanceToSquared(shadowAnchor)>(prefsQ===2?8:13)**2||!probe.shadowVP||Math.abs(wu.elapsed.value-probe.lastShadow)>.31){
    redrewShadow=true;probe.lastShadow=wu.elapsed.value;shadow.setSize(mapSize,mapSize);shadowAnchor.copy(pos);const offset=wu.sun.value.clone().normalize();
    const center=pos.clone().add(menu?V(0,0,0):wu.aim.value.clone().multiplyScalar(15));
    sunCam.position.copy(center).addScaledVector(offset,124);sunCam.lookAt(center);sunCam.updateMatrixWorld();probe.shadowVP=matrix(sunCam);
    wu.occlusion.value=null;wu.texel.value=0;u.value=1;renderer.setRenderTarget(shadow);renderer.render(scene,sunCam);
   }
   wu.lightClip.value.copy(probe.shadowVP);wu.occlusion.value=shadow.depthTexture;
  }
  wu.texel.value=sunlight?1/mapSize:0;
  const delta=pos.distanceToSquared(probe.origin),dynamic=prefsQ===0?21:prefsQ===2?4:9;
  // Offset rolling probe captures from the shadow refresh. Teleports and
  // scene changes still update all six directions immediately.
  const now=wu.elapsed.value;
  const parked=prefsQ>0&&now-probe.lastProbe>1.25;
  if(delta>32**2||probe.step>0||(delta>dynamic**2||parked)&&(!redrewShadow||menu)){
    u.value=2;wu.polish.value=0;wu.puddle.value=null;
    const {camera,rt}=probe;
    if(!probe.step||delta>32**2){probe.lastProbe=now;probe.origin.copy(pos);camera.position.copy(pos);camera.position.y+=1.21;camera.updateMatrixWorld()}
    if(delta>32**2||menu){rt.texture.generateMipmaps=true;camera.update(renderer,scene);probe.step=0}
    else {
     if(!probe.step)probe.step=1;
     for(let j=0;j<(prefsQ>1?2:1);j++){
      let face=probe.step-1;rt.texture.generateMipmaps=face===5;renderer.setRenderTarget(rt,face);renderer.render(scene,camera.children[face]);
      if(++probe.step===7){probe.step=0;break}
     }
    }
  }
  for(let a of vehicles){const c=a.uni;c.studio.value=probe.rt.texture;c.probeAt.value.copy(probe.origin);c.occlusion.value=wu.occlusion.value;c.texel.value=wu.texel.value;c.lightClip.value.copy(wu.lightClip.value);c.sun.value.copy(wu.sun.value);c.sceneID.value=index;}
  u.value=0;
 }
 function mirror(scene,cam,state,hero,d,w,h){
   const {route,world,index}=state,wu=world.uniforms;
   const base=prefs.quality===2?(index===2?.91:.71):index===2?.54:.43;
   // Broad daylight reflections on dry roads can use a smaller buffer.
   // Restore full resolution before entering a night district.
   const dry=world.lakeWindow&&wu.midnight.value<.16;
   const k=Math.min(dry?(prefs.quality===2?.46:.33):base,Math.sqrt(2950000/(w*h)));
   mirrored.setSize(Math.ceil(w*k),Math.ceil(h*k));
   let f=route.frame(d);const n=V(...f.f).cross(V(...f.r)).normalize().negate(),o=hero.root.position.clone();o.y-=.013;
   const mc=mirrorCam;mc.copy(cam);mc.layers.set(1);mc.layers.enable(3);mc.far=156;mc.updateProjectionMatrix();mc.position.copy(cam.position).sub(o).reflect(n).add(o);
   mc.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(n);
   mc.lookAt(cam.getWorldDirection(V(0,0,0)).reflect(n).add(mc.position));mc.updateMatrixWorld();
   wu.puddle.value=null;wu.polish.value=0;wu.pass.value=3;renderer.setRenderTarget(mirrored);renderer.render(scene,mc);
   wu.mirrorClip.value.copy(matrix(mc));wu.puddle.value=mirrored.texture;wu.polish.value=1;wu.pass.value=0;
 }
 // Reflect the eye, forward and up about the horizontal water plane.
 // The road mirror has its own bank, height and shorter clipping distance.
 function lakeView(scene,cam,world,w,h){
  const wu=world.uniforms;
  const mc=lakeCam,n=V(0,1,0);
  mc.copy(cam);mc.layers.set(1);mc.far=550;mc.updateProjectionMatrix();
  mc.position.y=-cam.position.y;
  mc.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(n);
  mc.lookAt(cam.getWorldDirection(V(0,0,0)).reflect(n).add(mc.position));mc.updateMatrixWorld();
  // Wave refraction is sampled below the native pixel frequency. Keep
  // full-size main/road targets and use a smaller planar lake reflection.
  const factor=prefs.quality===2?.66:.48;
  lake.setSize(Math.max(2,Math.ceil(w*factor)),Math.max(2,Math.ceil(h*factor)));
  if(!world.lakeWindow(cam,mc,lake))return;
  wu.lakeMap.value=null;wu.lakeLight.value=0;wu.pass.value=4;
  renderer.setRenderTarget(lake);renderer.render(scene,mc);
  wu.pass.value=0;wu.lakeClip.value.copy(matrix(mc));wu.lakeMap.value=lake.texture;wu.lakeLight.value=1
 }
 function shoot(scene,cam,state,hero,opts={}){
  const {index,world}=state,wu=world.uniforms,{menu=false,film=false,seat=0,actor=null}=opts;
  const [x,y,w,h]=opts.rect||[0,0,viewport.width,viewport.height];const pr=renderer.getPixelRatio();const factor=opts.print||prefs.quality===2?1:budget.scale;
  const W=Math.max(2,Math.floor(w*pr*factor)),H=Math.max(2,Math.floor(h*pr*factor));
  cam.updateMatrixWorld();renderer.setScissorTest(false);renderer.setRenderTarget(null);
  let q=prefs.quality;
  wu.driver.value.copy(hero.root.position);if(opts.hideCar)wu.driver.value.y=-2000;wu.forward.value.set(0,0,-1).applyQuaternion(hero.root.quaternion);wu.braking.value=actor?.brake||0;wu.nitro.value=actor?.boost||0;
  const samples=q===2&&floating&&W*H<=4500000?Math.min(W*H<=2330000||opts.print?4:2,renderer.capabilities.maxSamples):0;
  // Only the crossed proxies join layers 1 (reflections) and 2 (sun).
  world.plants3D?.prepare(cam,q,opts.print,hero.root.position);
  world.trees?.prepare(cam,q,opts.print,hero.root.position,samples>0);
  captureLights(scene,state,hero,seat,menu,actor);
  if(q>0){mirror(scene,cam,state,hero,actor?.d??-65,W,H)}else wu.polish.value=0;
  if(wu.lakeLight){
   wu.lakeLight.value=0;
   if(q>0)lakeView(scene,cam,world,W,H)
  }
  const dof=(menu||film)&&q>0,resolve=q>0;
  if(hdr.samples!==samples||hdr.resolveDepthBuffer!==resolve){
   hdr.dispose();hdr.samples=samples;hdr.resolveDepthBuffer=resolve
  }
  hdr.setSize(W,H);renderer.setRenderTarget(hdr);renderer.render(scene,cam);
  const stats={...renderer.info.render};let previous=hdr;
  const dusk=wu.dusk?.value??+(index===1),night=wu.midnight?.value??+(index===2);
  quad.material=down;
  for(let i=0;i<chain.length;i++){
   let dst=chain[i];dst.setSize(Math.max(1,previous.width>>1),Math.max(1,previous.height>>1));
   down.uniforms.src.value=previous.texture;down.uniforms.pixel.value.set(1/previous.width,1/previous.height);down.uniforms.threshold.value=i?-1:(1.035-dusk*.065-night*.154-(floating?0:.12));
   renderer.setRenderTarget(dst);renderer.render(quad,ortho);previous=dst
  }
  const hU=glow.uniforms,light=hU.light.value;
  light.copy(wu.sun.value).transformDirection(cam.matrixWorldInverse);
  if(night<.999&&light.z<-.12){
   light.applyMatrix4(cam.projectionMatrix).multiplyScalar(.5).addScalar(.5);
   light.z=clamp((.554-Math.max(Math.abs(light.x-.5),Math.abs(light.y-.5)))*10.);
  }else light.z=0;
  hU.pixel.value.set(1/W,1/H);hU.climate.value.set(dusk,night);hU.resolved.value=+resolve;
  hU.shaftSteps.value=q===0?0:q===1||opts.rect?14:30;
  veil.setSize(chain[1].width,chain[1].height);quad.material=glow;
  renderer.setRenderTarget(veil);renderer.render(quad,ortho);
  const u=finish.uniforms;
  // Exposure history belongs to one eye. A cut, paused time, still photo
  // or a reduced-motion setting must never inherit a previous tunnel.
  const item=probes[seat],time=opts.t,dt=time-item.lastT;
  const enclosed=wu.shelter?.value??0;
  if(prefs.motion&&!menu&&!film&&!opts.print&&dt>0&&dt<.19)
   item.adapt+=(enclosed-item.adapt)*(1.-Math.exp(-dt*(enclosed>item.adapt?2.6:5.7)));
  else if(dt!==0||!prefs.motion||menu||film||opts.print)item.adapt=enclosed;
  item.lastT=time;
  u.adaptation.value=(floating?1:1.036)*(1.+.127*item.adapt*(1.-night*.68));
  u.pixel.value.set(1/W,1/H);u.clip.value.set(cam.near,cam.far);u.contact.value=q===2?(film?.65:1):0;
  u.frustum.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5]);
  u.sharp.value=.157+(1-factor)*.77;
  u.gain.value=(opts.bloom??[.158,.202,.424][index])*(floating?1:1.1);
  u.focus.value=cam.position.distanceTo(hero.root.position);u.blurFactor.value=dof?(menu?[.0034,.005,.0073][index]:.0039)*H:0;
  u.velocity.value=prefs.motion&&!menu&&!film?clamp(((actor?.v||0)-43)*.012+(actor?.boost||0)*.68):0;
  quad.material=finish;renderer.setRenderTarget(null);renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);renderer.setScissorTest(!!opts.rect);renderer.render(quad,ortho);
  renderer.setScissorTest(false);Object.assign(renderer.info.render,{triangles:stats.triangles,calls:stats.calls});
 }
 return {shoot,budget};
}
