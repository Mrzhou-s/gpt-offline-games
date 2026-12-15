import {add,mul,mix,rng,sin,cos,tint,TAU} from './core.js';

const leaves=[0x345a36,0x4b6935,0x3c6334,0x4e7250,0x569641,0x568e3b,0x4a9135,0x8d8a51];
const blooms=[0,0,0,0,0xe1a1d8,0xffcf3f,0xfff0bf,0xe8b162];

// The offset ridge runs along the blade and gives both sides their own
// surface normal. The root colour darkens the part sitting in the soil.
function blade(b,root,tip,angle,width,color){
 const bend=mix(root,tip,.61);
 const side=[width*.36*-sin(angle),0,width*.36*cos(angle)];
 const a=add(bend,side),c=add(bend,mul(side,-1));
 const ridge=add(bend,[-width*.19*cos(angle),width*.28,-width*.19*sin(angle)]);
 const dark=tint(color,.52),edge=tint(color,.83),light=tint(color,1.13);
 b.tri(root,a,ridge,[dark,edge,color]);b.tri(root,ridge,c,[dark,color,light]);
 b.tri(ridge,a,tip,[color,edge,light]);b.tri(ridge,tip,c,[color,light,light])
}

function flower(b,o,a,r,tilt,color){
 const c=add(o,[0,r*.21,0]);
 let p;
 for(let i=0;i<=5;i++){
  const angle=a+i*TAU/5,x=cos(angle)*r,z=sin(angle)*r;
  const q=add(o,[x,tilt*x-r*.10,z]);
  if(p)b.tri(c,q,p,[tint(color,.67),tint(color,1.12),tint(color,1.03)]);
  p=q
 }
}

// Elongate the planting along the verge while keeping its reach across the
// road small. The seed leaves each clump stable as its sector streams.
export function flora(b,o,axis,h,i,shade=1){
 const length=Math.hypot(axis[0],axis[2])||1,heading=Math.atan2(axis[2],axis[0]);
 const rand=rng(Math.floor(o[0]*1417+o[2]*913)+i*4897);
 const leaf=leaves[i],flowerColor=blooms[i],strip=Math.min(length,4.9);
 const along=[cos(heading),axis[1]/length,sin(heading)];
 const side=[-along[2],0,along[0]],shift=rand(-.34,.34);
 for(let j=0;j<3;j++){
  const angle=heading+j*2.39996+shift+rand(-.32,.32);
  const root=add(add(o,mul(along,(j-1)*strip*.25)),mul(side,rand(-.20,.20)));
  root[1]-=.084;
  const reach=rand(.12,.32)*Math.min(strip,2.65);
  const tip=add(root,[cos(angle)*reach,h*rand(.16,.58),sin(angle)*reach]);
  blade(b,root,tip,angle,rand(.13,.31)*Math.min(1.35,strip),tint(leaf,shade*rand(.7,1.18)));
  if(j===1&&flowerColor){
   const u=angle+.91,stem=[cos(u)*reach*.55,h*rand(.54,.87),sin(u)*reach*.55];
   const bud=add(root,stem),k=Math.min(.055,strip*.04);
   b.tri(add(root,[-k*sin(u),0,k*cos(u)]),add(root,[k*sin(u),0,-k*cos(u)]),bud,tint(leaf,shade*.76));
   flower(b,bud,u,h*rand(.063,.103),rand(-.39,.53),tint(flowerColor,shade))
  }
 }
}

export function scrub(b,o,w,h,rand,autumn,dry=false){
 const start=rand(0,TAU),green=dry?0x647742:autumn?0x8d6333:0x537c3f;
 const spring=dry?0xa39956:autumn?0xcc8240:0x80a351;
 for(let j=0;j<4;j++){
  const angle=start+j*2.39996+rand(-.26,.29),x=cos(angle),z=sin(angle);
  const root=add(o,[x*w*.13,-.10,z*w*.13]),spread=w*rand(.56,.89);
  const joint=add(root,[x*spread*.48,h*rand(.27,.54),z*spread*.48]);
  const tip=add(root,[x*spread,h*rand(.60,1.02),z*spread]);
  if(j%2===0)b.rod(root,joint,Math.min(.063,h*.039),dry?0x685439:0x514d32,0,3,Math.min(.03,h*.018));
  const width=w*rand(.26,.43);
  const side=angle+rand(.45,.93)*(j%2===0?1:-1);
  blade(b,joint,tip,angle,width,tint(spring,rand(.79,1.13)));
  blade(b,root,add(joint,[cos(side)*width,h*.14,sin(side)*width]),side,width,tint(green,rand(.74,1.14)))
 }
}

export function vergePebble(b,p,r,phase,color){
 const rim=Array.from({length:5},(_,j)=>{
  const a=phase+j*TAU/5,reach=r*(.84+.18*sin(j*2.46+phase));
  return add(p,[cos(a)*reach,reach*.09,sin(a)*reach])
 });
 const top=add(p,[r*.10*cos(phase),r*.63,r*.12*sin(phase)]);
 for(let j=0;j<rim.length;j++)b.tri(rim[(j+1)%5],rim[j],top,tint(color,.76+j*.075))
}

export function wildflowers(b,route,lo,hi){
 const wild=route.book===2,meadow=wild&&route.index===0,desert=wild&&route.index===1;
 if(route.index===2)return;
 const rand=rng(lo+2817);
 for(let d=lo;d<hi;d+=2){
  for(const k of [-1,1]){
   if(k>0&&!route.index&&!wild)continue;
   const patch=.53+.28*sin(d*.183+k*1.39)+.19*cos(d*.413-k);
   const color=meadow?(sin(d*.078+k*5)>.52?5:4):desert?7:route.index?5:6;
   const count=meadow?(patch>.48?4:2):desert?(patch>.47?1:0):patch>.63?2:1;
   for(let j=0;j<count;j++){
    const at=d+rand(-.83,.91);
    if(route.isBridge(at+.7)||route.isTube(at+.7))continue;
    const f=route.frame(at),offset=rand(1.78,2.92)+j*rand(.87,1.32),x=k*(route.w+offset);
    const y=meadow?.02+Math.max(0,offset-4)*.29:desert?-.16:.09-(offset-.71)*.05;
    const base=f.point(x,y,0),height=rand(.71,1.44)*(meadow?1.04:1);
    flora(b,base,mul(f.f,rand(1.36,2.95)),height,color,rand(.77,1.02));
    if(j===0&&d%12===0){
     const stone=f.point(x+k*.71,y-.06,.63*sin(d));
     vergePebble(b,stone,.153+.067*sin(d+2),d,desert?0xa88454:0x8b8978)
    }
   }
  }
 }
}
