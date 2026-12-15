import {clamp,lerp,sin,cos,smooth,rng,TAU} from '../core.js';

export const WORLD=4250,STEP=1300,TILE=192;
export const districts=[
 // name, English title, main photo stop, second stop, sky, map colour, terrain
 ['晴帆海角','AZURE CAPE','白帆灯塔','海风长滩',0,'#57d7cb',0x80a755],
 ['风铃原野','BELLFLOWER','风车花田','云上牧场',3,'#b8d86b',0x96ad45],
 ['极光雪岭','POLAR CREST','北辰天文台','星河冰湖',5,'#70def4',0xacc8e0],
 ['翠竹茶山','JADE TERRACES','青岚茶庄','云海塔影',3,'#64c390',0x548538],
 ['春汐樱洲','SAKURA ISLE','千樱浮桥','镜池朱塔',0,'#ffacbc',0x809845],
 ['琉璃港湾','GLASS HARBOR','海上摩天轮','霓虹栈道',2,'#958cff',0x36465b],
 ['砂岩旷野','VERMILION','赤日石门','暮色峡谷',4,'#f6a05f',0xc17143],
 ['灯火枫谷','EMBER VALLEY','枫川回廊','千灯道',1,'#ff7862',0x9e4a25],
 ['月潮海岸','TIDAL MOON','蓝泪石阵','弦月沙洲',5,'#57a2ff',0x354861]
].map(([name,en,main,other,sky,color,soil],id)=>({id,name,en,main,other,sky,color,soil,x:(id%3-1)*STEP*2,z:(Math.floor(id/3)-1)*STEP*2}));
const half=STEP*2,random=rng(41207);
export function climate(x,z){
 // Smooth two-dimensional weights; no material or sky is switched on a tile boundary.
 const a=clamp(1+(x+114*sin(z*.0021)+70*cos(x*.0018))/half,0,2);
 const b=clamp(1+(z+94*sin(x*.0017)+64*sin(z*.003))/half,0,2);
 const i=Math.min(1,Math.floor(a)),j=Math.min(1,Math.floor(b));
 const u=smooth(clamp((a-i-.155)/.69)),v=smooth(clamp((b-j-.155)/.69)),k=i+j*3;
 const ids=[k,k+1,k+3,k+4],weights=[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];
 return {ids,weights,id:k+(u>.5?1:0)+(v>.5?3:0)}
}
export function field(c,values){
 let r=0;for(let i=0;i<4;i++)r+=values[c.ids[i]]*c.weights[i];return r
}
export const nodeId=(i,j)=>j*7+i;
export const nodes=Array.from({length:49},(_,id)=>{
 const i=id%7,j=id/7|0,center=i%2&&j%2;
 return {id,x:(i-3)*STEP+(center?0:random(-172,172)),z:(j-3)*STEP+(center?0:random(-171,171)),links:[]}
});
export const roads=[],bins=new Map();
const bucket=(x,z)=>Math.floor(x/TILE)+1000*Math.floor(z/TILE);
function connect(a,b,secondary=false){
 const A=nodes[a],B=nodes[b],dx=B.x-A.x,dz=B.z-A.z,length=Math.hypot(dx,dz);
 const edge={a,b,id:roads.length,points:[],length:0,w:secondary?5.3:7.2},points=edge.points;
 const bend=random(-1,1)*119,wiggle=random(-1,1)*41,sign=random()>.5?1:-1;
 const count=Math.ceil(length/5);
 for(let i=0;i<=count;i++){
  const t=i/count;
  const offset=(bend+wiggle*sin(TAU*t)+sign*47*sin(TAU*t*1.67))*sin(Math.PI*t)**2;
  const p={x:A.x+dx*t-dz/length*offset,z:A.z+dz*t+dx/length*offset};
  if(i){
   const prev=points[i-1];edge.length+=Math.hypot(p.x-prev.x,p.z-prev.z)
  }
  p.d=edge.length;points.push(p)
 }
 for(let i=0;i<points.length;i++){
  const l=points[Math.max(i-1,0)],r=points[Math.min(i+1,count)];
  points[i].yaw=Math.atan2(r.x-l.x,l.z-r.z)
 }
 for(let i=1;i<=count;i++){
  const p=points[i-1],q=points[i],seg={p,q,edge,i};
  // Neighbour bins include enough overlap to place roadside objects safely.
  for(let j=Math.floor((p.z-56)/TILE);j<=Math.floor((p.z+56)/TILE);j++)
   for(let k=Math.floor((p.x-56)/TILE);k<=Math.floor((p.x+56)/TILE);k++){
    const key=k+j*1000;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(seg)
   }
 }
 // Conservative bounds include both shoulders for off-road rerouting.
 const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
 edge.bounds=[Math.min(...xs)-edge.w,Math.min(...zs)-edge.w,Math.max(...xs)+edge.w,Math.max(...zs)+edge.w];
 A.links.push(edge);B.links.push(edge);roads.push(edge)
}
for(let j=0;j<7;j++)for(let i=0;i<7;i++){
 const k=nodeId(i,j);
 if(i<6)connect(k,k+1);
 if(j<6)connect(k,k+7);
 if(i<6&&j<6&&(i+j)%2===0)connect(k+1,k+7,true)
}
export const km=roads.reduce((sum,e)=>sum+e.length,0)/1000;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function nearby(x,z){return bins.get(bucket(x,z))||[]}
export function closest(x,z,global=false){
 let best=null,best2=Infinity;
 const visit=(p,q,edge,i)=>{
  const dx=q.x-p.x,dz=q.z-p.z,u=clamp(((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz));
  const X=p.x+dx*u,Z=p.z+dz*u,s=(X-x)**2+(Z-z)**2;
  if(s<best2){best2=s;best={x:X,z:Z,d:p.d+(q.d-p.d)*u,yaw:Math.atan2(dx,-dz),edge,i}}
 };
 for(const {p,q,edge,i} of nearby(x,z))visit(p,q,edge,i);
 if(global&&best2>45**2){
  for(const edge of roads)for(let i=1;i<edge.points.length;i++)visit(edge.points[i-1],edge.points[i],edge,i)
 }
 return best?{...best,gap:Math.sqrt(best2)}:null
}
// Recovery is infrequent. Check every carriageway, even when the car is
// outside the streaming radius. Distances are to asphalt, not road nodes.
export function nearestRoad({x,z,yaw=0}){
 let best=null;
 for(const edge of roads){
  const [x0,z0,x1,z1]=edge.bounds;
  if(best&&Math.max(x0-x,x-x1,z0-z,z-z1)>best.verge+1e-6)continue;
  const pts=edge.points;
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z;
   const u=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
   const X=a.x+u*dx,Z=a.z+u*dz,gap=Math.hypot(X-x,Z-z),verge=Math.max(0,gap-edge.w);
   if(best&&verge>best.verge+1e-6)continue;
   const forward=dx*sin(yaw)-dz*cos(yaw)>=0;
   const heading=forward?Math.atan2(dx,-dz):Math.atan2(-dx,dz);
   const turn=Math.abs(angleDiff(heading,yaw));
   if(!best||verge<best.verge-1e-6||gap<best.gap-1e-6||Math.abs(gap-best.gap)<1e-6&&turn<best.turn)
    best={x:X,z:Z,yaw:heading,edge,d:lerp(a.d,b.d,u),gap,verge,turn}
  }
 }
 return best
}
export function sample(edge,d){
 const P=edge.points;let l=0,h=P.length-1;
 while(h-l>1){const i=(l+h)>>1;if(P[i].d<d)l=i;else h=i}
 const p=P[l],q=P[h],t=clamp((d-p.d)/(q.d-p.d));
 return {x:lerp(p.x,q.x,t),z:lerp(p.z,q.z,t),d:lerp(p.d,q.d,t),yaw:Math.atan2(q.x-p.x,p.z-q.z)}
}
export const spots=districts.flatMap(area=>{
 const k=nodeId(1+2*(area.id%3),1+2*(area.id/3|0));
 return [0,1].map(side=>{
  const edge=nodes[k].links.find(e=>e.b===k+(side?1:7));
  const d=side?843:126;
  const pos=sample(edge,d);
  return {...pos,edge,id:2*area.id+side,area:area.id,name:side?area.other:area.main,yaw:side?pos.yaw:pos.yaw+Math.PI}
 })
});
export const angleDiff=(a,b)=>Math.atan2(sin(a-b),cos(a-b));
export function itinerary(start,goal,near=nearestRoad(start)){
 const cost=nodes.map(()=>Infinity),prev=new Map(),done=new Set();
 const e=near.edge,g=goal.edge;
 cost[e.a]=near.d;cost[e.b]=e.length-near.d;
 // Multi-source shortest path from the projection on the nearest road.
 while(done.size<nodes.length){
  let u=-1;
  for(let j=0;j<nodes.length;j++)if(!done.has(j)&&(u<0||cost[j]<cost[u]))u=j;
  if(u<0||!Number.isFinite(cost[u]))throw Error('Disconnected district');
  done.add(u);
  for(const edge of nodes[u].links){
   const v=u===edge.a?edge.b:edge.a,alt=cost[u]+edge.length;
   if(alt<cost[v]){cost[v]=alt;prev.set(v,{u,edge})}
  }
 }
 let v=cost[g.a]+goal.d<cost[g.b]+g.length-goal.d?g.a:g.b;
 let parts=[];
 if(e===g)parts.push([g,near.d,goal.d]);
 else{
  parts.push([g,v===g.a?0:g.length,goal.d]);
  while(prev.has(v)){
   const {u,edge}=prev.get(v);parts.unshift([edge,u===edge.a?0:edge.length,v===edge.a?0:edge.length]);v=u;
  }
  parts.unshift([e,near.d,e.a===v?0:e.length])
 }
 const path=[];
 for(let [edge,from,to] of parts){
  if(Math.abs(from-to)<.01)continue;
  const n=Math.ceil(Math.abs(to-from)/4);
  for(let j=0;j<n;j++)path.push(sample(edge,lerp(from,to,j/n)))
 }
 path.push({x:goal.x,z:goal.z});
 let total=0;
 for(let j=path.length-1;j>=0;j--){if(j<path.length-1)total+=distance(path[j],path[j+1]);path[j].remaining=total}
 return path
}

