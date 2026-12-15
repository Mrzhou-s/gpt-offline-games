'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const O=require('../orbit/sim'),B=require('../orbit/record'),S=require('../orbit/stages');
const sweep=require('./rescue-audit.json'),solo=require('./rescue-examples.json');
const write=(f,data)=>fs.writeFileSync(path.join(__dirname,f),data,'utf8');
const last=log=>log.frames.at(-1);
const results=[],pairCases=[],rows=[['scene','trigger_s','begin_tick','checked','status','first_cmd','first_ticks','second_cmd','second_ticks','flight_ticks','vxz_m_s','vy_m_s','fuel_pct']];
for(const [i,site] of sweep.scenes.entries()){
 const w=O.buildTerrain(i);let solved=0,count=0,cases=0;
 for(let k=0;k<site.marks.length;k++){
  if(site.marks[k]!=='N')continue;
  const n=k*30,orig=B.fly(w,n),end=last(orig),restart=end.last+O.LOCK;
  assert.equal(end.end,'miss');assert(restart<end.n);
  const g=S.search(w,orig);let part;
  do{part=g.next()}while(!part.done);
  const p=part.value;cases++;count+=p.count;
  if(p.error){rows.push([i+1,n/O.HZ,restart,p.count,'notFound','','','','','','','','']);continue}
  assert.equal(p.begin,restart);assert(p.first<p.len&&p.second!==p.cmd);
  const result=S.replay(w,orig,p),data=B.pack(result);
  const round=B.unpack(w,JSON.parse(JSON.stringify(data))),s=last(round);
  assert.deepEqual(round.frames.slice(0,restart+1),orig.frames.slice(0,restart+1));
  assert.deepEqual(round.commands.slice(0,restart),orig.commands.slice(0,restart));
  assert.equal(round.commands.findIndex((input,t)=>input!==orig.commands[t]),restart);
  assert.equal(s.end,'land');assert.equal(s.on,4);assert(s.hit!==4&&Math.abs(s.vy)<=2&&O.planar(s)<=1.25&&O.tilt(s)<=7);
  assert.equal(s.last,end.last);assert.equal(s.cuts,end.cuts);assert.deepEqual(s,last(result));
  assert.equal(round.commands[restart+p.first],p.second);assert.equal(round.commands[restart+p.first-1],p.cmd);
  assert(round.commands.slice(restart+p.len).every(k=>k===0));
  assert.deepEqual(S.replay(w,orig,p,0),orig);
  assert.deepEqual(S.replay(w,orig,p,p.first),B.simulatePolicy(w,orig,{begin:restart,cmd:p.cmd,len:p.first}));
  const combined=S.solve(w,orig);let ans;do{ans=combined.next()}while(!ans.done);
  assert.deepEqual(B.pack(S.replay(w,orig,ans.value)),data);
  pairCases.push({site:i,trigger:n,begin:restart,cmd:p.cmd,first:p.first,second:p.second,ticks:p.len,candidates:p.count,record:data});solved++;
  rows.push([i+1,n/O.HZ,restart,p.count,'land',p.cmd,p.first,p.second,p.len-p.first,s.n,O.planar(s).toFixed(6),s.vy.toFixed(6),s.fuel.toFixed(6)]);
  console.log(w.m.name,n/O.HZ,S.description(p),s.end,s.fuel.toFixed(3));
 }
 assert.equal(cases,site.noSolution);results.push({site:i,name:w.m.name,cases,solved,notFound:cases-solved,checked:count});
}
const total={};for(const k of ['cases','solved','notFound','checked'])total[k]=results.reduce((a,s)=>a+s[k],0);
assert.equal(total.cases,77);assert(total.solved>=5);assert.equal(solo.length+pairCases.length+total.notFound+sweep.total.tooLate,210);
const examples=solo.concat(pairCases).sort((a,b)=>a.site-b.site||a.trigger-b.trigger);
const sample=pairCases.find(s=>s.site===1&&s.trigger===270);assert(sample);
write('stages-audit.json',JSON.stringify({results,total},null,2)+'\n');
write('stages-audit.csv',rows.map(row=>row.join(',')).join('\r\n')+'\r\n');
write('ridge-recovery.json',JSON.stringify(sample.record,null,2)+'\n');
write('rescues.json',JSON.stringify(examples,null,2)+'\n');
console.log(JSON.stringify({results,total,records:examples.length}));
