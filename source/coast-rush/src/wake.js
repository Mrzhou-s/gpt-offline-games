import * as T from 'three';
import {U,shader,sin,cos,clamp} from './core.js';
// Paired ribbons lie on the true rear corner history. Each segment has a
// fast white filament and a wide transparent edge; neither depends on frame rate.
export function makeWake(index,vehicle){
 const N=28,step=.008,centres=[.668,.757,.639,.668,.752,.694,.691,.768,.633],colors=[0x5fd9ff,0xff922d,0x35f9ff];
 let rows=[],last=0,clock=0;const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(2*N*4*3),3).setUsage(T.DynamicDrawUsage),uv=[],faces=[];
 for(let k=0;k<2;k++)for(let i=0;i<N;i++){
   for(let l=0;l<4;l++){let j=(k*N+i)*4+l;uv.push(i/(N-1),[-1,-.1,.1,1][l]);if(i&&l>0)faces.push(j-5,j-4,j-1,j-1,j-4,j)}
 }
 geo.setIndex(faces);geo.setAttribute('position',p);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const color=new T.Color(colors[index]);const material=shader({electric:U(color),energy:U(0)},`varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`uniform vec3 electric;uniform float energy;varying vec2 v;
 void main(){float age=clamp(1.-v.x,0.,1.);float w=age*age*energy;float a=clamp(1.-abs(v.y),0.,1.);gl_FragColor=vec4(electric*(.41+.46*a)+vec3(.181,.23,.25)*pow(a,14.),w*a*a*.89);}`,{depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=4;
 function reset(){rows=[];last=clock=0;mesh.visible=false}
 function update(route,actor,dt,enabled){
  if(!enabled){reset();return}
  let d=actor.d,angle=actor.angle;
  if(rows.length&&Math.abs(rows[0].d-d)>9)reset();
  const peak=clamp(actor.boost*1.34+actor.slide*.51+(vehicle===5?.36:.09)*clamp((actor.v-40)/22));
  material.uniforms.energy.value=peak;
  mesh.visible=peak>.044&&rows.length>1;
  clock+=dt;
  if((clock-last<step||dt===0)&&rows.length)return;
  const f=route.frame(d),q=vehicle%3===1?2.04:2.258;
  const frame=[-1,1].map(s=>f.point(actor.x+s*.87*cos(angle)-q*sin(angle),centres[vehicle],-q*cos(angle)-s*.87*sin(angle)));
  rows.unshift({frame,d,t:clock});last=clock;if(rows.length>N)rows.pop();if(!mesh.visible)return;
  let j=0;
  for(let i=0;i<N;i++){
   let target=clock-i*step;while(j+1<rows.length-1&&rows[j+1].t>target)j++;
   let A=rows[j],B=rows[j+1]||A,m=clamp((A.t-target)/Math.max(.0001,A.t-B.t));
   for(let k=0;k<2;k++){
    let x=A.frame[k],y=B.frame[k],size=(1-i/(N*1.05))*(.069+.079*peak);
    for(let l=0;l<4;l++)p.setXYZ((k*N+i)*4+l,x[0]+m*(y[0]-x[0]),x[1]+m*(y[1]-x[1])+size*[-1,-.1,.1,1][l],x[2]+m*(y[2]-x[2]))
   }
  }
  p.needsUpdate=true;
 }
 return {mesh,update,reset}
}
