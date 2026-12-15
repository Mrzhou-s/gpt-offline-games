import {endNode} from './crossing.js';
import {palmStem,meadow} from '../saplings.js';
import {rng,add,mul,cos,sin,PI,TAU,tint,mix,blend} from '../core.js';
import {spots,TILE,climate,nodes,nearby,closest,sample} from './atlas.js';
import {elevation,surface,basin,groundHeight,roadPoint,roadSection,junction,guard} from './trip.js';
import {specimen} from '../grove.js';
import {flora} from '../grass.js';
import {villas} from '../verge.js';
import {cactus,pine,rock} from '../reserve.js';
import {planner,reliefAt} from './sites.js';
import {teaRow} from './tea.js';

export function frame(x,z,a=0,y=elevation(x,z)){
 const r=[cos(a),0,sin(a)],f=[sin(a),0,-cos(a)];
 return {x,y,z,r,f,a,o:[x,y,z],point:(u=0,h=0,v=0)=>[x+u*r[0]+v*f[0],y+h,z+u*r[2]+v*f[2]]}
}
function localStyle(x,z,rand){
 const {ids,weights}=climate(x,z);
 let f=rand();
 for(let i=0;i<4;i++){f-=weights[i];if(f<=0)return ids[i]}
 return ids[3]
}
function shorePebble(x,z,rand,offer){
 const n=closest(x,z),s=surface(x,z);
 if(s.lake<.018||s.lake>.52||s.gap<4.8||groundHeight(x,z)<-.4)return;
 const r=rand(.26,.74),o=[x,Math.max(-.26,groundHeight(x,z))+.06,z],h=rand(.12,.46);
 const seed=rand(1,1e8);
 offer([x,z,1.61*r,0,0,o[1]-.36,o[1]+h],r*1.72,rand(),b=>{
  const detail=rng(seed);
  rock(b,o,r,h,7,detail);
  if(detail()>.42){
   const axis=[cos(detail(0,TAU))*r*1.9,0,sin(detail(0,TAU))*r*1.9];
   softPatch(b,[x,groundHeight(x,z)-.04,z],axis,detail(.55,1.24),n?.edge.w>6?4:3,detail(.72,1.08))
  }
 })
}
export function tree(b,p,h,id,rand,gap){
 const loc=frame(p[0],p[2],0,p[1]);
 if(id===2)pine(b,p,h,rand);
 else if(id===6)cactus(b,p,h*.245,rand);
 else if(id===3){
  for(let j=-1;j<=1;j++){
   const o=loc.point(j*.64,0,rand(-.6,.6));
   o[1]=groundHeight(o[0],o[2])-.35;
   const q=add(o,[rand(-.5,.5),h*rand(.78,1.21),rand(-.7,.7)]);
   b.rod(o,q,.106,0x7f9451,40,5,.062);
   // The narrow bamboo nodes are shaded procedurally on the culm (tag 40).
   const a=j*2.4+o[0]*.43;
   const root=mix(o,q,.77);
   root[1]=o[1];
   (b.garden??=[]).push(...root,(q[1]-o[1])*.1,a,7,.98+.063*sin(a))
  }
 }else if(id===0){
  // Leave vertical clearance for the lowest wind-bent frond on the verge.
  h=Math.max(9.4,h);
  palmStem(b,p,h,rand(-1.3,1.3),.93,p[0]*291+p[2]*719);

 }else{
  specimen(b,p,h,id===4?2:id===7?1:0,gap);

 }
}
export function crystal(b,o,h,r,rand){
 const tip=add(o,[rand(-r,r),h,rand(-r,r)]);
 for(let j=0;j<6;j++){
  const p=a=>add(o,[r*cos(a),0,r*sin(a)]),a=p(j*PI/3),q=p((j+1)*PI/3);
  const top=p=>add(p,[0,h*.64,0]);
  const bottom=p=>[p[0],Math.min(p[1],groundHeight(p[0],p[2])-.39),p[2]];
  b.face(bottom(a),bottom(q),top(q),top(a),[0x205877,0x2572a3,0x509ea5][j%3],35);
  b.tri(top(a),top(q),tip,tint(0x72e4db,rand(.48,.96)),35);
  if(j%2)b.rod(top(a),tip,.036,0x3cfaed,15,3)
 }
}
export function lantern(b,p,yaw,deck=false){
 const f=frame(p[0],p[2],yaw,p[1]),a=(x,y,z)=>f.point(x,y,z);
 const stone=deck?0x58636a:0x82766c,iron=0x432827,lacquer=0x69352f;
 b.box(a(0,-.10,0),.74,.48,.74,stone,20);
 b.box(a(0,.175,0),.54,.15,.54,stone,20);
 b.rod(a(0,.13,0),a(0,.82,0),.155,iron,20,7,.093);
 b.rod(a(0,.49,0),a(0,4.35,0),.11,lacquer,20,7,.074);
 b.box(a(0,3.31,0),.62,.13,.62,iron,20);
 b.rod(a(0,3.36,0),a(0,4.21,0),.31,0xffb648,15,4,.43);
 for(let k=0;k<4;k++){
  const t=(k+.5)*PI/2;
  b.rod(a(.28*cos(t),3.36,.28*sin(t)),a(.415*cos(t),4.22,.415*sin(t)),.024,iron,20,4)
 }
 b.rod(a(0,4.20,0),a(0,4.41,0),.54,0x582e2e,20,4,.28);
 b.rod(a(0,4.41,0),a(0,4.51,0),.10,iron,20,5,.037)
}

// A level stone terrace supports the full facade, even on cells steeper
// than the villa's built-in cellar. Expose a narrow coping around the wall.
export function house(b,shape,k){
 const [x,z,w,l]=shape,{low,high}=reliefAt(shape);
 const deck=Math.max(.46,high+.15),foot=low-.45;
 b.box([x,(foot+deck)/2,z],2*w-.28,deck-foot,2*l-.28,0x817a71,47);
 b.box([x,deck,z],2*w,.26,2*l,0xada289,20);
 villas(b,frame(x,z,0,deck-4),0,k);
 shape[5]=foot;shape[6]=deck+22
}

// A proposal reserves crown/awning clearance in addition to its solid base.
// A separate seed per road station avoids moving the trees when flowers change.
function candidates(i,j){
 const sites=[],patches=[],guards=[],X=i*TILE,Z=j*TILE;
 const offer=(shape,space,rank,draw)=>{
  const [x,z]=shape;
  sites.push({x,z,shape,space,rank,draw})
 };
 function plant(x,z,id,rand,gap,road){
  const h=rand([4,7].includes(id)?8.6:6.8,road?13.7:17),seed=rand(1,1e8);
  const radius=id===3?1.18:id===0?.48:id===6?.91:id===2?Math.max(1.3,h*.197):.44+.052*h;
  const space=id===3?1.95:id===6?1.3:id===2?3.2:Math.max(3.28,h*.38);
  if(road&&gap<closest(x,z).edge.w+1.06+radius)return;
  const o=[x,groundHeight(x,z)-(id===0?.36:.105),z];
  offer([x,z,radius,0,0,o[1]-.36,o[1]+h],space,(road?4:1)+rand(),b=>tree(b,o,h,id,rng(seed),gap))
 }
 function fence(a,b){
  const shape=guard(a,b);
  if(shape)guards.push(shape)
 }
 for(const node of nodes){
  if(node.x<X||node.z<Z||node.x>=X+TILE||node.z>=Z+TILE)continue;
  for(const curve of junction(node).corners)for(let n=1;n<curve.length;n++)fence(curve[n-1],curve[n])
 }
 for(const {p,q,edge,i:n} of nearby(X,Z)){
  if(p.x<X||p.z<Z||p.x>=X+TILE||p.z>=Z+TILE||endNode(edge,n))continue;
  const start=roadSection(p,edge),end=roadSection(q,edge);
  for(const side of ['left','right'])fence(start[side],end[side]);
  if(n%7===2&&Math.min(p.d,edge.length-q.d)>24&&[4,7].includes(climate(p.x,p.z).id)){
   const section=roadSection(p,edge);
   for(const k of [-1,1]){
    const a=k<0?section.left:section.right;
    if(a.span<=.06)continue;
    const o=roadPoint(p,k*(edge.w+1.69)),nearest=closest(o[0],o[2]);
    if(!nearest||nearest.gap<=nearest.edge.w+1.4)continue;
    o[1]=a.curb[1]-.038;
    offer([o[0],o[2],.37,.37,0,o[1]-.34,o[1]+4.51],3.46,10+edge.id*.001+n*.000001,b=>{
     b.box(mix(a.curb,o,.42),[cos(p.yaw)*2.22,0,sin(p.yaw)*2.22],.30,[sin(p.yaw)*1.18,0,-cos(p.yaw)*1.18],0x716e69,20);
     b.rod(add(a.skirt,[0,.15,0]),add(o,[0,-.105,0]),.159,0x66666b,20,5);
     lantern(b,o,p.yaw,true)
    })
   }
  }
  if(Math.min(p.d,edge.length-p.d)<25||basin(p.x,p.z)>.09)continue;
  const seed=58173+edge.id*221137+n*3119,rand=rng(seed),id=localStyle(p.x,p.z,rand);
  if(id===0&&n%17===3){
   for(let m=0;m<7;m++){
    const [u,,v]=roadPoint(p,(n%2?1:-1)*(edge.w+rand(5.5,11.8))),r=rand(.28,1.13);
    const x=u+sin(p.yaw)*rand(-3.1,4.25),z=v-cos(p.yaw)*rand(-3.1,4.25);
    const local=surface(x,z);
    if(local.gap<4.8||local.lake>.14)continue;
    const o=[x,groundHeight(x,z)-.12,z],h=rand(.38,1.12);
    offer([x,z,r*1.56,0,0,o[1]-.23,o[1]+h],r*1.6,rand(),b=>rock(b,o,r,h,7,rng(seed+m)))
   }
  }
  for(const k of [-1,1]){
   const offset=k*(edge.w+rand(2.1,4.4)),o=roadPoint(p,offset);
   const near=closest(o[0],o[2]);
   if(basin(o[0],o[2])>.09||!near||near.gap<near.edge.w+1.85)continue;
   o[1]=groundHeight(o[0],o[2]);
   if([0,1,3,4,7].includes(id))patches.push({p,q,edge,n,id,k,o,offset,seed:seed+k*391});
   const lanternPost=(id===4||id===7)&&n%6===0;
   const pole=(id===5||id===2||id===8)&&n%9===0;
   if((lanternPost||pole)&&near.gap>near.edge.w+2.16){
    const h=lanternPost?4.51:id===5?6:1.93;
    offer([o[0],o[2],lanternPost?.37:.24,lanternPost?.37:0,0,o[1]-.34,o[1]+h+.26],3.48,7+rand(),b=>{
     if(lanternPost)return lantern(b,o,p.yaw);
     const top=add(o,[0,h,0]);
     b.rod(add(o,[0,-.32,0]),top,.095,0x243841);
     b.box(top,.32,.52,.32,id===8?0x12eddb:0xffce87,15)
    })
   }
   const open=spots.some(s=>s.edge===edge&&Math.abs(p.d-s.d)<90&&s.area<=3);
   if(!open&&n%3===0&&![5,6,8].includes(id)&&rand()<.80){
    // Keep a grove between the lanterns and a second staggered row behind.
    const [x,,z]=lanternPost?roadPoint(sample(edge,p.d+7.6),offset+3.65*k):o;
    const v=closest(x,z);
    if(v&&v.gap>v.edge.w+2.04&&basin(x,z)<.075)plant(x,z,id,rand,v.gap,true)
   }
  }
 }
 const rand=rng(981625+i*6173+j*13317);
 for(let k=0;k<54;k++){
  const x=X+rand(0,TILE),z=Z+rand(0,TILE),id=localStyle(x,z,rand),s=surface(x,z);
  if(s.gap<11||s.lake>.12||spots.some(a=>Math.abs(a.x-x)<87&&Math.abs(a.z-z)<103))continue;
  const v=rand(),seed=rand(1,1e8),o=[x,groundHeight(x,z)-.28,z];
  if(id===6&&v<.22&&s.gap>25){
   const w=rand(6,13),h=rand(9,48);
   offer([x,z,w*1.65,0,0,o[1]-4,o[1]+h],w*1.69,3+rand(),b=>rock(b,o,w,h,9,rng(seed)))
  }else if(id===5&&v<.54&&s.gap>26){
   const h=rand(16,108),color=rand()<.5?0xff5287:0x49eaff;
   const shape=[x,z,7.12,8.05,0];
   offer(shape,10.82,3+rand(),b=>{
    const {low,high}=reliefAt(shape),bottom=low-.47,top=high+h;
    b.box([x,(bottom+top)/2,z],14,top-bottom,16,0x173152,37);
    b.box([x,top+.23,z],14.24,.58,16.1,color,15);
    shape[5]=bottom;shape[6]=top+.52
   })
  }else if(id===8&&v<.21){
   const h=rand(2,14);
   offer([x,z,2.42,0,0,o[1],o[1]+h],2.53,2+rand(),b=>crystal(b,o,h,2.13,rng(seed)))
  }else if(v<[.54,.25,.93,.77,.74,0,.54,.91,0][id]){
   plant(x,z,id,rand,Infinity,false)
  }else if((id===0||id===1||id===3)&&v>.968&&s.gap>18){
   const shape=[x,z,6.07,7.94,0];
   offer(shape,10.16,3+rand(),b=>house(b,shape,k))
  }
 }
 const shore=rng(18427+i*913+j*1771);
 for(let k=0;k<16;k++){
  const x=i*TILE+shore(0,TILE),z=j*TILE+shore(0,TILE),lake=basin(x,z);
  if(lake>.018&&lake<.52)shorePebble(x,z,shore,offer)
 }
 return {sites,patches,guards}
}
const plan=planner(candidates);

// Put every flower vertex on the same slope as its roots. The height
// attribute allows the renderer to bend it below the moving chassis.
function softPatch(b,o,axis,h,type,shade){
 const start=b.i.length,vertex=b.p.length/3;
 flora(b,o,axis,h,type,shade);
 for(let i=vertex;i<b.p.length/3;i++){
  const above=b.p[i*3+1]-o[1]-.045;
  b.p[i*3+1]=groundHeight(b.p[3*i],b.p[3*i+2])+above;
  b.u[2*i]=1;b.u[2*i+1]=above;b.c[4*i+3]=46
 }
 const fine=b.fine??=[];
 for(let i=start;i<b.i.length;i++)fine.push(b.i[i]);
 b.i.length=start
}
// Irregular fans outside the gravel, with individually rooted blades.
// Only the near index range draws these. No alpha masks or extra meshes.
function grassMargin(b,p,q,edge,i){
 const rand=rng(738913+edge.id*31211+i*17);
 const id=climate(p.x,p.z).id;
 if(![0,1,3,4,7].includes(id))return;
 const fine=b.fine??=[],start=b.i.length;
 for(const sign of [-1,1])for(let j=0;j<3;j++){
  const d=rand(),offset=sign*(edge.w+rand(2.9,7.9));
  const x=p.x+(q.x-p.x)*d+cos(p.yaw)*offset;
  const z=p.z+(q.z-p.z)*d+sin(p.yaw)*offset;
  if(basin(x,z)>.031||groundHeight(x,z)<1.2)continue;
  const near=closest(x,z);
  if(near&&near.gap<near.edge.w+2.78)continue;
  const leaf=id===7?blend(0x773520,0xd99e4a,rand()):blend(0x427038,0xa4b638,rand());
  const size=rand(.13,.28);
  for(let k=0;k<3;k++){
   const a=x+rand(-.47,.47),c=z+rand(-.46,.46);
   const root=(X,Z,y)=>[X,groundHeight(X,Z)+y,Z];
   for(let m=0;m<5;m++){
    const yaw=m*2.4+rand(-.41,.41),u=cos(yaw),v=sin(yaw);
    const h=size*rand(.54,1.17),lean=h*rand(.26,.93),r=h*.093;
    const X=a+.053*u,Z=c+.053*v;
    b.face(root(X-r*v,Z+r*u,-.041),root(X+r*v,Z-r*u,-.041),
     root(X+lean*u+.059,Z+lean*v,h),null,[tint(leaf,.42),tint(leaf,.65),tint(leaf,1.39)],46,
     [[-1,-.041],[-1,-.041],[-1,h]],[.37*u,.91,.37*v])
   }
  }
 }
 for(let k=start;k<b.i.length;k++)fine.push(b.i[k]);
 b.i.length=start
}
export function plantings(b,i,j,solid,reserved){
 const {visible,clear,patches,guards}=plan(i,j,reserved);
 solid.push(...guards);
 for(const site of visible){site.draw(b);solid.push(site.shape)}
 const X=i*TILE,Z=j*TILE;
 for(const {p,q,edge,i:n} of nearby(X,Z)){
  if(p.x>=X&&p.x<X+TILE&&p.z>=Z&&p.z<Z+TILE)grassMargin(b,p,q,edge,n)
 }
 const room=(x,z,r)=>{
  if(!clear(x,z,r)||basin(x,z)>.085)return false;
  const near=closest(x,z);
  return !near||near.gap>near.edge.w+r+1.2
 };
 for(const {p,q,edge,n,id,k,o,offset,seed} of patches){
  const rand=rng(seed),axis=[sin(p.yaw)*4.86,0,-cos(p.yaw)*4.86];
  if(id===3&&Math.min(p.d,edge.length-p.d)>48)teaRow(b,p,q,edge,n,k,room);
  const type=id===0?6:id===1?4+(n%23<6?1:0):id===7?7:5;
  const petals=id===0?1:id===1?3:id===3?5:id===4?2:4;
  for(let j=0;j<=(id===1?3:0);j++){
   const r=j?roadPoint(p,offset+k*j*2.22):o;
   if(j&&!room(r[0],r[2],.9))continue;
   if(clear(r[0],r[2],2.15))softPatch(b,r,axis,rand(1.1,1.87),j?4:type,rand(.72,1.09));
   if(j&&sin(n*.69+(j-1)*.8+k)+.41*cos(j-1+n*1.53)<-.51)continue;
   for(let m=-1;m<=1;m++){
    const pos=add(r,mul(axis,(j?.31:.28)*m)),size=1.22+.29*sin(n+m+1.54*k+j);
    if(!clear(pos[0],pos[2],size*.76+.10))continue;
    pos[1]=groundHeight(pos[0],pos[2])-.06;
    meadow(b,pos,petals,size,seed+j*7+m)
   }
  }
 }
}
