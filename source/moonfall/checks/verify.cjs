'use strict';
// Run: node checks/verify.cjs   — uses the same integration and pilot functions as the game.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {SITES,HZ,G,OUTAGE,LIMIT,create,step,verdict,inject,predict,trials}=require('../src/engine.js');
const save=(file,s)=>fs.writeFileSync(path.join(__dirname,file),s,'utf8');
const names={x:'水平偏差',v:'垂直速度',vx:'水平速度',a:'倾角'};
const near=(x,y,eps=1e-7)=>assert(Math.abs(x-y)<eps,`${x} vs ${y}`);
const fixed=x=>x==null?'':x.toFixed(5);
const rows=[['组别','着陆场','断推设定高度_m','实际触发高度_m','额外满推_s','终态','超限项','垂直速度_向下为正_m_s','水平速度_向右为正_m_s','水平偏差_向右为正_m','倾角_deg','剩余燃料_pct','结束帧','结束帧时间_s']];
function record(group,site,trigger,boost,s){
  assert(s.end==='land'||s.end==='miss');assert.equal(s.h,0);
  assert(Object.values(s).filter(x=>typeof x==='number').every(Number.isFinite));
  assert(s.fuel>=0&&s.fuel<=100);assert.equal(s.cuts,trigger===null?0:1);
  assert.equal(['x','v','vx','a'].every(k=>Math.abs(s[k])<=LIMIT[k]),s.end==='land');
  if(trigger!==null)assert(s.lastCut<=trigger+1e-7&&trigger-s.lastCut<.25);
  rows.push([group,SITES[site].name,trigger,fixed(s.lastCut),boost.toFixed(2),s.end==='land'?'成功':'失败',verdict(s).map(k=>names[k]).join('、'),fixed(s.v),fixed(s.vx),fixed(s.x),fixed(s.a),fixed(s.fuel),s.n,fixed(s.n/HZ)]);
}
function checks(){
  // Fault locks the engine, not attitude control, for exactly 360 simulation ticks.
  const f=create();const {v,x,vx,h,fuel}=f;
  assert(inject(f));assert(!inject(f));
  for(let i=0;i<OUTAGE;i++){step(f);assert.equal(f.power,0);assert.equal(f.cut,OUTAGE-i-1)}
  assert.equal(f.fuel,fuel);near(f.v,v+3*G);near(f.h,h-3*v-4.5*G);near(f.x,x+3*vx);
  step(f);assert(f.power>0);assert(f.fuel<fuel);
  // Direct controls, fuel saturation, no hidden automatic landing, bounds.
  const a=create(0,{auto:false,fuel:.01,a:0});step(a,{left:true,burn:true});assert(a.vx<vx);assert.equal(a.fuel,0);step(a,{burn:true});assert.equal(a.power,0);assert(!inject(a));
  const b=create(0,{auto:false,a:0});step(b,{right:true,burn:true});assert(b.vx>vx&&b.v<v);
  const dead=predict(create(0,{auto:false})).s;assert.equal(dead.end,'miss');near(dead.v,Math.sqrt(v*v+2*G*h));
  const out=create(0,{x:682});step(out);assert.equal(out.end,'out');
  for(const sign of [-1,1]){const lim=Object.fromEntries(Object.entries(LIMIT).map(([k,v])=>[k,v*sign]));assert.deepEqual(verdict(lim),[]);
    for(const k in LIMIT)assert.deepEqual(verdict({...lim,[k]:lim[k]+sign*1e-7}),[k]);}
  // Prediction clones the simulation; a restored checkpoint reproduces the exact outcome.
  const ini=create(0,{trigger:84});const clone={...ini};const expected=predict(ini).s;assert.deepEqual(ini,clone);
  while(ini.n<2000)step(ini);const checkpoint={...ini};assert(checkpoint.cut>0);
  while(!ini.end)step(ini);assert.deepEqual(ini,expected);assert.deepEqual(predict(checkpoint).s,expected);
  const ended={...ini};step(ini,{burn:true});assert.deepEqual(ini,ended);
  console.log('Physics, limits, outage, manual flight, prediction and replay: PASS');
}
checks();
const aggregate=[];
for(let site=0;site<SITES.length;site++){
  const m=SITES[site],control=predict(create(site)).s;
  assert.equal(control.end,'land');record('无故障',site,null,0,control);
  const buckets={site:m.name,cases:m.h,land:0,miss:0,success_intervals:[],failed_reasons:{}};
  for(let h=1;h<=m.h;h++){
    const s=predict(create(site,{trigger:h})).s;
    record('逐米单次断推',site,h,0,s);buckets[s.end]++;
    if(s.end==='land'){
      const range=buckets.success_intervals.at(-1);if(range&&h===range[1]+1)range[1]=h;else buckets.success_intervals.push([h,h]);
    }else for(const k of verdict(s))buckets.failed_reasons[names[k]]=(buckets.failed_reasons[names[k]]||0)+1;
    if(!site)assert.equal(s.end,h<85?'miss':'land');
  }
  console.log(buckets);aggregate.push(buckets);
}
const triple=[];
for(let i=0;i<=20;i++){
  const [left,right]=trials(84,i*6),a=left.at(-1),b=right.at(-1);
  assert.deepEqual(a,predict(create(0,{trigger:85})).s);
  if(!i)assert.deepEqual(b,predict(create(0,{trigger:84})).s);
  else record('B 提前制动',0,84,i/20,b);
  assert.equal(b.end,i>=2&&i<=13?'land':'miss');
  triple.push({seconds:i/20,v:b.v,vx:b.vx,x:b.x,a:b.a,outcome:b.end});
}
for(let h=1;h<=108;h++){
  for(const ticks of [0,36,120]){
    for(const t of trials(h,ticks)){
      assert(t.length>1&&t.at(-1).end);assert.equal(t.at(-1).cuts,1);assert(t[0].h<=110);
      for(let i=1;i<t.length;i++)assert.equal(t[i].n,t[0].n+i);
    }
  }
}
const n=aggregate.reduce((n,r)=>n+r.cases,0),land=aggregate.reduce((n,r)=>n+r.land,0);
console.log('Paired playback: PASS. Single-fault sweep:',n,'success:',land,'failure:',n-land,'unique conditions incl. baselines + pulses:',rows.length-1);
assert.equal(rows.length,1+3+887+20);
save('flights.csv','\ufeff'+rows.map(row=>row.join(',')).join('\r\n')+'\r\n');
save('summary.json',JSON.stringify({hz:HZ,cut_ticks:OUTAGE,limits:LIMIT,sites:SITES,sweep:{cases:n,land,miss:n-land,bySite:aggregate},boost_84m:triple},null,2)+'\n');
