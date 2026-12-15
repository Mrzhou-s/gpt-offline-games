'use strict';
// Test the controller actually shipped in the game. Do not count alternative
// controls unless a clean replay from the original mission also lands.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const O=require('../orbit/sim.js'),B=require('../orbit/record.js');
const out=(name,data)=>fs.writeFileSync(path.join(__dirname,name),data,'utf8');
const final=t=>t.frames.at(-1);
const conditions=require('./orbit-summary.json').scenes;
const fields=['site','trigger_s','start_tick','status','checked','cmd','hold_ticks','before_v','before_h','after_v','after_h','fuel_left','original_faults','cause'];
const report={units:'m,s',hz:O.HZ,policy:'single pulse immediately after the last outage',scenes:[],total:{valid:0,baseline:0,failed:0,recovered:0,tooLate:0,noSolution:0,candidates:0}};
const lines=[fields.join(',')],examples=[];
for(let site=0;site<O.missions.length;site++){
 const w=O.buildTerrain(site),base=B.fly(w),scene={site,name:w.m.name,...Object.fromEntries(Object.keys(report.total).map(k=>[k,0])),marks:[]};
 for(let n=0;n<base.commands.length;n+=30){
   const probe=B.probe(w,base,n);
   if(!probe){scene.marks.push('-');continue}
   scene.valid++;
   if(probe.end==='land'){scene.baseline++;scene.marks.push('L');continue}
   scene.failed++;
   const original=B.fly(w,n),bad=final(original),begin=bad.last+O.LOCK;
   assert.equal(bad.end,probe.end);assert.equal(bad.n,probe.ticks);assert.equal(original.commands[n],64);
   const gen=B.recover(w,original);let next;
   do{next=gen.next()}while(!next.done);
   const answer=next.value;scene.candidates+=answer.count;
   let status,after=null;
   if(begin>=bad.n){
     assert.equal(answer.count,0);assert(answer.error);status='tooLate';scene.marks.push('T');
   }else if(answer.error){
     assert.equal(answer.count,60*B.actions.length);status='noSolution';scene.marks.push('N');
   }else{
     assert.equal(answer.begin,begin);assert(B.actions.includes(answer.cmd));assert(answer.len%6===0&&answer.len<=360&&answer.len>0);
     const saved=B.simulatePolicy(w,original,answer),file=JSON.parse(JSON.stringify(B.pack(saved)));
     const actual=B.unpack(w,file);after=final(actual);
     assert.equal(after.end,'land');assert.equal(after.cuts,bad.cuts);assert.equal(after.last,bad.last);
     assert.deepEqual(actual.frames.slice(0,begin+1),original.frames.slice(0,begin+1));
     assert.deepEqual(actual.commands.slice(0,begin),original.commands.slice(0,begin));
     assert.equal(actual.commands.findIndex((cmd,k)=>cmd!==original.commands[k]),begin);
     assert(actual.commands.slice(begin,begin+answer.len).every(k=>k===answer.cmd));
     assert(actual.commands.slice(begin+answer.len).every(k=>k===0));
     assert.equal(after.on,4);assert(after.hit!==4&&O.tilt(after)<=7&&Math.abs(after.vy)<=2&&O.planar(after)<=1.25);
     assert.deepEqual(after,final(saved));
     status='recovered';scene.marks.push('R');
     examples.push({site,trigger:n,begin,cmd:answer.cmd,ticks:answer.len,candidates:answer.count,record:file});
   }
   scene[status]++;
   lines.push([site+1,n/O.HZ,begin,status,answer.count,answer.cmd??'',answer.len??'',Math.abs(bad.vy).toFixed(6),O.planar(bad).toFixed(6),after?Math.abs(after.vy).toFixed(6):'',after?O.planar(after).toFixed(6):'',after?after.fuel.toFixed(6):'',bad.cuts,O.issues(bad).join('|')].join(','));
 }
 scene.marks=scene.marks.join('');const benchmark=conditions[site];
 assert.equal(scene.valid,benchmark.valid);assert.equal(scene.baseline,benchmark.pass);assert.equal(scene.failed,benchmark.fail);
 assert.equal(scene.failed,scene.recovered+scene.tooLate+scene.noSolution);assert.equal(scene.marks.length,benchmark.samples);
 for(const k in report.total)report.total[k]+=scene[k];report.scenes.push(scene);console.log(JSON.stringify(scene));
}
assert.equal(report.total.failed,210);assert.equal(report.total.valid,437);
assert.equal(examples.length,report.total.recovered);
const sample=examples.find(a=>a.site===0&&a.trigger===2070);assert.deepEqual(sample.record,require('./recovery.json'));
out('rescue-audit.csv',lines.join('\r\n')+'\r\n');out('rescue-audit.json',JSON.stringify(report,null,2)+'\n');
out('rescue-examples.json',JSON.stringify(examples,null,2)+'\n');console.log('FINAL',JSON.stringify(report.total));
