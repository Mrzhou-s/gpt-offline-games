import * as T from 'three';
import {U,shader,TAU,rng} from './core.js';
// The same pair of low beams lights airborne crystals in both worlds.
// Use vehicle coordinates so a drift or a side camera cannot steer the light.
export const beamGLSL=`
 uniform vec3 driver,forward;
 uniform float beams;
 float flakeLight(vec3 p){
  vec3 delta=p-driver;
  float z=dot(delta,forward)-1.72;
  float x=abs(dot(delta,vec3(-forward.z,0.,forward.x)));
  float h=delta.y-.69-forward.y*(z+1.72)+.021*z;
  vec2 uv=vec2(x-.73,h)/max(vec2(.15),vec2(.25,.17)+z*vec2(.37,.135));
  return beams*smoothstep(.0,1.4,z)*(1.-smoothstep(12.,36.,z))*exp(-dot(uv,uv)*1.83);
 }
`;
// A bounded volume of particles in camera-relative world space. Tiling keeps movement
// continuous when the car drifts and avoids allocating per-frame particles on the CPU.
export function atmosphere(index,wild=false,light){
 const random=rng(59),night=index===2&&!wild,dusk=index===1&&!wild;
 const snow=wild&&index===2,dust=wild&&index===1;
 const count=snow?1650:night?2630:dust?410:dusk?126:147;
 let geo=new T.BufferGeometry(),positions=new Float32Array(count*3),phases=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  positions.set([random(-24,24),random(-5,11),random(-24,24)],3*i);phases.set([random(0,TAU),random(.04,.79)],i*2)
 }
 geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('phase',new T.BufferAttribute(phases,2));
 const {driver,forward,beams,sun}=light;
 const mat=shader({driver,forward,beams,sun,mood:U(snow?3:dust?4:wild?0:index),time:U(0),scale:U(800),wind:U(0),inTube:U(0)},`
 ${beamGLSL}
 uniform vec3 sun;
 uniform float mood,time,scale,wind,inTube;attribute vec2 phase;varying vec3 tone;varying vec2 turn;varying float alpha;
 void main(){bool rain=mood==2.,snow=mood==3.,dust=mood==4.;float a=phase.x+time*.96;
  vec3 p=position+vec3(time*1.17+sin(a),rain?-time*12.7:sin(a*1.12)-time*.361,time*.72+cos(a));
  if(snow)p=position+vec3(time*1.53+sin(a*.89)*.57,-time*(.84+phase.y*1.3)+sin(a)*.39,time*.63+cos(a*.41)*1.27);
  if(dust)p=position+vec3(time*3.61+sin(a),sin(a*.84+position.x)*1.24,time*.23);
  p=mod(p-cameraPosition+vec3(24.,5.,24.),vec3(48.,16.,48.))-vec3(24.,5.,24.);
  vec3 world=cameraPosition+p;
  if(dust){
   // A thin crosswind above the road plane, wrapping only horizontally.
   float eddy=.5+.5*sin(world.x*.35+world.z*.22-time*1.51);
   world.y=driver.y+forward.y*dot(world.xz-driver.xz,forward.xz)+.08+phase.y*phase.y*(.58+1.69*eddy)+.11*sin(a*3.);
   p=world-cameraPosition;
  }
  float r=length(p);vec4 mv=viewMatrix*vec4(world,1.);gl_Position=projectionMatrix*mv;
  tone=rain?vec3(.49,.82,.99):mood>.5?mix(vec3(1.2,.37,.036),vec3(1.53,.962,.39),phase.y):vec3(1.32,1.12,.84);
  if(snow)tone=mix(vec3(.37,.71,.99),vec3(.98,1.119,1.27),phase.y);
  if(dust)tone=vec3(.94,.46,.119);
  alpha=phase.y*smoothstep(.55,3.,r)*(1.-smoothstep(12.,24.,r))*(1.-inTube)*(rain?.65:.88);
  float beam=0.;
  if(dust)alpha*=.21+.32*smoothstep(-.16,.84,sin(world.z*.62+world.x*.35-time*1.2));
  if(snow){
   beam=flakeLight(world);
   float sparkle=pow(max(0.,sin(a*4.3+phase.x)),12.);
   tone*=.68+.25*sparkle+beam*(2.21+1.7*sparkle);
   alpha*=.65+.28*abs(sin(a*1.76))+.52*beam;
  }else if(!rain&&!dust){
   float glow=pow(max(0.,dot(p/max(r,.01),sun)),5.);
   tone+=vec3(.93,.82,.57)*glow;
   alpha*=.35+.49*glow;
  }
  float b=rain?.135+wind*.07:2.3*a;turn=vec2(cos(b),sin(b));
  gl_PointSize=clamp(scale*(rain?.236:snow?.029+.041*phase.y+.029*beam:dust?.078:mood>.5?.037:.023)/max(1.,-mv.z),1.6,rain?28.:11.);
 }`,`varying vec3 tone;varying vec2 turn;varying float alpha;uniform float mood;
 void main(){vec2 q=gl_PointCoord-.5;vec2 p=mat2(turn.x,-turn.y,turn.y,turn.x)*q;
  float fade=mood==2.?(1.-smoothstep(.005,.046,abs(p.x)))*(1.-smoothstep(.0,.49,abs(p.y))):1.-smoothstep(.07,.46,length(p*vec2(1.,1.55)));
  if(mood==4.)fade=1.-smoothstep(.01,.48,length(q*vec2(1.,3.2)));
  if(mood==3.)fade=.81*(1.-smoothstep(.045,.345,length(p)))+.19*(1.-smoothstep(.01,.5,length(p)));
  gl_FragColor=vec4(tone,alpha*fade);
 }`,{depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 const obj=new T.Points(geo,mat);obj.frustumCulled=false;obj.renderOrder=6;
 return {obj,update(t,speed,tube,height,enabled,quality){obj.visible=enabled;if(!enabled)return;geo.setDrawRange(0,quality===1?Math.ceil(count*.61):count);mat.uniforms.time.value=t;mat.uniforms.scale.value=height;mat.uniforms.wind.value=speed/80;mat.uniforms.inTube.value=tube}}
}
