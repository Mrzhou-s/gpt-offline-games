import {makeRace,gameStep} from '../src/race.js';
import {makeRoute} from '../src/route.js';
import {clamp} from '../src/core.js';
import {motors,entryCar} from '../src/data.js';
import assert from 'node:assert/strict';
function drive(i,car,level,kind='tap',mode='single',book=0){
 const route=makeRoute(i,book);let stats={};let race=makeRace(route,car,mode,level,(ev)=>{stats[ev]=1+(stats[ev]||0)}),p=race.p,k={gas:true};
 for(let f=0;f<36000&&!race.finish;f++){
  if(f%10===0&&kind!=='coast'){
   let d=p.d,cv=route.at(d+p.v*.28).k,next=race.pads[race.nextPad],lane=kind==='tap'?0:next&&next.d-d<156?next.x:Math.sign(cv)*1.92;
   let steer=clamp((cv*p.v*p.v*[.143,.217,.241][level]+(lane-p.x)*2.38-p.vy*.35)/((7.18+.099*p.v)*motors[car].grip),-1,1);
   k.turn=kind==='pro'?steer:Math.abs(steer)>.25?Math.sign(steer):0;
   k.drift=kind!=='tap'&&Math.abs(cv)>.005&&Math.abs(p.x)<5.12;
   k.nitro=kind!=='tap'&&p.energy>3&&Math.abs(cv)<.0037&&p.v>28;
  }
  race.step(gameStep,{...k,turn:k.turn||0});
  assert.ok(Number.isFinite(p.d+p.v+p.x+p.angle));assert.ok(Math.abs(p.x)<route.w-1);assert.ok(p.energy>=0&&p.energy<=100);
 }
 assert.ok(race.finish);assert.equal(race.order.length,race.all.length);assert.equal(race.rank,race.order.indexOf(7)+1);
 console.log(i,car,level,kind,mode,race.time.toFixed(2),'P'+race.rank,'contact',race.hits,'boosts',stats.pad||0,'peak',Math.round(race.top*3.6),'AI1',race.ai[0]?.finish?.toFixed(2));return race;
}
for(let i=0;i<3;i++){for(let k of ['coast','tap','smart','pro'])drive(i,0,1,k);drive(i,1,0,'tap');drive(i,2,2,'pro');drive(i,0,1,'smart','time')}
// Integration coverage for track stations, landmarks, classic saves and vehicle detail.
import {body,wheel} from '../src/coachwork.js';
import {makeDuel} from '../src/duel.js';
import {routeBooks,tracks,classicTracks} from '../src/data.js';
import {loadProfile} from '../src/profile.js';
import {tape} from '../src/replay.js';
import {buildLandmarks} from '../src/landmarks.js';
import {Batch} from '../src/core.js';
import {bands} from '../src/race.js';
const defaults={book:0,stripe:[3,3,3],paint:[0,2,4]};
const sampleV1={settings:{car:2,paint:[0,2,5]},best:[{time:58},null,null],ghosts:[null,{time:72,trace:[[0,0,0,0]]},null],cup:{next:1,points:[12,9,7,5,4,3,1,2]},titles:2};
const migrated=loadProfile(defaults,null,JSON.stringify(sampleV1));
assert.equal(migrated.settings.book,1);assert.equal(migrated.settings.car,2);
assert.equal(migrated.books[0].cup,null);assert.equal(migrated.books[1].cup.next,1);
assert.equal(migrated.books[1].best[0].time,58);assert.equal(migrated.books[1].ghosts[1].trace.length,1);
migrated.books[0].best[0]={time:118.35};migrated.settings.book=0;
assert.deepEqual(loadProfile(defaults,JSON.stringify(migrated)),migrated);
assert.deepEqual(loadProfile(defaults,'not saved').books[0].best,[null,null,null]);
assert.equal(tracks.reduce((n,t)=>n+t.length,0),29800);
for(let index=0;index<3;index++){
 const long=makeRoute(index),short=makeRoute(index,1);
 assert.equal(short.info,classicTracks[index]);assert.equal(long.info,routeBooks[0][index]);
 assert.ok(long.length>short.length*2);
 for(let d=0;d<short.length;d+=2)assert.deepEqual(long.at(d),short.at(d));
 for(let r of [long,short]){
  assert.equal(r.signs.at(-1),r.length);assert.equal(r.signs.filter(a=>a===r.length).length,1);
  const pads=bands(r);assert.ok(r.length-pads.at(-1).d<510);
  for(let d=0;d<r.length+90;d+=2){
   let a=r.at(d),b=r.at(d+2);
   assert.ok(b.z<a.z&&Math.abs(a.k)<.013&&Math.abs(a.h)<.12);
   assert.ok(!r.isTube(d)||!r.isBridge(d));
  }
  const r1=makeRace(r,index,'time',1),movie=tape(r1),keys={turn:0,gas:true};
  for(let k=0;k<40000&&!r1.finish;k++){r1.step(gameStep,keys);movie.record()}
  assert.ok(r1.finish&&r1.record.length<4800);assert.equal(r1.splits.length,3);
  assert.ok(movie.sample(movie.length).p.d>=r.length-5);
  let next=makeRace(r,index,'time',1,()=>{},{time:r1.time,trace:r1.record});next.time=r1.time*.82;
  assert.ok(next.echo().d>r.length*.64);
  let finished=0;const duel=makeDuel(r,index,(index+1)%3,1,ev=>{if(ev==='finish')finished++});
  for(let k=0;k<40000&&!duel.finish;k++)duel.step(gameStep,{...keys,p2:keys});
  assert.equal(finished,1);assert.ok(duel.players.some(c=>c.p.finish>0));
 }
 for(let d=Math.floor(short.length/80)*80;d<long.length;d+=80){let b=new Batch(),shadows=new Batch();buildLandmarks(long,d,d+80,b,shadows);for(const a of [b.p,b.n,b.u,b.c,shadows.p])assert.ok(a.every(Number.isFinite))}
 for(let detail of [true,false]){
  let b=body(index,detail),t=wheel(null,index,detail).geometry;
  for(let a of [b.p,b.c,b.u,b.n,t.attributes.position.array])assert(a.every(Number.isFinite));
  assert.ok(b.i.every(x=>x>=0&&x<b.p.length/3));assert.ok(b.wingEnd>b.wingStart);
 }
}
console.log('Passed: both lengths, three routes, classic migration, landmarks, models, replay, ghost and split screen.');

// Edition 1.2: verify all six driver choices, both levels of geometry and their clocks.
import {verge} from '../src/verge.js';
import {boulevard} from '../src/avenue.js';
import {lenses} from '../src/replay.js';
assert.equal(motors.length,9);assert.equal(lenses.length,7);
for(let i=0;i<3;i++){
 const id=entryCar({car:1,matchCar:true},i);assert.equal(id,3+i);
 assert.equal(entryCar({car:1,matchCar:false},i),1);
 const event=drive(i,id,1,'smart','time');assert(event.finish&&event.time<event.route.info.medals[1]);
 drive(i,id,1,'pro','single');drive(i,id,0,'tap','cup');
 const route=event.route;
 for(let d=-160;d<=route.length+100;d+=80){
  const b=new Batch();if(i===2)boulevard(b,route,Math.floor(d/80),d,d+80,false);else verge(b,route,d,d+80,false);
  for(let a of [b.p,b.u,b.n,b.c])assert.ok(a.every(Number.isFinite));
 }
 for(let hd of [false,true]){const b=body(id,hd),g=wheel(null,id,hd).geometry;
  for(let a of [b.p,b.n,b.c,b.u,g.attributes.position.array,g.attributes.normal.array])assert.ok(a.every(Number.isFinite));
  assert.equal(b.p.length,b.n.length);assert(b.i.every(v=>v>=0&&v<b.p.length/3));
 }
}
console.log('Passed: all six cars, course matching, new scenery, both LOD levels and seven camera modes.');

import {frameBudget} from '../src/budget.js';
import {sectorFactory} from '../src/sector.js';
const budget=frameBudget();
const feed=(n,ms)=>{for(let i=0;i<n;i++)budget.tick(ms)};
feed(65,16.66);budget.tick(82);feed(76,16.66);assert.equal(budget.level,0);
feed(45,32);assert.equal(budget.scale,1);assert.equal(budget.level,1);
feed(120,32);assert.equal(budget.scale,.8);
feed(1700,16.66);assert.equal(budget.level,0);
for(let i=0;i<3;i++){
 const left=sectorFactory(makeRoute(i)),right=sectorFactory(makeRoute(i));
 for(let n of [-1,1,4,8,21,56,80]){
  const arrays=left(n);assert.deepEqual(arrays,right(n));
  for(const [p,c,u,norm,idx] of arrays.filter(Boolean)){
   assert.equal(p.length,norm.length);assert.equal(c.length/4,p.length/3);
   assert.equal(u.length/2,p.length/3);assert(idx.every(k=>k<p.length/3));
   for(let a of [p,c,u,norm])assert(a.every(Number.isFinite))
  }
 }
}
console.log('Passed: geometry transport, lighting attributes and frame pacing.');
import {leafState,asphaltAt,falling,ecology} from '../src/nature.js';
const oldTwo={settings:{book:1,paint:[1,3,0,4,2,7]},books:migrated.books.slice(0,2)};
const updated=loadProfile(defaults,JSON.stringify(oldTwo));
assert.deepEqual(updated.books.slice(0,2),oldTwo.books);
assert.deepEqual(updated.books[2].best,[null,null,null]);
assert.equal(updated.settings.book,1);
for(let i=0;i<3;i++){
 const id=i+6,route=makeRoute(i,2);
 assert.equal(entryCar({book:2,matchCar:true},i),id);
 assert.notDeepEqual(route.at(620),makeRoute(i).at(620));
 for(const hd of [true,false]){
  const bodywork=body(id,hd),wheelGeo=wheel(null,id,hd).geometry;
  for(const values of [bodywork.p,bodywork.c,bodywork.n,bodywork.u,wheelGeo.attributes.position.array]){
   assert(values.length>1200&&values.every(Number.isFinite))
  }
 }
 for(let d=0;d<route.length;d+=2)assert(Math.abs(route.at(d).k)<.013&&Math.abs(route.at(d).h)<.12);
 drive(i,id,1,'pro','time',2);drive(i,id,1,'smart','single',2);
 const duel=makeDuel(route,6+i,6+(i+1)%3,0,()=>{});
 for(let j=0;j<39000&&!duel.finish;j++)duel.step(gameStep,{gas:true,turn:0,p2:{gas:true,turn:0}});
 assert(duel.finish)
}
const fall=makeRoute(1,1);
assert(leafState(1).lift>leafState(4).lift);
assert.equal(leafState(4.6).lift,0);
assert.equal(leafState(4.6).flutter,0);
assert.equal(leafState(5).alpha,1);
assert(leafState(5.6).alpha>leafState(6).alpha&&leafState(6).alpha>0);
assert.equal(leafState(6.39).alpha,0);
for(let d=0;d<fall.length;d+=4)for(let x of [-3,0,6]){
 const a=asphaltAt(fall,d,x),b=fall.xyz(d,x);
 assert(Math.hypot(...a.map((v,k)=>v-b[k]))<.0001)
}
const leaves=falling(fall);
for(let i=0;i<80;i++){
 leaves.update(i*.21,i*33,true);
 const g=leaves.obj.geometry;assert(g.drawRange.count<=g.index.count);
 for(let a of [g.attributes.position,g.attributes.color])assert(a.array.every(Number.isFinite))
}
console.log('Passed: nine cars, three independent save books, wild routes, dual and leaf grounding.');
for(const book of [0,1,2])for(const id of [0,1,2]){
 const r=makeRoute(id,book),scene=ecology(r);
 for(const d of [0,65,73,210,480,1630]){
  scene.update(d/60,d,true);
  assert.equal(scene.group.children.length,id===2?1:8);
  const flock=scene.group.children.slice(1);
  for(const bird of flock)if(bird.visible)assert(bird.position.y>r.at(Math.floor((d+153-38)/181)*181+38).y+3);
 }
}
