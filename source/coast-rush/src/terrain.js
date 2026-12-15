import {escarpment} from './stone.js';
// Terrain follows the same four-metre cells as the paved surface. Each boundary
// is evaluated from its absolute station, independent of which sector loads first.
import {sin,cos,add,mul,mix,sub,norm,cross,tint,clamp,smooth,lerp,rng,TAU} from './core.js';
import {shoreSection} from './bluff.js';
const water=[-14,-49,-10];
export function cell(r,d){
 if(r.isTube(d+2))return 'bore';
 return r.isBridge(d+2)?'span':'land'
}
function floorOf(p,sea){return [p[0],sea-.21,p[2]]}
function flank(r,d){
 const {point}=r.frame(d),w=r.w,autumn=r.index===1;
 const wave=sin(d*.028)+.6*sin(d*.071)+.26*cos(d*.16);
 const town=autumn?0:1-smooth(clamp((Math.abs(((d+1170)%1170)-18)-155)/70));
 const h=lerp(17+wave*5.18,6.1,town);
 const crest=28+10*sin(d*.012)+5*sin(d*.033)+2*sin(d*.132);
 const face=[[.73,.098],[3.68,.7+.38*wave],[7.15,2.37+.52*wave],
  [10.05+.51*wave,Math.max(3.2,h*.43)],[11.2+.73*wave,h*.65],
  [14.76,h*.88],[18.22+wave*.42,h*.94],[21.4+wave,h],[25.1+wave*.62,h*.89],
  [27.46,h*.77],[31.4,crest*.6],[34,crest*.72],[38+wave*.45,crest*.91],
  [41+wave,crest],[46,crest*.87],[50.6,crest*.59],[54,crest*.34],[58,1.5]];
 const top=face.map(([x,y])=>point(-w-x,y));
 top.push(floorOf(point(-w-61),water[r.index]));
 return top
}
function strip(b,a,c,palette,phase){
 // Average along the profile only. Preserve the sharp lip at the sea
 // and let the smaller fractured shelves keep their own facet normals.
 const rows=a.map((p,i)=>{
  const lo=Math.max(0,i-1),hi=Math.min(a.length-1,i+1);
  const tangent=add(sub(a[hi],a[lo]),sub(c[hi],c[lo]));
  return norm(cross(tangent,sub(c[i],p)))
 });
 for(let j=1;j<a.length;j++){
  const color=palette[(j-1)%palette.length];
  const f=.962+.055*sin(phase*.086+j);
  const low=tint(color,f),high=tint(color,f+.027);
  const face=norm(cross(sub(a[j],a[j-1]),sub(c[j-1],a[j-1])));
  const left=norm(mix(face,rows[j-1],.66)),right=norm(mix(face,rows[j],.66));
  b.face(a[j-1],a[j],c[j-1],null,[low,low,high],18,undefined,[left,right,left]);
  b.face(c[j-1],a[j],c[j],null,[high,low,high],18,undefined,[left,right,right]);
  // Narrow fractured seams sit a few centimetres proud of the main wall.
  // Their irregular lengths produce visible sediment shelves at medium range.
  if(j>1&&j<a.length-1&&j%3!==0){
   const s=.24+.13*sin(phase*.11+j*1.91),e=Math.min(.93,s+.17+.07*cos(phase*.07-j));
   const aa=add(mix(a[j-1],a[j],s),[0,.024,0]),ab=add(mix(a[j-1],a[j],e),[0,.024,0]);
   const ca=add(mix(c[j-1],c[j],s+.06),[0,.024,0]),cb=add(mix(c[j-1],c[j],Math.min(.97,e+.06)),[0,.024,0]);
   b.face(aa,ab,cb,ca,tint(color,.54+.1*sin(j+phase*.03)),18,[[0,.11],[1,.11],[1,.17],[0,.17]]);
  }
 }
}

function talus(b,o,r,h,color,seed){
 const wobble=sin(seed*.57)*.35,base=add(o,[wobble,-.06,cos(seed*.41)*.3]);
 const a=add(base,[-r*.92,0,-r*.22]),q=add(base,[r*.67,0,-r*.66]),c=add(base,[r*.86,0,r*.47]),d=add(base,[-r*.48,0,r*.82]);
 const top=add(base,[sin(seed)*r*.28,h,cos(seed*.77)*r*.25]);
 b.tri(a,q,top,color,18);
 b.tri(q,c,top,tint(color,1.13),18);
 b.tri(c,d,top,tint(color,.77),18);
 b.tri(d,a,top,tint(color,.91),18);
}
function closeFace(b,row,sea,color){
 for(let j=1;j<row.length;j++){
  const p=row[j-1],q=row[j],a=floorOf(p,sea),z=floorOf(q,sea);
  if(p[1]>a[1])b.tri(p,a,q,color,18);
  if(q[1]>z[1])b.tri(q,a,z,color,18)
 }
}
const pine=[0x4b753f,0x3e6240,0x69705b,0x847f69,0x53703f,0x345940,0x455d45,0x526b47,0x435745,0x445551,0x455354,0x43504c];
const maple=[0x7d3930,0x633039,0x6f4143,0x7b4a41,0x79302a,0x642d34,0x803f35,0x844532,0x87372c,0x734034,0x5b3437,0x472c31];
function shoulder(r,d,k){
 if(k<0&&r.index!==2)return flank(r,d);
 if(k>0&&!r.index)return shoreSection(r,d);
 const p=r.frame(d).point,w=r.w;
 return [p(k*(w+.71),.11),p(k*(w+10.15),-.36),p(k*(w+32),-2.2),floorOf(p(k*(w+39)),water[r.index])]
}
export function bank(b,r,d){
 // A shallow drainage strip tucked behind the guardrail.
 const f=r.frame(d),g=r.frame(d+4);
 for(const side of [-1,1]){
  if(side>0&&r.index===0)continue;
  const x=side*(r.w+.97),outer=x+side*1.07,y=side<0&&r.index!==2?.31:.087;
  b.face(f.point(x,.172),f.point(outer,y),g.point(outer,y),g.point(x,.172),
   r.index===1?0x926547:0x948675,27,[[0,d],[1,d],[1,d+4],[0,d+4]])
 }
 if(r.index!==2)strip(b,flank(r,d),flank(r,d+4),r.index?maple:pine,d);
 // A small, irregular talus line softens the hard transition from the
 // shoulder to the natural slope. It stays beyond the lane's legal envelope.
 if(cell(r,d)==='land'){
  const rand=rng(7619+Math.floor(d*13)+r.index*101);
  for(const side of [-1,1]){
   if(side>0&&r.index===0)continue;
   const count=1+(rand()>.56?1:0),f=r.frame(d);
   for(let k=0;k<count;k++){
    const x=side*(r.w+2.74+rand(0,3.1)),o=f.point(x,-.08,rand(-1.15,1.25));
    talus(b,o,rand(.26,.66),rand(.14,.57),r.index===1?0x806d5a:r.index===2?0x5c6670:0x77735f,rand(0,TAU));
   }
  }
 }
 for(const [at,other] of [[d,d-4],[d+4,d+4]]){
  if(cell(r,other)==='land')continue;
  const p=r.frame(at).point,sea=water[r.index],stone=[0x797765,0x714337,0x273245][r.index];
  for(const k of [-1,1]){
   const row=shoulder(r,at,k);
   row.unshift(p(k*(r.w+.42),-.04));
   closeFace(b,row,sea,stone);
  }
  if(cell(r,other)==='span')escarpment(b,r,at,at===d?-1:1,false);
  closeFace(b,[p(-r.w-.42,-.04),p(r.w+.42,-.04)],sea,stone)
 }
}

// Outer shell of an excavated headland. Safe road clearance is set by the
// inner liner; a separate stepped cross section closes the terrain around it.
export function boreSection(r,t,limits){
 const {point}=r.frame(t),sea=water[r.index];
 const [a,z]=limits,u=clamp((t-a)/(z-a)),rise=Math.pow(Math.max(0,sin(Math.PI*u)),.62);
 const jag=2.16*cos(t*.093)+1.13*sin(t*.25)+1.4*sin(t*.51);
 const top=35+rise*32+5.6*sin(t*.047)+jag;
 const points=[[-65,-8],[-55,6],[-48,top*.55],[-37,top*.72],[-31,top*.67],
  [-24,top*.93],[-17,top],[-9,top*.925],[0,top*.87],[9,top*.82],
  [15,top*.72],[21,top*.61],[28,top*.57],[31,top*.31],[37,4.6],[41,-4.1]];
 const row=points.map(([x,y],i)=>{
  const q=point(x+jag*.32+1.23*sin(t*.135+i*4.1),y+1.74*sin(i*4.5+t*.18));
  return q
 });
 row.unshift(floorOf(point(-71),sea));row.push(floorOf(point(45),sea));
 return row
}
const chalk=[0x4c5b5b,0x6b7566,0x89816f,0x5e7354,0x607647,0x466340,0x608043,0x5c8244,0x467143,0x556b36,0x637c3d,0x5d6a48,0x9b8d73,0xa79781,0x716f62,0x635c57,0x4c5f5e];
function endWall(b,r,d,row){
 const w=r.w,sea=water[r.index],p=r.frame(d).point,stone=r.index?0x824636:0x897e69;
 // The jambs meet the concrete portal. No solid polygons span its opening.
 escarpment(b,r,d,cell(r,d)==='bore'?-1:1,true);
 const lip=w+.63;
 const left=p(-lip,7.55),right=p(lip,7.55);
 const lower=[...row.slice(0,8),left,right,...row.slice(11)];
 closeFace(b,lower.slice(0,9),sea,stone);
 closeFace(b,lower.slice(9),sea,stone);
 b.tri(row[7],row[8],left,stone,18);
 b.tri(left,row[8],row[9],stone,18);
 b.tri(left,row[9],right,stone,18);
 b.tri(right,row[9],row[10],stone,18);
 b.tri(right,row[10],row[11],stone,18);
 // Below the road only.
 closeFace(b,[p(-lip,-.05),p(lip,-.05)],sea,stone);
}
export function mountain(b,r,d){
 if(r.index===2)return;
 const tube=r.tubes.find(([a,z])=>a<d+2&&z>d+2);
 const a=boreSection(r,d,tube),c=boreSection(r,d+4,tube);
 strip(b,a,c,r.index?maple:chalk,d);
 if(cell(r,d-4)!=='bore')endWall(b,r,d,a);
 if(cell(r,d+4)!=='bore')endWall(b,r,d+4,c);
 const rand=rng(84231+d);
 // Clumps follow individual shelves rather than floating on the road's datum.
 for(const j of [4,6,8,10,12,13]){
  if(rand()<.19)continue;
  const o=add(a[j],[0,-2.54,0]),height=rand(5,12),half=height*.54;
  const u=rand()<.51?.001:.502,v=rand()<.5?.003:.503;
  for(const axis of [[half,0,0],[0,0,half]]){
   const q=add(o,axis),p=add(o,mul(axis,-1)),up=[0,height,0];
   b.face(p,q,add(q,up),add(p,up),tint(0xffffff,rand(.64,1.04)),17,
    [[u,v],[u+.246,v],[u+.246,v+.49],[u,v+.49]]);
  }
 }
 // Stratified chunks hang from the portal shoulders and make the excavated
 // headland read as real rock. The selected anchors are outside the opening,
 // so the route's roof and emergency clearance remain untouched.
 for(const j of [2,3,11,12,13,14]){
  if(rand()<.28)continue;
  const q=a[j],f=r.frame(d),dx=q[0]-f.o[0],dz=q[2]-f.o[2],localX=dx*f.r[0]+dz*f.r[2],x=Math.abs(localX);
  if(x<r.w+2.35)continue;
  const side=localX<0?-1:1,h=rand(.42,1.36),o=add(q,mul(f.r,side*rand(.18,.52)));o[1]-=rand(.18,.62);
  const r0=rand(.31,.82),tip=add(o,[side*rand(.12,.4),-h,rand(-.28,.28)]);
  b.rod(o,tip,r0,r.index?0x76514a:0x6a756b,18,6,r0*.69);
  if(rand()>.44){
   const ledge=add(o,[0,-h*.42,0]),span=rand(.44,.93);
   b.face(add(ledge,[-span,0,-.12]),add(ledge,[span,0,.12]),add(ledge,[span,.09,.12]),add(ledge,[-span,.09,-.12]),tint(r.index?0xa77b62:0x879a8a,.78),18);
  }
 }
}
