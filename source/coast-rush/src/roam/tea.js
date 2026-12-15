import {add,blend,cos,cross,lerp,mix,norm,rng,sin,sub,tint} from '../core.js';
import {groundHeight} from './trip.js';

const teaTag=38;
const profiles=[0,.09,.31,.51,.74,.91,1];
const crown=[-.98,-.69,0,.69,.98];
const height=[0,.74,1,.76,0];
const silhouette=[.59,.89,1,.94,1,.85,.53];

function foldedLeaf(b,origin,a,length,shade){
 const tip=add(origin,[cos(a)*length,.14,sin(a)*length]);
 const mid=add(origin,[cos(a)*length*.48,.117,sin(a)*length*.48]);
 const raised=add(mid,[0,.042,0]),side=[-sin(a)*length*.24,0,cos(a)*length*.24];
 const left=add(mid,side),right=sub(mid,side);
 const base=tint(shade,.73),edge=tint(shade,.92),light=tint(shade,1.14);
 const points=[origin,raised,left,right,tip],uv=points.map(([x,y,z])=>[1,y-groundHeight(x,z)]);
 function tri(i,j,k,color){
  b.face(points[i],points[j],points[k],null,color,teaTag,[uv[i],uv[j],uv[k]])
 }
 tri(0,1,2,[base,light,edge]);
 tri(0,3,1,[base,shade,light]);
 tri(1,4,2,[light,shade,edge]);
 tri(1,3,4,[light,edge,shade]);
}

// Treat each road segment as one group of trimmed tea bushes. Tapered ends
// leave room to walk across the rows, and exposed soil separates the furrows.
export function teaRow(b,p,q,edge,n,k,clear){
 const phase=edge.id*1.77+k*.62;
 const density=cos(p.d*.039+phase)+.18*cos(p.d*.092-phase);
 if(density<-.64||(n+edge.id*3+(k<0?4:0))%13===0)return;
 const turn=Math.atan2(sin(q.yaw-p.yaw),cos(q.yaw-p.yaw));
 const rows=density>.17?3:2;
 for(let row=0;row<rows;row++){
  const random=rng(edge.id*17927+n*911+row*337+k*409);
  const start=random(-.085,-.038),end=random(1.035,1.078);
  const width=random(.69,.81),lift=random(.64,.82);
  const sections=profiles.map((at,i)=>{
   const u=lerp(start,end,at),d=lerp(p.d,q.d,u);
   const yaw=p.yaw+turn*u;
   const bend=.47*sin(d*.068+phase)+.26*sin(d*.123+row*.65+phase);
   const outward=k*(edge.w+6.25+row*2.09+bend);
   const rx=cos(yaw),rz=sin(yaw);
   return {x:lerp(p.x,q.x,u)+rx*outward,z:lerp(p.z,q.z,u)+rz*outward,rx,rz,
    w:width*silhouette[i]*random(.9,1.11),h:lift*random(.90,1.10)*(i===1||i===5?.77:1)};
  });
  if(sections.some(({x,z,w})=>!clear(x,z,w+.22)))continue;

  const root=blend(0x213c30,0x344b24,random(.1,.9));
  const leaf=blend(0x326333,0x548d2e,random(.05,.96));
  const rim=blend(0x669b34,0x99b638,random(.14,.85));
  const strip=sections.map(({x,z,rx,rz,w,h},i)=>crown.map((s,j)=>{
   const a=x+rx*s*w,c=z+rz*s*w;
   const above=i===0||i===profiles.length-1||j===0||j===crown.length-1
    ?-.085:height[j]*h*random(.90,1.09);
   const v=[a,groundHeight(a,c)+above,c],color=tint(above<0?root:j===2?rim:leaf,random(.94,1.08));
   return {v,color,uv:[0,above]};
  }));
  const normals=strip.map((ring,i)=>ring.map((_,j)=>{
   const across=sub(ring[Math.min(j+1,crown.length-1)].v,ring[Math.max(0,j-1)].v);
   const forward=sub(strip[Math.min(i+1,profiles.length-1)][j].v,strip[Math.max(0,i-1)][j].v);
   return norm(cross(across,forward));
  }));
  // Adjacent triangles share their normals and vertices, so the extra
  // cross sections don't multiply the vertex processing cost.
  const first=b.p.length/3;
  for(let i=0;i<strip.length;i++)for(let j=0;j<crown.length;j++){
   const v=strip[i][j];
   b.p.push(...v.v);b.n.push(...normals[i][j]);b.c.push(...v.color,teaTag);b.u.push(...v.uv);
   if(!i||!j)continue;
   const d=first+i*crown.length+j,a=d-crown.length-1;
   b.i.push(a,a+1,d,d,d-1,a)
  }
  const startIndex=b.i.length;
  for(let j=0;j<8;j++){
   const i=1+(j>>1),a=random(0,6.283),across=j%2?2:1;
   const u=random(.06,.87),v=random(.05,.93);
   const onRow=k=>mix(strip[k][across].v,strip[k][across+1].v,v);
   const origin=add(mix(onRow(i),onRow(i+1),u),[0,-.037,0]);
   const fresh=blend(0x589724,0xb2cf52,random(.08,.97));
   foldedLeaf(b,origin,a,random(.13,.24),fresh);
   foldedLeaf(b,add(origin,[0,.033,0]),a+random(1.99,2.82),random(.11,.22),tint(fresh,.93))
  }
  const fine=b.fine??=[];
  for(let i=startIndex;i<b.i.length;i++)fine.push(b.i[i]);
  b.i.length=startIndex;
 }
}
