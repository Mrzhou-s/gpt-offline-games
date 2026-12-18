// Use the actual signal calculation. Geometry projection itself is checked by finish.cjs.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const grab=name=>fs.readFileSync('src/tides/'+name+'.js','utf8');
const src=grab('angler'),dist=grab('chart').match(/const seaDist=.+?;/)[0];
const rule=src.slice(src.indexOf('  function scentRadius'),src.indexOf('  function swimFins'));
assert(rule.includes('function readWater'));
const read=new Function('fins','point','power','night','light','shoalBait','sonar','relaxed','fed',`
"use strict";
const W=1366,H=768,abs=Math.abs,species=[0,1,2,3].map(tier=>({tier}));
const kit={lure:1,float:()=>1},sea={baited:fed,chum:1};
const unproject=([x,y])=>({x:x*20,z:y*20});
const project=({x,z})=>[Math.min(.92,x/20)*W,z/20*H];
${dist}
${rule}
return readWater(point);`);
const pod=Object.freeze([
 {x:8.5,z:7.3,id:0,lit:1},{x:9.6,z:7.5,id:3,lit:2},
 {x:10.7,z:9.2,id:2,lit:1},{x:12,z:9.5,id:1,lit:2}
].map(f=>Object.freeze({...f,origin:f.z})));
let count=0,clear=0,gold=0,red=0,mixed=0;
for(const night of [false,true])for(const light of [1,2])for(const bait of [0,1,2])
for(const power of [.48,.49,.72,.73])for(const sonar of [0,4])
for(const [fed,relaxed] of [[false,false],[true,false],[false,true]]){
 const soft=power>=.49&&power<=.72;
 for(let u=0;u<28;u++)for(let v=0;v<20;v++){
  const pt=[.351+u*.013,.301+v*.017];
  const close=[],tempt=[];
  for(const f of pod){
   const d=Math.hypot(pt[0]*20-f.x,pt[1]*20-f.z);
   const r=(1.71-.168*f.id+.156*sonar)*[1,1.15,1.25][bait]*(fed?1.7:1)*(relaxed?1.49:1)*(soft?1.22:1);
   if(d<(soft?.15:.455+.052*f.id))close.push({f,d});
   else if((!night||light===f.lit)&&d<r)tempt.push({f,d});
  }
  const cue=read(pod,pt,power,night,light,bait,sonar,relaxed,fed);
  const best=(close.length?close:tempt).sort((a,b)=>a.d-b.d)[0];
  assert.equal(cue?.signal||0,close.length?-1:tempt.length?1:0);
  assert.equal(cue?.f,best?.f);
  if(close.length&&tempt.length)mixed++;
  if(close.length)red++;else if(tempt.length)gold++;else clear++;
  count++;
 }
}
assert(mixed>0&&clear>0&&gold>0&&red>0);
assert.equal(read([{...pod[0],x:19.78,z:8}],[.99,.4],.49,false,1,1,0,false,false),null);
console.log('OK moving target cue, nearest qualified fish, splash priority, lamp and reach',{count,clear,gold,red,mixed});
