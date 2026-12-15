import {add,cos,sin,PI,TAU,tint,rng,clamp,norm} from './core.js';

// Each record is one transform. Streaming workers only send placements.
export function palmStem(b,base,h,leanX,leanZ,seed){
 const random=rng(seed),sides=7;
 const stem=u=>add(base,[leanX*u*u+.18*sin(PI*u),h*u,leanZ*u*u]);
 const radius=u=>.236-.092*u+.113*Math.exp(-u*18)+.049*u**11;
 // A curved trunk with continuous metre coordinates. Shading draws the
 // much finer leaf-scar rings so distant palms keep the same silhouette.
 const sections=[0,.047,.19,.4,.63,.84,1].map(u=>({u,radius:radius(u)}));
 function ring(o,r,theta){return add(o,[r*cos(theta),0,r*sin(theta)])}
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],z=sections[i],p=stem(a.u),q=stem(z.u);
  const shade=.62+.36*Math.min(1,z.u*7)+random(-.066,.073);
  const color=tint(0x9b7954,shade);
  const slope=(a.radius-z.radius)/(q[1]-p[1]);
  for(let j=0;j<sides;j++){
   const t=j*TAU/sides,v=(j+1)*TAU/sides;
   const nt=norm([cos(t),slope,sin(t)]),nv=norm([cos(v),slope,sin(v)]);
   b.face(ring(p,a.radius,t),ring(q,z.radius,t),ring(q,z.radius,v),ring(p,a.radius,v),color,28,[[j/sides,a.u*h],[j/sides,z.u*h],[(j+1)/sides,z.u*h],[(j+1)/sides,a.u*h]],[nt,nt,nv,nv])
  }
 }
 for(let i=sections.length-1;i<2*Math.ceil(h/.66);i++)random();
 const head=stem(1);
 for(let i=0;i<9;i++){
  const a=i*2.4;
  const p=add(head,[0,-.56+i*.064,0]);
  const bud=add(p,[cos(a)*.41,.29+random(-.13,.13),sin(a)*.41]);
  if(i%2===0)b.rod(p,bud,.146,i<4?0x6d4a27:0x74792a,0,3,.038)
 }
 const s=clamp(h/12,.81,1.12);
 (b.garden??=[]).push(...head,s,random(0,TAU),0,random(.85,1.12))
}
export function meadow(b,p,kind,size,seed){
 const random=rng(seed);
 (b.garden??=[]).push(...p,size,random(0,TAU),kind,random(.81,1.08))
}
