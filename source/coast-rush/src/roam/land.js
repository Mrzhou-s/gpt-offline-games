import {endNode} from './crossing.js';
import {MeshData,rng,add,mul,cos,sin,PI,TAU,tint,rgb,clamp,mix,blend} from '../core.js';
import {spots,WORLD,TILE,climate,districts,nodes,nearby,closest,sample} from './atlas.js';
import {surface,basin,groundStep,groundVertex,terrainCell,groundHeight,roadSection,junction,guard,triangleHeight} from './trip.js';
import {frame,tree,lantern,crystal,plantings,house} from './planting.js';
import {reliefAt,clearOf} from './sites.js';
import {cityBlock} from '../avenue.js';
import {mill,observatory,canyon} from '../reserve.js';
import {aerostat,pavilion} from '../expedition.js';
import {buildLandmarks} from '../landmarks.js';

const groundColors=districts.map(a=>rgb(a.soil));
function turf(p){
 const [x,,z]=p.v,c=climate(x,z);
 let tone=[0,0,0];
 for(let j=0;j<4;j++)tone=add(tone,mul(groundColors[c.ids[j]],c.weights[j]));
 const sand=blend(0xf1cd96,0x99adb7,c.id===2||c.id===8?1:0);
 const color=mix(tone,sand,clamp((3.2-p.ground)*.39));
 const snow=c.ids.reduce((w,id,i)=>w+(id===2?c.weights[i]:0),0);
  // A subtle world-space grain keeps broad fields and mountain shelves from
  // collapsing into one smooth colour patch. The climate blend remains the
  // dominant tone, with the second frequency supplying mineral flecks and
  // wind-scoured variation at grazing camera angles.
  const grain=.5+.5*sin(x*.071+cos(z*.037)*1.7)+.23*sin(z*.163-x*.029);
  const mineral=blend(c.id===6?0xb57d4d:c.id===2?0xd8edf1:0x758957,0xd9c18e,.5+.5*sin(x*.019-z*.023));
  const detailed=mix(color,mineral,clamp(.035+grain*.055,0,.11));
  return {v:p.v,color:detailed,uv:[p.gap,snow]}
}
// Coarse world geometry fills the view past the live terrain tiles. Its
// colour and basin elevations use the same regional sources as the tiles.
export function makeHorizon(){
 const step=72,chunk=step*12,limit=Math.ceil((WORLD+2100)/chunk)*chunk,parts=new Map();
 let prev;
 for(let z=-limit;z<=limit;z+=step){
  const row=[];
  for(let x=-limit;x<=limit;x+=step){
   const s=surface(x,z),v=[x,s.ground-1.15,z],t=turf({...s,v});row.push(t);
   const i=row.length-1;
   if(!prev||!i)continue;
   const key=Math.floor((x-1)/chunk)+','+Math.floor((z-1)/chunk);
   if(!parts.has(key))parts.set(key,new MeshData());
   const b=parts.get(key);
   const p=[prev[i-1],prev[i],row[i],row[i-1]],v4=p.map(a=>a.v);
   if(v4.some(a=>a[1]>-.7))b.face(...v4,p.map(a=>a.color),43);
   if(v4.some(a=>a[1]<0)&&Math.max(Math.abs(x),Math.abs(z))<WORLD){
    b.face(...v4.map(([a,y,c])=>[a,0,c]),0x8cccda,44,v4.map(v=>[-v[1],0]));
   }
  }
  prev=row
 }
 return [...parts.values()].map(b=>b.pack())
}
function isle(b,o,r,top=0x485844){
 const foot=add(o,[0,-.49,0]);
 b.rod([o[0],-4,o[2]],foot,r*1.63,0x806f5c,18,18,r*1.045);
 b.rod(foot,o,r*1.045,0x434538,18,18,r);
 b.rod(o,add(o,[0,.09,0]),r,top,0,18,.001)
}
// Place subpixel ground detail at the tail of each tile index buffer.
// Distant tiles can stop before it, sharing vertex buffers and draw calls.
function fineGeometry(b,emit){
 const start=b.i.length;
 emit();
 const detail=b.fine??=[];
 for(let i=start;i<b.i.length;i++)detail.push(b.i[i]);
 b.i.length=start
}
function blossomDrift(b,p,q,A,B,n,edge){
 const rand=rng(41837+edge.id*7813+n*213),sequence=.5+.5*sin(p.d*.068+edge.id*1.39);
 if(sequence<.35||rand()<.22)return;
 const drift=sin(p.d*.026+edge.id)*.18;
 for(const side of ['left','right']){
  const a=A[side].lip,d=B[side].lip,c=A.points[4],e=B.points[4];
  // Match the diagonal of the mesh drawn by stripRoad on this half of the deck.
  const [v0,v1,v2,v3]=side==='left'?[a,c,e,d]:[c,a,d,e];
  const height=(x,z)=>Math.max(triangleHeight(x,z,v0,v1,v2),triangleHeight(x,z,v2,v3,v0));
  for(let i=0;i<Math.floor((.7+sequence**2*13)*(side==='right'?1.22:.8));i++){
   const weight=clamp(.97-rand()**3*.48+drift,.058,.987),along=rand(.018,.98);
   const [x,,z]=mix(mix(c,a,weight),mix(e,d,weight),along);
   const angle=rand(0,TAU),s=rand(.014,.059),cx=s*cos(angle),cz=s*sin(angle),lift=rand(.012,.022);
   const color=blend(0xd3698e,0xffddd7,rand(.26,.98));
   const vertex=(dx,dz,rise)=>[x+dx,height(x+dx,z+dz)+lift+rise,z+dz];
   const tip=vertex(cx,cz,.013),mid=vertex(0,0,.013),back=vertex(-cx*.86,-cz*.86,0);
   const left=vertex(-cz*.44,cx*.44,.005),right=vertex(cz*.54,-cx*.54,.009);
   if([tip,mid,back,left,right].some(p=>!Number.isFinite(p[1])))continue;
   b.tri(tip,left,mid,color,45);b.tri(tip,mid,right,color,45);
   b.tri(back,right,mid,tint(color,.87),45);b.tri(back,mid,left,tint(color,.9),45);
  }
 }
}
function vergeSurface(b,a,r,start,end,post=true){
 const quad=(p,q,y,z,color,tag,u)=>b.face(p,q,y,z,color,tag,[[u,start],[u+1,start],[u+1,end],[u,end]]);
 quad(a.lip,a.curb,r.curb,r.lip,0x777673,41,1);
 quad(a.curb,a.shoulder,r.shoulder,r.curb,0x9a8a72,32,2);
 const [s,t]=[a,r].map(({apron:v})=>turf({...surface(v[0],v[2]),v}));
 b.face(a.shoulder,a.apron,r.apron,r.shoulder,[s.color,s.color,t.color,t.color],39,
   [[3,s.uv[1]],[4-a.span,s.uv[1]],[4-r.span,t.uv[1]],[3,t.uv[1]]]);
 // Keep the retaining wall below even the gravel. Its lower edge is
 // hidden on dry land and meets the bridge soffit over open water.
 if(a.span+r.span>.001)quad(a.apron,a.skirt,r.skirt,r.apron,0x666966,20,0);
 if(!guard(a,r))return;
 const district=climate(a.lip[0],a.lip[2]).id,red=district===4||district===7;
 const color=red?0xb44031:0x8293a0;
 const point=(s,y)=>add(s.curb,[0,y*clamp(s.span*6),0]);
 for(const y of [.39,.88])b.rod(point(a,y),point(r,y),.079,color,20,4);
 if(post&&a.span>.06){
  b.rod(point(a,-.095),point(a,1.046),.119,color,20,5,.091);
  b.box(point(a,1.04),.27,.094,.27,red?0xeab987:0xb6c7d0,20);
  b.box(point(a,.19),.306,.39,.303,red?0x6a4642:0x5c6468,20)
 }
}
function crossroad(b,node){
 const {center,corners,mouths,surfaces,bins}=junction(node);
 for(const {a,b:q,c,d,tag} of surfaces)if(tag===31)b.face(a,q,c,d,0xffffff,31);
 const stripe=([x,y,z])=>{
  let h=-Infinity;
  for(const tri of bins.get(Math.floor(x/5)+10000*Math.floor(z/5))||[])h=Math.max(h,triangleHeight(x,z,...tri));
  return [x,(Number.isFinite(h)?h:y)+.017,z]
 };
 function edge(p,offset){
  const dx=p.lip[0]-p.curb[0],dz=p.lip[2]-p.curb[2],k=offset/Math.hypot(dx,dz);
  return stripe(add(p.lip,[dx*k,0,dz*k]))
 }
 const o=add(center,[0,-1.18,0]);
 const over=basin(node.x,node.z)>.015||corners.some(s=>s.some(p=>p.span>.06));
 for(const curve of corners){
  let dist=0,last=-8;
  for(let j=1;j<curve.length;j++){
   const a=curve[j-1],r=curve[j],next=dist+Math.hypot(a.lip[0]-r.lip[0],a.lip[2]-r.lip[2]);
   const post=dist-last>2.05||j===curve.length-1;
   vergeSurface(b,a,r,dist,next,post);
   if(post)last=dist;
   b.face(edge(a,.46),edge(a,.62),edge(r,.62),edge(r,.46),0xe8e4d5,42);
   if(over)b.tri(o,a.skirt,r.skirt,0x4c5258,20);
   dist=next
  }
 }
 // Approach stripes stop before the shared turning space. Sample the
 // actual crown, including the nearly forty metre diagonal approaches.
 for(const m of mouths){
  const length=Math.hypot(center[0]-m.center[0],center[2]-m.center[2]);
  const reach=Math.max(0,length-12.5);
  if(!reach)continue;
  const pos=(side,u,dist)=>stripe(mix(mix(m.center,center,dist/length),side.lip,u/m.w));
  for(const side of [m.left,m.right]){
   for(let d=0;d<reach;d+=3.5){
    const end=Math.min(reach,d+3.5);
    b.face(pos(side,.047,d),pos(side,.143,d),pos(side,.143,end),pos(side,.047,end),0xf0b943,42)
   }
  }
 }
 if(over){
  for(const m of mouths){
   const keel=add(m.center,[0,-1.18,0]);
   b.tri(o,m.left.skirt,keel,0x535861,20);
   b.tri(o,keel,m.right.skirt,0x535861,20)
  }
  const bed=groundHeight(node.x,node.z)-.53;
  if(o[1]>bed){
   b.rod([node.x,bed,node.z],o,3.16,0x566469,20,12,2.87);
   b.rod(add(o,[0,-1,0]),add(o,[0,.44,0]),2.85,0x76818a,20,12,5.38)
  }
 }
}
function stripRoad(b,p,q,e,n){
 const w=e.w,at=Math.min(p.d,e.length-q.d);
 const A=roadSection(p,e),B=roadSection(q,e);
 // Asphalt encodes lane width and local roadside deposits, including
 // for panoramas shot across a climate boundary. Junctions use white.
 const layer=p=>{
  const {ids,weights}=climate(p.x,p.z);
  const weight=id=>weights[ids.indexOf(id)]||0;
  return [w*.1,weight(2),weight(6)]
 };
 const lo=layer(p),hi=layer(q),top=[lo,lo,hi,hi];

 const quad=(a,r,s,z,c,t)=>b.face(a,r,s,z,c,t,[[0,p.d],[1,p.d],[1,q.d],[0,q.d]]);
 for(let j=3;j<=4;j++){
  const [a,d]=[j-4,j-3];
  b.face(A.points[j],A.points[j+1],B.points[j+1],B.points[j],top,31,[[a,p.d],[d,p.d],[d,q.d],[a,q.d]])
 }
 function mark(x,x2,c){
  const a=x<0?A.left:A.right,r=x<0?B.left:B.right;
  const pos=(center,lip,offset)=>add(mix(center,lip,Math.abs(offset)/w),[0,.017,0]);
  quad(pos(A.points[4],a.lip,x),pos(A.points[4],a.lip,x2),pos(B.points[4],r.lip,x2),pos(B.points[4],r.lip,x),c,42)
 }
 for(const side of [-1,1]){
   mark(side*(w-.62),side*(w-.46),0xe8e4d5);
   mark(side*.047,side*.143,0xf0b943);
   if(w>6&&n%3===1)mark(side*(w*.48),side*(w*.48+.106),0xdedccd)
 }
 const c=climate(p.x,p.z).id;
 if(c===4&&at>28)fineGeometry(b,()=>blossomDrift(b,p,q,A,B,n,e));
 if(Math.max(A.left.span,A.right.span,B.left.span,B.right.span)>.042){
  const keel=(s)=>[s.points[4][0],s.points[4][1]-1.18,s.points[4][2]];
  quad(A.left.skirt,keel(A),keel(B),B.left.skirt,0x686965,20);
  quad(keel(A),A.right.skirt,B.right.skirt,keel(B),0x636561,20)
 }
 for(const side of ['left','right'])vergeSurface(b,A[side],B[side],p.d,q.d);
 if((A.left.span+A.right.span)>.5&&n%5===1){
  const o=A.points[4],below=groundHeight(o[0],o[2])-.28,top=o[1]-.7;
  if(top>below){
   b.box([o[0],(top+below)/2,o[2]],2.46,top-below,2.82,0x646d71,20);
   b.box([o[0],top-.09,o[2]],3.43,.48,3.26,0x6b7075,20)
  }
 }
}
function localFrame(s,d){
 const next=sample(s.edge,s.d+(s.id%2?d:-d));
 const angle=next.yaw+(s.id%2?0:PI);
 return frame(next.x,next.z,Math.atan2(sin(angle),cos(angle)))
}
// Slight batter and alternating bonded courses give the stepped terrace
// a real silhouette. Each stone shares its rear edge with the masonry core.
function terrace(b,x,z,level,bottom,base){
 const depth=level-bottom,count=Math.ceil(depth/.87),stone=rng(Math.round(x*521+z*819));
 const pad=base-.71,foot=base+.86;
 const width=t=>pad+(foot-pad)*(1-t)**1.55;
 for(let side=0;side<4;side++){
  const a=side*PI/2;
  const at=(u,h,w)=>[x+u*cos(a)-w*sin(a),h,z+u*sin(a)+w*cos(a)];
  for(let j=0;j<count;j++){
   const t=j/count,v=(j+1)/count,lo=bottom+t*depth,hi=bottom+v*depth;
   const r=width(t),s=width(v),n=7+j%2;
   const p=(u,y,w)=>at((u*2-1)*w,y,w);
   b.face(p(0,lo,r),p(1,lo,r),p(1,hi,s),p(0,hi,s),0x463c40,20);
   let left=0;
   for(let k=1;k<=n;k++){
    const right=k===n?1:(k+stone(-.13,.13))/n;
    const lip=stone(.045,.11),d=.031/depth*count;
    const lower=r+(s-r)*d+lip,upper=s+(r-s)*d+lip;
    const color=blend(0x514f53,0x928476,stone(.12,.85));
    const face=[p(left+.001,lo+.031,lower),p(right-.001,lo+.031,lower),
     p(right-.001,hi-.031,upper),p(left+.001,hi-.031,upper)];
    b.face(...face,[tint(color,.71),tint(color,.76),color,color],20);
    b.face(face[3],face[2],p(right,hi,s),p(left,hi,s),tint(color,1.19),20);
    left=right
   }
  }
  for(const y of [.54,1.04])
   b.rod(at(-pad,level+y,pad),at(pad,level+y,pad),.065,0x8e3329,0,5);
  for(let j=-4;j<4;j++){
   const post=at(j*pad/4,level+.76,pad);
   b.box(post,.205,1.16,.205,0x87352b);
   b.box(add(post,[0,.58,0]),.275,.118,.275,0xc8a466)
  }
 }
 b.box([x,level-.17,z],2*base-.43,.49,2*base-.43,0x57494a,20);
 b.box([x,level+.12,z],2*base,.26,2*base,0xc4a380,20)
}
const landmarks=new Map();
function landmark(s){
 if(landmarks.has(s))return landmarks.get(s);
 const b=new MeshData(),solid=[],rand=rng(278981+s.id*719),reserved=[];
 const safe=(x,z,r)=>solid.every(a=>clearOf(a,x,z,r));
 const id=s.area,second=s.id%2,f=frame(s.x,s.z,s.yaw);
 const local=delta=>localFrame(s,delta);
 const route={w:7.2,roam:true,sea:0,index:0,spans:[],frame:local,xyz:(d,x,y)=>local(d).point(x,y)};
 const kit=buildLandmarks(route,0,1,b,null);
 const point=(x,z,r)=>{
  const [X,,Z]=f.point(x,0,z);
  return [X,Math.max(.43,reliefAt([X,Z,r]).high+.12),Z]
 };
 if(id===0){
  const cape=second?-62:58;
  kit.lighthouse(cape,second?99:88,second?23:19);
  const tower=local(second?99:88).point(cape);
  solid.push([tower[0],tower[2],24,0,0,-4,43]);
  reserved.push([tower[0],tower[2],41]);
  // The shoreline curves around another highway. Keep both approaches clear.
  const offshore=second?[[138,70],[199,99],[268,147]]:[[142,114],[205,154],[279,184]];
  for(const [i,[offset,along]] of offshore.entries()){
   const o=f.point(offset,0,along),n=closest(o[0],o[2],true);
   if(n.gap<n.edge.w+28||basin(o[0],o[2])<.67)continue;
   const site={...route,xyz:()=>o.slice()};
   buildLandmarks(site,0,1,b,null).turbine(0,i*17,.85+i*.12);
   solid.push([o[0],o[2],4.2])
  }
 }
 if(id===1){
  for(let i=0;i<3;i++){
   const p=point((i%2?1:-1)*(34+21*i),[71,157,228][i],5.3);
   mill(b,frame(p[0],p[2],0,p[1]),0);
   solid.push([p[0],p[2],5.3,0,0,p[1]-7,p[1]+20]);
   reserved.push([p[0],p[2],12]);
   aerostat(b,f.point(i*42-32,rand(29,47),rand(166,258)),rand(.78,1.28),i)
  }
 }
 if(id===2){
  const p=point(second?-61:46,88,16);
  p[1]=Math.max(3,p[1]);
  isle(b,p,16);
  const a=frame(p[0],p[2],0,p[1]);
  solid.push([p[0],p[2],18,0,0,-4,p[1]+28]);
  observatory(b,a,0,1.23);
  for(let i=0;i<4;i++){
   const [x,,z]=f.point(-32-i*5,0,44+i*4),y=Math.max(-.25,groundHeight(x,z)-.33),h=rand(7,14);
   if(!safe(x,z,2.5))continue;
   crystal(b,[x,y,z],h,2,rand);solid.push([x,z,2.18,0,0,y,y+h])
  }
 }
 if(id===3||id===4||id===7){
  const k=id===7?-1:1;
  const [x,,z]=local(84).point(k*44),size=id===3?.89:.83,r=10.5*size;
  // Keep all four eaves above the slope. The lowest occupied level rests
  // on a stepped, closed retaining wall down to the lowest terrain cut.
  const {low,high}=reliefAt([x,z,r,r]),level=Math.max(2.55,high+.52);
  const base=8.95*size,bottom=low-.67;
  terrace(b,x,z,level,bottom,base);
  const site={...route,terrace:true,xyz:()=>[x,level+.25+2.5*size,z]};
  buildLandmarks(site,0,1,b,null).pagoda(84,k*44,size);
  solid.push([x,z,base+1,base+1,0,bottom,level+40*size]);
  reserved.push([x,z,r+.38,r+.38,0]);
  if(id===3){
   for(let k of [-1,1])for(let j=0;j<3;j++){
    const o=local(6+j*14).point(k*14),h=rand(8,14);
    o[1]=groundHeight(o[0],o[2]);
    tree(b,o,h,3,rand);solid.push([o[0],o[2],1.18,0,0,o[1]-.4,o[1]+h])
   }
   for(let i=0;i<2;i++){
    const [x,,z]=f.point(-32-i*21,0,41+i*43),shape=[x,z,6.07,7.94,0];
    house(b,shape,i);solid.push(shape)
   }
  }else{
   if(id===7&&!second){
    const hall=local(56);pavilion(b,hall,8.8);
    for(const k of [-1,1]){
     const [x,y,z]=hall.point(k*10.64);
     solid.push([x,z,.8,2.8,hall.a,y-1.55,y+15]);
     reserved.push([x,z,11.7,4.3,hall.a])
    }
   }else{
    const gate=local(36);route.w=7.62;kit.gate(36);
    for(const k of [-1,1]){
     const [x,y,z]=gate.point(k*(route.w+1.56)),base=groundHeight(x,z)-.38;
     if(base<y-1.1)b.rod([x,base,z],[x,y-.94,z],.84,0x51454c,20,9,.71);
     solid.push([x,z,.75,0,0,base,y+13]);reserved.push([x,z,4.05])
    }
   }
   for(let k of [-1,1])for(let j=0;j<8;j++){
    const loc=local(5+j*8.5).point(k*10.86),n=closest(loc[0],loc[2]);
    if(n&&n.gap>n.edge.w+3.25&&basin(loc[0],loc[2])<.06&&safe(loc[0],loc[2],1.5)){
     loc[1]=groundHeight(loc[0],loc[2]);lantern(b,loc,f.a);solid.push([loc[0],loc[2],.37,.37,0,loc[1]-.34,loc[1]+4.51]);reserved.push([loc[0],loc[2],3.64])
    }
   }
  }
 }
 if(id===5){
  const wheel=local(98),offset=second?-65:57,[x,y,z]=wheel.point(offset);
  kit.wheel(98,offset,25);
  solid.push([x,z,11,9,wheel.a,-4,y+49]);reserved.push([x,z,27.5,12,wheel.a]);
  for(let i=0;i<5;i++){
   const d=5+i*21,side=second?1:-1,seed=76137+s.id*3181+i*217;
   const station=local(d),yaw=station.a;
   // Derive the lot from the same frontage and facade length as cityBlock.
   const dims=rng(seed),u=route.w+dims(5.25,8.38),length=dims(14.85,17.45),h=dims(23,59);
   const [a,,c]=station.point(side*(u+5.21));
   const shape=[a,c,6.96,length*.5+.44,yaw],{low,high}=reliefAt(shape);
   const level=Math.max(station.y,high+.13);
   const facade={...route,frame:()=>frame(station.x,station.z,yaw,level)};
   cityBlock(b,facade,d,side,rng(seed));
   b.box([a,(level+low-.51)/2,c],mul(station.r,13.9),level-low+.51,mul(station.f,length+.83),0x404456,20);
   solid.push([...shape,low-.51,level+h+4.6])
  }
 }
 if(id===6){
  const L=local(58);canyon(b,L,rand);
  for(let sign of [-1,1]){const o=L.point(sign*28.7,0,1.6);solid.push([o[0],o[2],19.7,0,0,o[1]-8,o[1]+35])}
 }
 if(id===8){
  const arch=local(65),center=arch.point(0,10),r=15;
  for(const k of [-1,1]){
   const [x,y,z]=arch.point(k*12.6);
   solid.push([x,z,2.22,1.1,arch.a,y-3,y+24])
  }
  for(let i=0;i<14;i++){
   const [x,,z]=f.point((i%2?1:-1)*rand(19,68),0,rand(14,91)),r=rand(2.4,5.5),h=rand(6,24);
   const road=closest(x,z);
   if(road&&road.gap<road.edge.w+r+2||!safe(x,z,r+1))continue;
   const y=Math.max(-.35,groundHeight(x,z)-.41);
   crystal(b,[x,y,z],h,r,rand);solid.push([x,z,r*1.1,0,0,y,y+h])
  }
  const ring=(i,d)=>add(center,add(mul(arch.r,r*cos(i)),add(mul(arch.f,d),[0,r*sin(i),0])));
  for(let j=0;j<48;j++){
   const a=TAU*j/48,c=TAU*(j+1)/48;
   b.rod(ring(a,0),ring(c,0),.72,0x236d86,35,6);
   b.rod(ring(a,-.74),ring(c,-.74),.119,0x5bfbe8,15,5)
  }
 }
 const site={b,solid,reserved:reserved.concat(solid)};
 landmarks.set(s,site);return site
}
// Index ranges are shared by the main view, two mirrors, probe and sun.
// Exclude entire surfaces before vertex processing in the auxiliary passes.
function ranges(b){
 const coarseCount=b.i.length,groups=[[],[],[],[],[]],detail=new Map(),patches=[];
 for(let i=0;i<coarseCount;i+=3){
  const k=b.i[i],tag=b.c[k*4+3];
  // Opaque buildings and roads come before the expensive soil and water.
  const part=tag===36?4:tag===30?3:tag===25?1:
   tag===26||tag===31||tag===32||tag===39||tag===41||tag===42?2:0;
  groups[part].push(k,b.i[i+1],b.i[i+2])
 }
 const shadow=groups[0].length,mirror=shadow+groups[1].length;
 const limits=[Infinity,shadow,coarseCount,mirror,coarseCount-groups[4].length];
 b.i=groups[0];
 for(let j=1;j<groups.length;j++)for(const k of groups[j])b.i.push(k);
 // Pack flower heads, blades and fallen petals in 32 m patches.
 // Bound all three corners so whole triangles survive at the frustum seam.
 const fine=b.fine||[];
 for(let i=0;i<fine.length;i+=3){
  const p=fine[i]*3,grass=b.u[fine[i]*2]<0;
  const key=Math.floor(b.p[p]/32)+Math.floor(b.p[p+2]/32)*512+(grass?1e6:0);
  let patch=detail.get(key);
  if(!patch){patch={indices:[],grass,box:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]};detail.set(key,patch)}
  const box=patch.box;
  for(let j=i;j<i+3;j++){
   const index=fine[j];patch.indices.push(index);
   for(let axis=0;axis<3;axis++){
    const val=b.p[index*3+axis];
    box[axis]=Math.min(box[axis],val);box[3+axis]=Math.max(box[3+axis],val)
   }
  }
 }
 for(const {indices,box,grass} of detail.values()){
  patches.push({start:b.i.length,count:indices.length,box,grass});
  for(const k of indices)b.i.push(k)
 }
 return {coarseCount,limits,patches}
}
export function makeTile(i,j){
 const b=new MeshData(),solid=[],X=i*TILE,Z=j*TILE;
 const contains=(x,z)=>x>=X&&x<X+TILE&&z>=Z&&z<Z+TILE;
 // Share every triangle (including adaptive shoreline edges) with vehicle contact.
 const ground=new Map(),lake=new Map(),water=[];
 // Neighbouring cells and tile boundaries share slope samples. Only lighting
 // normals are smoothed. Wheel contact keeps the exact emitted triangles.
 function vertex(p,wet){
  const cache=wet?lake:ground;
  let k=cache.get(p);
  if(k!==undefined)return k;
  k=b.p.length/3;cache.set(p,k);
  if(wet){
   b.p.push(p.v[0],0,p.v[2]);b.n.push(0,1,0);
   b.u.push(-p.v[1],0);b.c.push(1,1,1,36)
  }else{
   const [x,,z]=p.v,step=Math.abs(p.ground)<2?2.4:groundStep;
   const slope=[groundVertex(x-step,z).ground-groundVertex(x+step,z).ground,2*step,
                groundVertex(x,z-step).ground-groundVertex(x,z+step).ground];
   const {color,uv}=turf(p);
   b.p.push(...p.v);b.n.push(...mul(slope,1/Math.hypot(...slope)));
   b.c.push(...color,30);b.u.push(...uv)
  }
  return k
 }
 function emit(points,cell){
  if(points.some(p=>p.v[1]>=0))for(const p of points)b.i.push(vertex(p,false));
  if(points.some(p=>p.v[1]<0)){
   const rect=water[cell]??=[Infinity,Infinity,-Infinity,-Infinity];
   for(const p of points){
    b.i.push(vertex(p,true));
    const [x,,z]=p.v;
    rect[0]=Math.min(rect[0],x);rect[1]=Math.min(rect[1],z);
    rect[2]=Math.max(rect[2],x);rect[3]=Math.max(rect[3],z)
   }
  }
 }
 for(let l=0;l<TILE;l+=groundStep)for(let k=0;k<TILE;k+=groundStep){
  const cell=Math.floor(k/48)+Math.floor(l/48)*4;
  for(const points of terrainCell(X+k,Z+l))emit(points,cell)
 }
 const reserved=[];
 for(const s of spots){
  if(s.x<X-490||s.x>X+TILE+490||s.z<Z-490||s.z>Z+TILE+490)continue;
  const site=landmark(s);
  reserved.push(...site.reserved);
  if(contains(s.x,s.z)){
   const shift=b.p.length/3;
   for(const key of ['p','c','u','n'])for(const v of site.b[key])b[key].push(v);
   for(const v of site.b.i)b.i.push(v+shift);
   if(site.b.garden)(b.garden??=[]).push(...site.b.garden);
   solid.push(...site.solid)
  }
 }
 for(const {p,q,edge,i:n} of nearby(X,Z)){
  if(contains(p.x,p.z)&&!endNode(edge,n))stripRoad(b,p,q,edge,n)
 }
 plantings(b,i,j,solid,reserved);
 for(const node of nodes)if(contains(node.x,node.z))crossroad(b,node);
 const spans=ranges(b);
 return {...spans,water:water.filter(Boolean),buffers:[...b.pack(),new Float32Array(b.trees||[]),new Float32Array(b.garden||[])],solid}
}
