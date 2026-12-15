import assert from 'node:assert/strict';
import {Euler,Vector3} from 'three';
import {body} from '../src/coachwork.js';
import {contacts,footprint} from '../src/roam/contact.js';
import {closest,distance,sample,spots,TILE,WORLD} from '../src/roam/atlas.js';
import {makeTile} from '../src/roam/land.js';
import {floor,groundHeight,newTrip,ride} from '../src/roam/trip.js';

for(let id=0;id<9;id++){
 const [width,length]=footprint(id),p=body(id,true).p;
 const scaleX=id===2?1.024:1,scaleZ=id%3===1?.906:1;
 for(let i=0;i<p.length;i+=3){
  assert(Math.abs(p[i]*scaleX)<width&&Math.abs(p[i+2]*scaleZ)<length,`car ${id} exceeds its collision bounds`);
 }
}

const contact=contacts(()=>0);
contact.add('post',[[2.2,0,.11,0,0,0,4.5]]);
assert(!contact.blocked(0,0,0,5));
assert(contact.blocked(0,0,Math.PI/2,5),'rotating bumper strikes the post');
assert(contact.blocked(0,0,Math.PI*1.5,5),'the rear strikes the post when reversing');
assert(contact.camera(0,1,0,7,1,0)<.35,'chase camera stops before the lamp');
assert.equal(contact.camera(0,5.5,0,7,5.5,0),1,'photo camera can pass above the lamp');
contact.remove('post');
assert.equal(contact.camera(0,1,0,7,1,0),1);
assert(!contact.blocked(0,0,Math.PI/2,5));

contact.add('wall',[[17,16,.18,6,Math.PI/4,0,5]]);
assert(contact.blocked(15.9,17.1,0,5),'rotated wall is detected across a cell boundary');
assert(!contact.blocked(12,11,0,5),'space outside the rotated wall is passable');
assert(contact.camera(12,1,11,22,1,21)<.6);
contact.clear();

// A legacy save could contain a legal centre point but unusable bumpers.
for(const start of [{x:WORLD-.1,z:-1500,yaw:-Math.PI/2},{x:1038,z:226,yaw:0}]){
 const t=newTrip(1,start);
 t.odometer=3210;
 assert(t.ensureClear(contact.blocked),'legacy pose must be reachable after loading');
 assert(closest(t.p.x,t.p.z).gap<.01);
 assert.equal(t.odometer,3210);
 assert(!t.ensureClear(contact.blocked),'the recovered location must stay put');
 t.step(.01,{manual:true},contact.blocked);
 assert(!t.obstacle&&t.p.v>0)
}

const start=spots[2],front=[Math.sin(start.yaw),-Math.cos(start.yaw)];
for(const direction of [-1,1]){
 const t=newTrip(5,start),d=7*direction;
 contact.add('drive',[[start.x+d*front[0],start.z+d*front[1],.12]]);
 t.p.v=direction*20;
 t.step(.3,direction>0?{manual:true}:{brake:true},contact.blocked);
 const moved=direction*((t.p.x-start.x)*front[0]+(t.p.z-start.z)*front[1]);
 assert(t.obstacle&&t.p.v===0&&moved>4.22&&moved<4.32,`swept contact stopped after ${moved} m`);
 assert(!contact.blocked(t.p.x,t.p.z,t.p.yaw,t.car),'chassis remained clear at the contact position');
 contact.remove('drive');
}

const terrace=spots[7],edgePoint=sample(terrace.edge,terrace.d+106);
const x=edgePoint.x+30*Math.cos(edgePoint.yaw),z=edgePoint.z+30*Math.sin(edgePoint.yaw),yaw=edgePoint.yaw+1.25;
const prism=body(5,true).p,{h,pitch,roll}=ride(x,z,yaw,5);
const vector=new Vector3(),orientation=new Euler(pitch,-yaw,roll,'YXZ');
let clearance=Infinity;
for(let i=0;i<prism.length;i+=3){
 if(prism[i+1]>.21)continue;
 vector.fromArray(prism,i).applyEuler(orientation);
 clearance=Math.min(clearance,h+vector.y-floor(x+vector.x,z+vector.z));
}
assert(clearance>-.004,`car body penetrates the tea hillside by ${-clearance} m`);
console.log('9 vehicle envelopes, rotated collisions, tile boundaries, camera heights, swept forward/reverse contacts, tea hillside clearance',clearance);

const cruise=newTrip(2),world=contacts(groundHeight),loaded=new Set();
let lastTile='';
function checkRoad(x,z,angle,id){
 const i=Math.floor(x/TILE),j=Math.floor(z/TILE),key=`${i},${j}`;
 if(key!==lastTile){
  // Include overlapping edges and geometry owned by neighboring tiles.
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const tile=`${a},${b}`;
   if(loaded.has(tile))continue;
   world.add(tile,makeTile(a,b).solid);loaded.add(tile);
  }
  lastTile=key;
 }
 return world.blocked(x,z,angle,id);
}
for(const spot of spots){
 cruise.navigate(spot,true);
 for(let i=0;i<40000&&cruise.auto;i++)cruise.step(1/60,{},checkRoad);
 assert(!cruise.obstacle&&distance(cruise.p,spot)<3,`autopilot blocked before ${spot.name} at ${cruise.p.x},${cruise.p.z}`);
}
assert(loaded.size>450&&cruise.odometer>39000);
console.log('18 sightseeing stops with scenery collisions active', {tiles:loaded.size,kilometres:cruise.odometer/1000});
