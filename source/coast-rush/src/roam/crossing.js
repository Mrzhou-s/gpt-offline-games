import {sin,cos,TAU,mix} from '../core.js';
import {nodes} from './atlas.js';

// A junction owns the first few cross sections of every road. Make room
// for a complete shoulder even between two converging, narrow-angle arms.
const plans=nodes.map(node=>{
 const arms=node.links.map(edge=>{
  const from=edge.a===node.id,p=edge.points.at(from?4:-5);
  return {edge,from,axis:Math.atan2(p.z-node.z,p.x-node.x)}
 }).sort((a,b)=>a.axis-b.axis);
 let steps=3;
 arms.forEach((arm,i)=>{
  const other=arms[(i+1)%arms.length],gap=(other.axis-arm.axis+TAU)%TAU;
  if(gap<Math.PI){
   const width=Math.max(arm.edge.w,other.edge.w)+4.4;
   steps=Math.max(steps,Math.ceil(width/Math.tan(gap/2)/4.88))
  }
 });
 return {arms,steps}
});
export function endNode(edge,i){
 if(i<=plans[edge.a].steps)return nodes[edge.a];
 if(i>=edge.points.length-plans[edge.b].steps)return nodes[edge.b];
 return null
}
export function makeCrossing(node,section,verge,elevation){
 const {steps,arms}=plans[node.id],corners=[],mouths=[];
 const at=(x,z,h)=>[x,elevation(x,z)+h,z];
 const center=at(node.x,node.z,.203),surfaces=[],bins=new Map();
 function face(a,b,c,d,tag){
  surfaces.push({a,b,c,d,tag});
  for(const tri of d?[[a,b,c],[c,d,a]]:[[a,b,c]]){
   const xs=tri.map(p=>p[0]/5),zs=tri.map(p=>p[2]/5);
   for(let i=Math.floor(Math.min(...xs));i<=Math.floor(Math.max(...xs));i++)
    for(let j=Math.floor(Math.min(...zs));j<=Math.floor(Math.max(...zs));j++){
     const key=i+10000*j;if(!bins.has(key))bins.set(key,[]);
     bins.get(key).push(tri)
    }
  }
 }
 // Subdivide the fan so the crown follows changes of grade. The outer
 // edge of each triangle is exactly the lip (or half-mouth) of a road.
 function fan(a,b){
  let l=center,r=center;
  const count=steps;
  for(let j=1;j<=count;j++){
   const radial=pt=>{
    if(j===count)return pt;
    const f=j/count,[x,,z]=mix(center,pt,f);
    return at(x,z,.203-(elevation(pt[0],pt[2])+.203-pt[1])*f)
   };
   const p=radial(a),q=radial(b);
   face(l,p,q,j===1?null:r,31);l=p;r=q
  }
 }
 for(const {edge,from} of arms){
  const p=edge.points.at(from?steps:-1-steps),s=section(p,edge);
  const left=from?s.left:s.right,right=from?s.right:s.left;
  mouths.push({left,right,axis:Math.atan2(p.z-node.z,p.x-node.x),w:edge.w,center:s.points[4]});
  fan(left.lip,s.points[4]);fan(s.points[4],right.lip)
 }
 for(let i=0;i<mouths.length;i++){
  const a=mouths[i],b=mouths[(i+1)%mouths.length];
  const gap=(b.axis-a.axis+TAU)%TAU,half=gap*.5,mid=a.axis+half;
  const count=Math.max(8,Math.ceil(gap*6));
  const u=a.right,v=b.left;
  const ux=cos(mid),uz=sin(mid);
  const reach=Math.max(a.w,b.w)/sin(half),weight=3.65;
  const curve=[u];
  for(let j=1;j<count;j++){
   if(gap>Math.PI){
    // Outside of a bend: two tangents and a concentric circular arc.
    // A single inside fillet would cut across the drivable corners here.
    const m=steps,along=Math.min(1,j/m,(count-j)/m);
    const phase=Math.max(0,Math.min(1,(j-m)/(count-2*m)));
    const angle=a.axis+Math.PI/2+phase*(gap-Math.PI);
    const nx=cos(angle),nz=sin(angle),width=a.w+(b.w-a.w)*phase;
    const [x,,z]=mix(j<m?u.lip:v.lip,[node.x+width*nx,0,node.z+width*nz],along);
    curve.push(verge(at(x,z,.087),(d,h=0)=>at(x+d*nx,z+d*nz,.14+h)));
    continue
   }
   const t=j/count,r=(1-t)**2,s=t*t,k=2*weight*t*(1-t),w=r+s+k;
   const x=(r*u.lip[0]+s*v.lip[0]+k*(node.x+ux*reach))/w;
   const z=(r*u.lip[2]+s*v.lip[2]+k*(node.z+uz*reach))/w;
   // Continue the offset directions at the two mouths into the corner.
   const nx=r*(-sin(a.axis))+s*sin(b.axis)+k*ux/sin(half);
   const nz=r*cos(a.axis)-s*cos(b.axis)+k*uz/sin(half);
   curve.push(verge(at(x,z,.087),(d,h=0)=>at(x+d*nx/w,z+d*nz/w,.14+h)))
  }
  curve.push(v);
  for(let j=1;j<curve.length;j++){
   const p=curve[j-1],q=curve[j];fan(p.lip,q.lip);
   face(p.lip,p.curb,q.curb,q.lip,41);
   face(p.curb,p.shoulder,q.shoulder,q.curb,32);
   face(p.shoulder,p.apron,q.apron,q.shoulder,39)
  }
  corners.push(curve)
 }
 return {center,mouths,corners,surfaces,bins}
}
