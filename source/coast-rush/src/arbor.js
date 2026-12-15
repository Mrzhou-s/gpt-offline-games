// All distances are in metres on a ten-metre specimen. A stable seed keeps
// the same trunk, scaffolds and twig tips through all three levels of detail.
import {MeshData,add,sub,mul,mix,cross,norm,sin,cos,TAU,rng,clamp,tint} from './core.js';
const up=[0,1,0];
const radial=(a,r,h)=>[r*cos(a),h,r*sin(a)];
const basis=n=>norm(cross(n,Math.abs(n[1])>.89?[0,0,1]:up));

function branch(b,points,radii,sides){
 let old,axis,along=0;
 for(let i=0;i<points.length;i++){
  const o=points[i],r=radii[i],row=[];
  const dir=norm(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
  // Parallel transport keeps the bark grain aligned through a bend.
  if(!axis)axis=basis(dir);
  const v=norm(cross(dir,axis));axis=norm(cross(v,dir));
  if(i)along+=Math.hypot(...sub(o,points[i-1]));
  for(let j=0;j<=sides;j++){
   const a=j*TAU/sides,n=add(mul(axis,cos(a)),mul(v,sin(a)));
   const knot=1+.103*cos(a*3+along*.63)+.047*sin(a*5-along*2.13);
   row.push({p:add(o,mul(n,r*knot)),n,uv:[j/sides,along],c:tint(0xffffff,(.65+.35*clamp((o[1]+.24)/1.55))*(.92+.068*sin(3*a)))})
  }
  if(old)for(let j=1;j<=sides;j++){
   const ring=[old[j-1],old[j],row[j],row[j-1]];
   b.face(...ring.map(e=>e.p),ring.map(e=>e.c),0,ring.map(e=>e.uv),ring.map(e=>e.n))
  }
  old=row
 }
}

// A spray grows out from the stem at the bottom of its atlas cell. Three
// gently bent sections keep the silhouette open and let light reach the
// branch interior. The endpoint stays inside the original card envelope.
function spray(b,origin,a,pitch,roll,len,width,tile,shade){
 const along=radial(a,cos(pitch),sin(pitch)),side=radial(a+TAU/4,1,0);
 const right=add(mul(side,cos(roll)),mul(cross(side,along),sin(roll)));
 const c=tint(0xffffff,shade),root=mul(c,.74);
 const lo=(tile+.008)/4,hi=(tile+.992)/4;
 const center=[
  add(origin,mul(along,-.075*len)),
  add(add(origin,mul(along,.34*len)),mul(right,.085*width*sin(roll))),
  add(add(origin,mul(along,.71*len)),mul(right,-.052*width*cos(roll))),
  add(origin,mul(along,len))
 ];
 const half=[.36,.98,.67,.13].map(v=>mul(right,width*v));
 for(let i=0;i<3;i++){
  const p0=sub(center[i],half[i]),p1=add(center[i],half[i]);
  const p2=add(center[i+1],half[i+1]),p3=sub(center[i+1],half[i+1]);
  const n0=norm(add(radial(a,.68,.64),mul(right,.43*sin(roll)+.08*i)));
  const n1=norm(add(n0,mul(along,.19+.09*i)));
  const v0=.007+i*.162,v1=v0+.162;
  b.face(p0,p1,p2,p3,[root,c,c,c],1,
   [[lo,v0],[hi,v0],[hi,v1],[lo,v1]],
   [n0,n0,n1,norm(sub(n1,mul(right,.21)))]);
 }
}
// Folded leaves and cupped five-petal flowers. Store the attachment
// position in the otherwise unused g,b,u channels. The vertex shader
// unfolds each rim from its own stem over the approach to the tree.
function branchlet(b,wood,start,elbow,end,dir,side,width,tone,kind,seed){
 const rand=rng(seed),flower=kind===2;
 branch(wood,[start,elbow,end],[.023,.012,.002],3);
 const count=flower?9:kind===1?10:13;
 for(let i=0;i<count;i++){
  const u=.09+.91*(i+rand(.24,1))/count,t=i*2.39996+rand(-.4,.4);
  const pivot=u<.55?mix(start,elbow,u/.55):mix(elbow,end,(u-.55)/.45);
  const offset=add(mul(side,cos(t)),[0,sin(t)*.79,0]);
  const reach=(.28+.54*sin(u*3.14159))*width*rand(.72,1.05);
  const base=add(pivot,mul(offset,reach));
  const aim=norm(add(add(mul(dir,.43),offset),[0,rand(-.32,.51),0]));
  const w=mul(basis(offset),.012),rib=add(pivot,mul(norm(cross(w,offset)),.011));
  wood.tri(add(pivot,w),rib,base,0x896048);wood.tri(rib,sub(pivot,w),base,0x684335);
  const value=tone*rand(.81,1.18)*(.85+.2*u+.12*sin(t));
  const x=basis(aim),y=cross(aim,x);
  function vertex(p,n,lum){
   const k=b.p.length/3;
   b.p.push(...p);b.n.push(...n);b.c.push(lum*value,base[0],base[1],1);b.u.push(base[2],0);
   return k
  }
  if(flower){
   const r=rand(.155,.262)*width,center=vertex(base,aim,.46);
   for(let j=0;j<15;j++){
    const theta=t+j*TAU/15,rad=add(mul(x,cos(theta)),mul(y,sin(theta)));
    const rim=add(mul(rad,j%3?1:.62),mul(aim,j%3?.41+.13*cos(theta):.19));
    vertex(add(base,mul(rim,r)),norm(sub(aim,mul(rad,.46))),j%3?1.19:.91);
    b.i.push(center,center+1+j,center+1+(j+1)%15)
   }
  }else{
   const l=width*rand(.43,.77),axial=norm(add(aim,mul(dir,.26)));
   const n=norm(cross(x,axial)),lobes=kind===1?5:2;
   const mid=vertex(add(base,add(mul(axial,.41*l),[0,.12*l,0])),n,1.13);
   vertex(base,n,.48);
   for(let j=1;j<2*lobes;j++){
    const f=(j-lobes)/lobes,rad=(j%2||lobes===2?1:.61);
    const p=add(mul(axial,(1-.78*Math.abs(f))*rad),mul(x,f*(kind===1?.82:.76)*rad));
    vertex(add(base,mul(p,l)),norm(add(n,mul(x,f))),.94+.19*rad)
   }
   for(let j=0;j<lobes*2;j++)b.i.push(mid,mid+1+j,mid+1+(j+1)%(lobes*2))
  }
 }
}
// Concave, tilted growth along each shoot. Nearby and middle levels share
// the hull, normals and root shading. No camera-facing quads in either.
function frond(b,start,tip,dir,side,width,tone,seed,lod,coarse){
 const far=lod===4;
 const rand=rng(seed),mid=mix(start,tip,.52);
 const up=norm(cross(side,dir)),r=width*rand(.62,.88);
 const at=(s,h,f)=>add(mix(start,tip,f),add(mul(side,r*s),mul(up,r*h)));
 const apex=at(rand(-.24,.27),rand(.63,.94),rand(.32,.64));
 const keel=at(rand(-.31,.25),rand(-.92,-.51),rand(.42,.72));
 const rim=far?[start,at(1,rand(-.25,.36),.59),tip,at(-1,rand(-.35,.25),.48)]:
  [start,at(.93,rand(-.25,.36),.32),at(.72,-.32,.72),tip,
   at(-.95,rand(-.35,.25),.7),at(-.65,.25,.23)];
 const first=b.p.length/3;
 for(const p of [apex,keel,...rim]){
  const n=norm(sub(p,mid));
  b.p.push(...p);b.n.push(...n);
  const spine=mix(start,tip,clamp(.5+(p[0]-mid[0])*dir[0]*.5+(p[2]-mid[2])*dir[2]*.5));
  const id=b.p.length/3-first-1;
  const target=lod===3?(coarse?coarse[[0,1,2,3,3,4,5,5][id]]:mid):spine;
  b.c.push(tone*(.94+.17*n[1]+rand(-.17,.19)),target[0],target[1],2);b.u.push(target[2],0)
 }
 for(let i=0;i<rim.length;i++){
  const j=first+2+i,k=first+2+(i+1)%rim.length;
  b.i.push(first,j,k,first+1,k,j)
 }
}
function foliage(b,wood,start,dest,a,scale,seed,lod,kind,outer,keep){
 const rand=rng(seed),cherry=kind===2,maple=kind===1;
 const density=rng(seed*4099)()<(maple?.31:.24)?2:3;
 const count=lod===4?1:density;
 const size=rand(.93,1.1)*scale,light=rand(.91,1.07)*(.83+.24*clamp((dest[1]-3)/4));
 for(let j=0;j<count;j++){
  const side=j%2?1:-1;
  const at=mix(start,dest,j===0?.72:rand(.35,.7));
  const heading=a+side*(j===0?.06:rand(.63,1.38));
  const pitch=(cherry?(outer?-.38:-.11):maple?.08:.34)+
   (j===0?rand(.12,.55):rand(-.46,.28));
  const roll=side*(j===0?rand(.1,.52):rand(.55,1.31));
  const len=size*rand(1.34,1.96);
  const width=size*rand(.68,1.02);
  const tile=Math.floor(rand(0,4)),tone=light*rand(.91,1.09);
  if(lod===1){spray(b,at,heading,pitch,roll,len*1.08,width*1.22,tile,tone);continue}
  const dir=radial(heading,cos(pitch),sin(pitch)),axis=radial(heading+TAU/4,1,0);
  const end=add(at,add(mul(dir,len),[0,cherry?-.17:.16,0]));
  const elbow=add(mix(at,end,.55),[0,.18,0]);
  const id=seed*71+13*j;
  const across=norm(add(axis,[0,sin(roll)*.52,0]));
  let coarse;
  if(lod===3&&keep&&!j){
   const tmp=new MeshData(),base=mix(start,dest,.28);
   frond(tmp,base,end,dir,across,width*2.06,tone,id,4);
   coarse=Array.from({length:6},(_,k)=>tmp.p.slice(k*3,k*3+3))
  }
  frond(b,lod===4?mix(start,dest,.28):at,end,dir,across,width*(lod===4?2.06:1.29),tone,id,lod,coarse);
  if(!lod)branchlet(b,wood,at,elbow,end,dir,axis,width,tone,kind,id)
 }
}

// The projection baker uses this same deterministic geometry for far trees.
export const cardBounds=[-7.5,7.5,-2.1,11.9];
function crossCards(){
 const b=new MeshData(),[x0,x1,y0,y1]=cardBounds;
 for(let i=0;i<2;i++){
  const at=(x,y)=>i?[0,y,x]:[x,y,0];
  b.face(at(x0,y0),at(x1,y0),at(x1,y1),at(x0,y1),0xffffff,2,
   [[i,0],[i+1,0],[i+1,1],[i,1]])
 }
 return b.pack()
}
export function crown(variant,lod,kind=0){
 if(lod===2)return [null,crossCards()];
 const wood=new MeshData(),leaves=new MeshData(),rand=rng(31419+variant*7191+kind*251);
 const cherry=kind===2,maple=kind===1,lean=rand(0,TAU);
 const split=cherry?rand(1.59,2.03):maple?rand(2.1,2.57):rand(2.55,3.28);
 const spread=[1.04,.91,1.09,.97,1.02,.94][variant]*(cherry?1.17:maple?1:.94);
 const at=(t,r,h)=>radial(lean+t,r,h);
 const base=[0,cardBounds[2],0],foot=[0,.19,0],fork=at(.07,rand(.31,.54),split);
 const shoulder=mix(at(-.45,.2,split*.59),fork,.47);
 const leader=add(fork,at(-1.3,.29,1.32));
 const top=add(leader,at(1.3,.46,cherry?1.45:2.02));
 if(lod)branch(wood,[base,foot,fork,leader,top],[.5,.41,.245,.16,.071],lod===4?3:4);
 else{
  branch(wood,[base,foot,at(.26,.09,.69),at(-.46,.21,split*.61),shoulder,fork,leader,top],
    [.56,.48,.346,.308,.275,.239,.159,.064],8);
  for(let i=0;i<5;i++){
   const a=lean+i*1.25664;
   branch(wood,[[0,.73,0],radial(a,.41,.24),radial(a+.22,1.09,-.36)],[.195,.15,.025],4)
  }
 }
 const arms=cherry?11:maple?10:9;
 for(let i=0;i<arms;i++){
  const high=i>=arms-3,t=i/(arms-1);
  const a=lean+i*2.39996+rand(-.38,.32),bias=1+(cherry?.072:.17)*cos(a-lean);
  const len=(high?rand(.75,1.96):rand(2.18,3.26))*spread*bias;
  const mapleLayer=3.41+3.57*t+rand(-.28,.25)+.18*sin(i*2.7+lean);
  const h=high?(cherry?rand(5.74,6.82):maple?rand(6.38,7.74):rand(6.61,8.05)):
    cherry?rand(3.68,4.78)+t*.84:maple?mapleLayer:rand(4.12,6.3);
  const root=high?mix(leader,top,(i-arms+3)*.41):i<2?mix(shoulder,fork,.37+i*.52):mix(fork,leader,(i-2)*.22);
  const tip=add(fork,radial(a,len,h-split));
  const elbow=add(mix(root,tip,.49),radial(a+1.67,rand(-.44,.42),cherry?.56:rand(-.18,.5)));
  const bend=add(mix(elbow,tip,.54),radial(a-1.54,rand(-.31,.31),rand(-.19,.28)));
  const radius=high?.112:rand(.123,.168);
  if(lod===4){
   const axis=norm(sub(tip,root)),left=basis(axis),right=cross(axis,left);
   const foot=t=>add(root,add(mul(left,radius*cos(t)),mul(right,radius*sin(t))));
   for(let j=0;j<3;j++)wood.tri(foot(j*TAU/3),foot((j+1)*TAU/3),tip,0xd9c7ad)
  }else if(lod)branch(wood,[root,elbow,tip],[radius,.086,.026],3);
  else branch(wood,[root,elbow,bend,tip],[radius,radius*.73,.057,.021],4);
  for(let j=0;j<3;j++){
   const heading=a+(j-1)*1.27+rand(-.42,.41);
   const start=j===0?elbow:j===1?tip:bend;
   const reach=rand(.67,1.34);
   const rise=cherry?(high?rand(-.02,.68):rand(-.39,.36)):maple?rand(.1,.62):rand(.28,1.08);
   const dest=add(j===0?bend:tip,radial(heading,reach,rise));
   const joint=add(mix(start,dest,.51),radial(heading+.98,.15,cherry?.27:.11));
   if(!lod)branch(wood,[start,joint,dest],[j===0?.056:.038,.026,.006],3);
   else if(lod!==4&&j===0)branch(wood,[start,dest],[.051,.009],3);
   else if(lod===3)branch(wood,[start,dest],[.037,.009],3);
   const size=rand(.78,1.17),seed=9011+variant*1379+i*37+j;
   const keep=j===1||j===0&&i%2===0;
   if(lod!==4||keep)foliage(leaves,wood,start,dest,heading,size,seed,lod,kind,!high,keep)
  }
 }
 return [wood.pack(),leaves.pack()]
}
