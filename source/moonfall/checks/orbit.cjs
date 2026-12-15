'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const O = require('../orbit/sim.js');
const B = require('../orbit/record.js');
const {HZ,LOCK,LIMITS}=O;
const write=(file,data)=>fs.writeFileSync(path.join(__dirname,file),data);
const json=(name,obj)=>write(name,JSON.stringify(obj,null,2)+'\n');
const near=(a,b,err=1e-7)=>assert(Math.abs(a-b)<err,`${a} != ${b}`);
const end=t=>t.frames.at(-1);
const dec=n=>Number(n.toFixed(6));
const result=s=>({end:s.end,seconds:dec(s.n/HZ),gap:dec(s.gap),vertical:dec(s.vy),horizontal:dec(O.planar(s)),tilt:dec(O.tilt(s)),feet:s.on,fuel:dec(s.fuel),cuts:s.cuts});
const solve=(w,bad)=>{const it=B.recover(w,bad);let part;do{part=it.next()}while(!part.done);return part.value};
function verifyReplay(w,book){
  const restored=B.unpack(w,JSON.parse(JSON.stringify(B.pack(book))));
  assert.deepEqual(restored,book);
  assert.equal(B.table(restored).trim().split('\n').length,restored.frames.length+1);
  return restored;
}
const worlds=O.missions.map((_,i)=>O.buildTerrain(i));
const summary={tickHz:HZ,lockTicks:LOCK,limits:LIMITS,scenes:[]};
const rows=[['scene','trigger_s','clearance_m','outcome','elapsed_s','vertical_m_s','horizontal_m_s','tilt_deg','feet','fuel_pct','issues']];
for(const w of worlds){
  const baseline=B.fly(w),last=end(baseline),site=w.site;
  assert.equal(last.end,'land');assert.equal(last.on,4);
  assert.equal(last.cuts,site===2?1:0);
  verifyReplay(w,baseline);
  const start=O.create(w),pred=O.predict(w,start);
  assert.deepEqual(start,baseline.frames[0]);assert.deepEqual(last,pred.s);
  const stats={site:w.m.name,baseline:result(last),minClearanceOutside:dec(pred.min),samples:0,valid:0,skipped:0,pass:0,fail:0,transitions:[]};
  const rand=O.rng(353);
  for(let i=0;i<1500;i++){
    const a=Math.floor((rand()-.5)*360),b=Math.floor((rand()-.5)*360),x=rand(),z=rand();
    const idx=(b+(w.N-1)/2)*w.N+a+(w.N-1)/2,A=w.height[idx],B0=w.height[idx+1],C=w.height[idx+w.N],D=w.height[idx+w.N+1];
    const y=x+z<=1?A+(B0-A)*x+(C-A)*z:D+(C-D)*(1-x)+(B0-D)*(1-z);
    near(w.floor((a+x)*w.CELL,(b+z)*w.CELL),y);
  }
  let prev='';
  for(let n=0;n<last.n;n+=30){
    const prefix=baseline.frames[n],before={...prefix};
    const sample=B.probe(w,baseline,n);stats.samples++;
    assert.deepEqual(prefix,before);
    if(!sample){assert(prefix.cut>0||n===w.m.fault);stats.skipped++;if(prev!=='locked')stats.transitions.push([n/HZ,'locked']);prev='locked';continue}
    const s=O.create(w);let fuel=s.fuel;
    while(!s.end){
      O.advance(w,s,s.n===n?64:0);
      assert(s.fuel>=0&&s.fuel<=fuel&&s.throttle>=0&&s.throttle<=1);fuel=s.fuel;
      assert(s.n<=O.DEADLINE&&Number.isFinite(s.x+s.y+s.z+s.gap+s.vx+s.vy+s.vz));
    }
    assert.equal(sample.ticks,s.n);assert.equal(sample.end,s.end);near(sample.h,Math.hypot(s.vx,s.vz));near(sample.v,s.vy);
    assert.equal(s.end==='land',s.gap===0&&s.on===4&&s.hit!==4&&Math.abs(s.vy)<=2&&O.planar(s)<=1.25&&O.tilt(s)<=7);
    if(s.end!=='out')near(O.contacts(w,s).gap,0,1e-6);
    if(prev!==s.end)stats.transitions.push([n/HZ,s.end]);prev=s.end;
    stats.valid++;stats[s.end==='land'?'pass':'fail']++;
    rows.push([w.m.name,n/HZ,dec(prefix.gap),s.end,dec(s.n/HZ),dec(s.vy),dec(O.planar(s)),dec(O.tilt(s)),s.on,dec(s.fuel),O.issues(s).join('|')]);
  }
  assert(stats.pass&&stats.fail);summary.scenes.push(stats);
  console.log(w.m.name,stats.valid,stats.pass,stats.fail,stats.skipped,stats.transitions);
}
const w=worlds[0],at=17.25*HZ,base=B.fly(w),bad=B.fly(w,at),policy=solve(w,bad);
assert.equal(end(bad).end,'miss');assert.deepEqual(O.issues(end(bad)),['h']);assert.equal(policy.begin,at+LOCK);
const fixed=B.simulatePolicy(w,bad,policy),replayed=verifyReplay(w,fixed);
verifyReplay(w,bad);assert.deepEqual(bad.frames.slice(0,at+1),base.frames.slice(0,at+1));
assert.deepEqual(replayed.frames.slice(0,policy.begin+1),bad.frames.slice(0,policy.begin+1));
assert.deepEqual(replayed.commands.slice(0,policy.begin),bad.commands.slice(0,policy.begin));
assert.equal(replayed.commands.findIndex((cmd,i)=>cmd!==bad.commands[i]),policy.begin);
assert.equal(end(replayed).end,'land');assert.equal(end(replayed).cuts,1);
assert.equal(policy.len,42);assert.equal(policy.cmd,276);assert.equal(policy.count,112);
for(let i=at+1;i<=policy.begin;i++){
  const s=replayed.frames[i],a=replayed.frames[at],dt=(i-at)/HZ;
  near(s.y,a.y+dt*a.vy-O.G*dt*dt*.5);near(s.vy,a.vy-O.G*dt);near(s.fuel,a.fuel);near(s.vx,a.vx);near(s.vz,a.vz);
  assert.equal(s.throttle,0);assert.equal(s.cut,policy.begin-i);
}
assert(replayed.frames[policy.begin+1].throttle>0);
assert.deepEqual(B.markers(replayed).map(x=>x.n),[2070,2430,2472,3478]);
assert.deepEqual(B.markers(replayed)[1].labels,['手动','引擎重启']);
for(const n of [0,2070,2430,2472,3478]){
  const view=B.recordedPath(replayed,n);assert.equal(view.s,end(replayed));assert.equal(view.path[0],replayed.frames[n]);assert.equal(view.path.at(-1),view.s);
  for(const point of view.path)assert.equal(point,replayed.frames[point.n]);
}
const early=B.rescue(w,bad,bad.commands.length);assert(early<=at);
const rewind=B.split(bad,early);while(!end(rewind).end)B.append(rewind,w,0);assert.equal(end(rewind).end,'land');
const collision={...O.create(w),x:180,z:330,y:0,r:0,p:0};collision.y=-O.contacts(w,collision).gap+.001;
const downhill={...collision};O.advance(w,downhill,256);
assert(downhill.y<collision.y&&downhill.gap>.02&&!downhill.end);
collision.vx=collision.vz=0;
O.advance(w,collision,256);assert.equal(collision.end,'miss');assert.equal(collision.on,0);
const edge={...O.create(w),x:w.m.rad-1,y:.001,z:0,r:0,p:0,vy:-.8,vx:0,vz:0};O.advance(w,edge,256);assert.equal(edge.on,2);assert.equal(edge.end,'miss');
const training=B.split(base,end(base).n-7*HZ);while(!end(training).end)B.append(training,w,128);verifyReplay(w,training);
const dry={...O.create(w),fuel:.001};O.advance(w,dry,272);O.advance(w,dry,272);near(dry.fuel,0);assert.equal(dry.throttle,0);
const fmt=B.pack(base);
for(const data of [null,{}, {...fmt,site:99},{...fmt,ticks:999999},{...fmt,segments:[[382,-1]]},{...fmt,segments:[[400,fmt.ticks]]},{...fmt,ticks:fmt.ticks+1,segments:[[0,fmt.ticks+1]]}])assert.throws(()=>B.unpack(w,data));
assert.equal(solve(w,B.fly(w,25*HZ)).count,0);
const ridge=worlds[1],blind=O.create(ridge),flat={...ridge,surface:()=>0};while(!blind.end)O.advance(flat,blind,0);
assert.equal(blind.end,'miss');assert.equal(blind.on,0);
summary.ridgeWithoutLookahead=result(blind);
summary.trainingNoInput=result(end(training));
summary.example={triggerSec:at/HZ,identicalFrames:policy.begin+1,manualStart:policy.begin/HZ,manualLength:policy.len/HZ,command:policy.cmd,action:B.describe(policy.cmd),candidates:policy.count,before:result(end(bad)),after:result(end(fixed))};
console.log('Identical prefix and round trip verified',summary.example,'training',summary.trainingNoInput,'ridge',summary.ridgeWithoutLookahead);
json('failure.json',B.pack(bad));json('recovery.json',B.pack(fixed));json('orbit-summary.json',summary);
write('orbit-sweep.csv','\ufeff'+rows.map(r=>r.join(',')).join('\r\n')+'\r\n');
