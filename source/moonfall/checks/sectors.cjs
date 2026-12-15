'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const Orbit=require('../orbit/sim.js'),Luna=require('../orbit/navigation.js');
const ctx=vm.createContext({Orbit,Luna});
for(const name of ['models','sectors','ground','vehicle'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../orbit/'+name+'.js'),'utf8'),ctx);
const {Ground,SiteFit,Sectors,fieldEquipment}=vm.runInContext('({Ground,SiteFit,Sectors,fieldEquipment})',ctx);
const flat=()=>0;
let n=0;
for(const type of [0,1,2]){
 const mesh=fieldEquipment(type);
 assert(mesh.vertices.every(Number.isFinite)&&mesh.indices.length>700);
 for(const dir of [-1,1])for(const yaw of [0,.74,1.91,3.7])for(const lateral of [-1,0,1]){
   const car=Ground.create();car.yaw=yaw;
   const [x,z]=Ground.at(car,lateral,-dir*6);
   car.items.push({type,x,z,yaw});
   let hit;
   const input=dir>0?{forward:true}:{reverse:true};
   for(let i=0;i<20&&!hit;i++)hit=Ground.step(car,.25,input,flat,224);
   assert(hit&&Math.abs(car.speed)<.25&&car.distance<5);
   assert.equal(SiteFit.obstacle(car,car.items),'');
   const mark=car.distance;
   for(let i=0;i<4;i++)Ground.step(car,.25,input,flat,224);
   assert(car.distance-mark<.25,'unstable head-on contact');
   assert.equal(SiteFit.obstacle(car,car.items),'');
   car.items.length=0;
   for(let i=0;i<6;i++)Ground.step(car,.25,input,flat,224);
   assert(car.distance>mark+3);
   n++;
 }
}
console.log('PASS',n,'vehicle contacts, sustained throttle and removal');
const dock={x:0,z:0,yaw:0,r:6.25};
for(let i=0;i<8;i++){
 const yaw=i*Math.PI/4;
 const car=Ground.create();car.x=8*Math.sin(yaw);car.z=8*Math.cos(yaw);car.yaw=-yaw;
 let contact;
 for(let j=0;j<600&&!contact;j++){
   contact=Ground.step(car,1/60,{forward:true},flat,120,dock);
   assert(!SiteFit.obstacle(car,[],dock));
 }
 const d=Math.hypot(car.x,car.z);
 assert(contact&&d<5.65&&d>2.6,'angle '+i+' d='+d+' '+contact);
 if(i===0)assert(SiteFit.boarding(car,dock)&&contact==='登船梯');
 if(i%2===1)assert.equal(contact,'探测器支腿');
 if(i===4)assert(!SiteFit.boarding(car,dock));
 for(let j=0;j<60;j++)Ground.step(car,1/60,{reverse:true},flat,120,dock);
 assert(Math.hypot(car.x,car.z)>d+1);
 console.log('approach',i,contact,d.toFixed(2));
}
// A diagonal brush must retain forward travel past both feet, even after rotating the ship.
for(const yaw of [0,.83,Math.PI/2])for(const side of [-1,1]){
 const dock={x:7,z:-5,yaw},a=Ground.create();
 [a.x,a.z]=Ground.at(dock,side*4.2,10);a.yaw=yaw;
 let speed=null;
 for(let step=0;step<300;step++){
   const hit=Ground.step(a,1/60,{forward:true},flat,120,dock);
   assert(!SiteFit.obstacle(a,[],dock),'leg overlap');
   if(hit&&speed===null){
     assert.equal(hit,'探测器支腿');
     speed=a.speed;
   }
 }
 const dx=a.x-dock.x,dz=a.z-dock.z;
 assert(speed>.5&&-dx*Math.sin(yaw)+dz*Math.cos(yaw)<-6,'lost momentum alongside ship');
 assert(side*(dx*Math.cos(yaw)+dz*Math.sin(yaw))>4.29,'no lateral deflection');
}
console.log('PASS six glancing leg contacts: no overlap, forward momentum and lateral deflection');
const rot={x:3,z:5,yaw:Math.PI/2};
assert(SiteFit.boarding({x:-1.4,z:5},rot));
assert(!SiteFit.boarding({x:7.4,z:5},rot));
for(const rock of [true,false]){
 const a=Ground.create(),o={x:rock?1.52:2.09,z:-6,r:rock?.48:.94,rock,type:0,label:rock?'岩石':'标旗'};
 const stones=rock?[o]:[];if(!rock)a.items.push(o);
 let hit=false;
 for(let j=0;j<360;j++){
  const contact=Ground.step(a,1/60,{forward:true},flat,120,SiteFit.ship,stones);
  if(contact)hit=true;
  assert(!SiteFit.obstacle(a,a.items,SiteFit.ship,stones));
 }
 assert(hit&&a.z< -8&&a.x<-.04,'glancing '+rock+' '+a.x+' '+a.z);
}
const pebble=Ground.create(),boulder=Ground.create();
let bump=0,dust=false,bounced=false;
for(let j=0;j<180;j++){
 const rock={x:0,z:-5,r:.48,rock:true,label:'岩石'};
 Ground.step(boulder,1/60,{forward:true},flat,120,SiteFit.ship,[rock]);
 const q=Ground.motion(boulder);
 if(q.impact&&Math.abs(q.kick)>0)bounced=true;
 assert(!SiteFit.overlaps(boulder,rock));
 Ground.step(pebble,1/60,{forward:true},flat,120,SiteFit.ship,[{x:.962,z:-5,r:.18,rock:true}]);
 bump=Math.max(bump,...Ground.motion(pebble).lift);dust||=Ground.motion(pebble).grit>0;
}
assert(boulder.z> -5&&bounced&&pebble.z< -8&&dust&&bump>.03);
console.log('PASS rotated ship, ladder, support feet, escape, tangential contact, wheel lift',bump);
const radii=new Set();
for(const [i,p] of Luna.sights.entries()){
 const zone=Sectors.at(p);assert.equal(zone.i,i);radii.add(zone.radius);
 const {floor,rocks}=Ground.build(Math.round((p.lat+90)*100)*36001+Math.round((p.lon+180)*100),zone);
 const car=Ground.create(),site={car,floor,rocks,zone,dock:SiteFit.ship};
 for(const type of [0,1,2]){
   const obj=SiteFit.place(site,type);assert(obj,p.name);
   assert(SiteFit.valid(obj,car,site,car.items));
   car.items.push(obj);assert(!SiteFit.valid(obj,car,site,car.items));
 }
 assert.equal(SiteFit.obstacle(car,car.items),'');
 assert.equal(SiteFit.obstacle({...car,...SiteFit.ship},[]),'探测器机身');
 assert(!SiteFit.valid({x:2.9,z:0,yaw:0,type:1},car,{...site,floor:(x,z)=>x*.9},[]));
 const near=SiteFit.touchdown({...site,ship:{x:0,z:0,yaw:0}});assert(near,p.name+' near');
 const far=SiteFit.touchdown({...site,ship:{x:65,z:5,yaw:.5}});
 assert(far?.car,p.name+' far');
 assert(!SiteFit.obstacle(far.car,car.items,far.dock));
 assert(Math.hypot(far.car.x-far.dock.x,far.car.z-far.dock.z)<10.1);
 car.items=[];car.x=0;car.z=zone.radius-1;car.yaw=Math.PI;
 assert.equal(Ground.step(car,.25,{forward:true},floor,zone.radius),'');
 assert.equal(Ground.step(car,1,{forward:true},floor,zone.radius),'勘察区边缘');
 assert(Math.hypot(car.x,car.z)<=zone.radius);
 console.log('PASS',zone.name,zone.radius,zone.type);
}
assert.equal(radii.size,13);assert.equal(Sectors.at({lat:0,lon:0}).radius,224);
