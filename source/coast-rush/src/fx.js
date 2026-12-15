import {makeWake} from './wake.js';
import * as T from 'three';
import {clamp,sin,cos,add,sub,mul,mix,PI,TAU,rgb,rng,shader,U} from './core.js';
const COUNT=300,TRACES=320;
export function makeFX(route,vehicle=0){let group=new T.Group(),parts=[],skid=[],last=null,cursor=0,idx=0,trailClock=0;const random=rng(664);
 const powder=route.book===2&&route.index===2,sand=route.book===2&&route.index===1;
 const wake=makeWake(route.index,vehicle);group.add(wake.mesh);
 const geo=new T.BufferGeometry(),attr=(g,n,num,s)=>{let a=new T.BufferAttribute(new Float32Array(num*s),s).setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a};
 const pos=attr(geo,'position',COUNT,3),color=attr(geo,'color',COUNT,4),size=attr(geo,'scale',COUNT,2);
 const dots=new T.Points(geo,shader({h:U(800)},`
  attribute vec4 color;attribute vec2 scale;uniform float h;varying vec4 C;varying float v;
  void main(){C=color;v=scale.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(scale.x*h/max(.1,-p.z),.1,200.);}`,`
  varying vec4 C;varying float v;void main(){vec2 t=gl_PointCoord-.5;float d=length(t)*2.;float fade=1.-smoothstep(.05,1.,d);if(v>.5)fade=1.-smoothstep(.6,1.,d);gl_FragColor=vec4(C.rgb,C.a*fade);}`,{transparent:true,depthWrite:false}));dots.frustumCulled=false;dots.renderOrder=5;group.add(dots);
 const tread=new T.BufferGeometry(),tp=attr(tread,'position',TRACES*6,3),tc=attr(tread,'color',TRACES*6,4);
 let marks=new T.Mesh(tread,shader({},`attribute vec4 color;varying vec4 C;void main(){C=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`varying vec4 C;void main(){gl_FragColor=C;}`,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}));marks.frustumCulled=false;marks.renderOrder=2;group.add(marks);
 function blob(o,v,life,col,r,spark,opacity){parts[idx]={o,v,life,ttl:life,col:rgb(col),r,spark,opacity};idx=(idx+1)%COUNT}
 function trace(a,b,kind){let r=cursor++;cursor%=TRACES;let vals=[a[0],a[1],b[0],b[0],a[1],b[1]];for(let k=0;k<6;k++)tp.setXYZ(r*6+k,...vals[k]);skid[r]={life:kind?.16:3.2,kind};tp.needsUpdate=true}
 function burst(p,dir=1,wall=false){const f=route.frame(p.d);for(let i=0;i<(wall?38:13);i++)blob(f.point(p.x+dir*1.1,random(.12,.91),random(-1.78,1)),add(mul(f.f,random(-18,8)),[-dir*random(1,8),random(.8,7),random(-3,3)]),random(.17,.6),i%3?0xffb629:0xfff4a3,random(.046,.13),1,1)}
 function update(p,dt,h,race,motion=true){wake.update(route,p,dt,motion&&!race.finish);dots.material.uniforms.h.value=h;trailClock+=dt;
  let sliding=p.slide>.26||p.brake&&p.v>32,boost=p.boost>.18;
  if(trailClock>=.013&&p.v>4&&!race.finish&&(sliding||boost)){
   trailClock=0;let pair=[];
   for(let k of [-1,1]){
    const axle=sliding?1.39:vehicle%3===1?2.22:2.43,spacing=sliding?.88:[.654,.695,.112,.654,.695,.695,.654,.695,.112][vehicle];
    let d=p.d-axle+k*spacing*sin(p.angle),x=p.x+k*spacing-axle*sin(p.angle),f=route.frame(d),P=f.point(x,.22);
    if(sliding){blob(P,[-k*random(-1,1),random(.4,2),random(-1.5,1.5)],random(.29,.72),powder?0xc5edff:sand?0xd69157:route.index===2?0x898ad5:0xdedfee,random(.84,1.64),0,sand?.36:.49);if(p.slide>.73&&random()<.31)blob(P,[k*1.43,.67,1.11],.38,powder?0xdeffff:0xffbe48,.079,1,.84)}
    if(boost){for(let j=0;j<2;j++)blob(f.point(x+random(-.13,.13),random(.14,.39),sliding?-.98:-.5),[random(-2,2),random(0,1),2],random(.12,.23),j?0x00eaff:0x84ddff,.073,1,.67)}
    let r=sliding?.15:.053,y=sliding?.035:vehicle%3===2?.4:.268;pair.push([f.point(x-r,y),f.point(x+r,y)]);
   }
   if(last&&last.slide===sliding&&p.d-last.d<8)for(let i=0;i<2;i++)trace(last.pair[i],pair[i],!sliding);
   last={slide:sliding,d:p.d,pair};
  }else if(!sliding&&!boost)last=null;
  parts.forEach((p,i)=>{if(!p)return;p.life-=dt;const a=clamp(p.life/p.ttl),k=p.spark?a:.16+(1-a)*.98;for(let j=0;j<3;j++)p.o[j]+=dt*p.v[j];if(p.spark)p.v[1]-=dt*8.86;
    pos.setXYZ(i,...p.o);size.setXY(i,p.r*k,p.spark);color.setXYZW(i,...p.col,a*p.opacity);if(!a)parts[i]=null});
  skid.forEach((s,i)=>{if(!s)return;s.life-=dt;let a=clamp(s.life/(s.kind?.16:1.2));for(let k=0;k<6;k++)tc.setXYZW(i*6+k,...(s.kind?[.07,.79,1,a*.83]:[.039,.032,.059,a*.559]));if(!a)skid[i]=null});
  pos.needsUpdate=color.needsUpdate=size.needsUpdate=tc.needsUpdate=true;
 }
 function reset(){wake.reset();last=null;parts.length=skid.length=0;tc.array.fill(0);color.array.fill(0);tc.needsUpdate=color.needsUpdate=true}
 return {group,update,burst,reset};
}
