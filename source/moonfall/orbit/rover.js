// A survey area is indexed by its lunar coordinates. The suspended flight
// remains separate, including its course, view, velocity and timeline.
let rover=null;
const camps=new Map(),campPrefix='moonfall:camp:1.1:',legacyCamp='moonfall:camp:1:',lastCamp=campPrefix+'last';
const instruments=['标旗','信标','天线'];
const roverKeys={KeyW:'forward',ArrowUp:'forward',KeyS:'reverse',ArrowDown:'reverse',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'brake'};
const wheelInput=new Map();
function saveCamp(){
 if(!rover||!rover.visited)return;
 const {key,car,lat,lon}=rover;
 const data={lat,lon,dock:rover.dock,car:{...car,speed:0,steer:0,stopped:0}};
 camps.set(key,data);
 try{
   localStorage.setItem(campPrefix+key,JSON.stringify(data,(k,v)=>typeof v==='number'&&k!=='lat'&&k!=='lon'?Math.round(v*1000000)/1000000:v));
   localStorage.setItem(lastCamp,key);
 }catch{put('campSave','本次会话')}
}
function readCamp(key){
 if(camps.has(key))return camps.get(key);
 try{
   const d=JSON.parse(localStorage.getItem(campPrefix+key)||localStorage.getItem(legacyCamp+key));
   const a=d.car,r=Sectors.at(d).radius;
   if([d.lat,d.lon,a.x,a.z,a.yaw,a.roll,a.distance].every(Number.isFinite)&&Math.hypot(a.x,a.z)<=r+.01&&
      a.tracks.length<=1800&&a.tracks.every(p=>p.length===3&&p.every(Number.isFinite)&&Math.hypot(p[0],p[1])<r+1)&&
      a.items.length<=24&&a.items.every(p=>Number.isInteger(p.type)&&instruments[p.type]&&Number.isFinite(p.yaw)&&Math.hypot(p.x,p.z)<r+2))return d;
 }catch{}
}
function clearWheels(){
 wheelInput.clear();
 document.querySelectorAll('[data-drive]').forEach(b=>b.classList.remove('held'));
 if(rover){rover.car.speed=0;rover.car.steer=0;Ground.motion(rover.car).slip=0;dirty=true}
}
function parkRover(){clearWheels();saveCamp()}
function roverView(top=false){
 if(!rover)return;
 Object.assign(rover,{top,look:0,pitch:rover.mode==='hover'?1.16:.135,zoom:1});pressed($('roverCam'),top);put('roverCamLabel',top?'跟随':'俯视');dirty=true;
}
function enterRover(restore=false,approach=!restore){
 if(!tour||rover||dead)return;
 let previous;
 if(restore)try{previous=readCamp(localStorage.getItem(lastCamp)||localStorage.getItem(legacyCamp+'last'))}catch{}
 if(restore){
   cancelPassage();
   Luna.place(tour,previous?.lat??-19.7,previous?.lon??-79,79);tour.speed=tour.targetV=0;
 }
 cancelPassage();tour.goal=null;tour.speed=tour.targetV=0;tour.arrived='';
 const geo=Luna.geo(tour.u);
 const keyOf=v=>Number(v.lat.toFixed(7))+','+Number(v.lon.toFixed(7));
 let key=keyOf(geo),record=readCamp(key);
 const recent=tour.lastSite;
 if(!record&&recent&&Luna.angle(tour.u,recent.normal)*Luna.R*1000<recent.radius-8){
   key=recent.key;record=readCamp(key);
   if(!record)key=keyOf(geo);
 }
 const {lat,lon}=record||geo,car=record?.car||Ground.create();
 const frame=surveyFrame({lat,lon}),{normal,east,south}=frame;
 const sun=frame.local(tour.sun||Luna.sun(tour.light));
 const zone=Sectors.at({lat,lon});
 const seed=Math.round((lat+90)*100)*36001+Math.round((lon+180)*100);
 const terrain=Ground.build(seed,zone,sampledLunarSurface(frame));
 const view=new SurfaceView(renderer,terrain,zone.radius);
 if(!approach){if(pure)hideUI(false);playTour(false);tour.autoV=0;tour.goHeight=null;tour.landDest=null;tour.nextLanding=null;tour.afterClimb=null}
 rover={frame,pitch:.135,look:0,zoom:1,top:false,cameraMix:0,visited:!!record||!approach,key,lat,lon,car,zone,rocks:terrain.rocks,rockQuery:Ground.rockIndex(terrain.rocks),normal,east,south,sun,floor:terrain.floor,view,type:0,nextSave:0,until:0};
 rover.dock=record?.dock&&Math.hypot(record.dock.x,record.dock.z)<zone.radius-6?{...record.dock,r:SiteFit.ship.r}:{...SiteFit.ship};
 rover.ship={x:rover.dock.x,z:rover.dock.z,yaw:rover.dock.yaw||0,h:0,speed:0};
 if(approach){
   const pos=frame.position(tour.u),forward=frame.local(tour.f);
   Object.assign(rover.ship,pos,{h:tour.height*1000,yaw:Math.atan2(forward[0],-forward[2]),speed:tour.speed*1000});
 }
 if(!record){car.yaw=1.19;if(approach){
   const yaw=rover.ship.yaw;car.yaw=yaw;
   car.x=-10*Math.cos(yaw);car.z=-10*Math.sin(yaw);
 }}
 if(!SiteFit.clearLane(car,rover,rover.dock)){
   const origin={x:car.x,z:car.z};
   outer:for(let ring=1;ring<20;ring++)for(let j=0;j<16;j++){
     const trial={...car,x:origin.x+ring*Math.cos(j*TAU/16),z:origin.z+ring*Math.sin(j*TAU/16)};
     if(Math.hypot(trial.x,trial.z)<zone.radius-3&&SiteFit.clearLane(trial,rover,rover.dock)){
       car.x=trial.x;car.z=trial.z;break outer;
     }
   }
 }
 if(SiteFit.obstacle(car,[],rover.dock)){
   const d=Math.hypot(rover.dock.x,rover.dock.z);
   car.x=rover.dock.x-(d>1?9*rover.dock.x/d:9);car.z=rover.dock.z-(d>1?9*rover.dock.z/d:0);
 }
 const existing=car.items;car.items=[];
 for(const original of existing){
   const o=SiteFit.place(rover,original.type,original);
   if(o)car.items.push(o);
 }
 put('campLocation',prettyCoords({lat,lon}));put('campSave','');
 put('campName',zone.name+' · '+zone.radius+' m');
 pickInstrument(0);setPhase(approach?'hover':'drive');
 if(!approach){tour.cruiseH=5;rover.cameraMix=1;orbitPosition(rover);roverView();saveCamp();driveHUD();fit()}
 lastRaf=performance.now();
}
function releaseSurface(){
 if(!rover)return;
 const {view,visited,key,normal,zone}=rover;
 if(visited)tour.lastSite={key,normal,radius:zone.radius};
 parkRover();view.dispose();rover=null;
 delete $('orbit').dataset.phase;
 $('orbit').classList.remove('driving');toggle('groundHUD',false);toggle('groundDeck',false);
 $('destination').disabled=false;
 put('mission','环月巡游');tourStatus=0;dirty=true;
}
function announceGround(str){
 put('groundEvent',str);rover.until=performance.now()+2250;
 toggle('groundEvent',true);
}
function pickInstrument(index){
 rover.type=index;
 for(const b of document.querySelectorAll('[data-prop]'))pressed(b,+b.dataset.prop===index);
}
function nearestEquipment(a){
 let best=-1,d=6;
 a.items.forEach((o,i)=>{const r=Math.hypot(o.x-a.x,o.z-a.z);if(r<d){best=i;d=r}});
 return best;
}
function equipment(remove){
 if(!rover||rover.mode!=='drive')return;
 const a=rover.car;
 if(remove){
   const i=nearestEquipment(a);
   if(i<0){announceGround('6 米内没有设备');return}
   const [obj]=a.items.splice(i,1);
   announceGround('已回收 · '+instruments[obj.type]);
 }else{
   if(a.items.length>=24){announceGround('本站设备已满');return}
   const next=SiteFit.place(rover,rover.type);
   if(!next){announceGround('周围空间不足');return}
   a.items.push(next);announceGround('已布设 · '+instruments[rover.type]);
 }
 a.stopped=0;audio.tone(remove?360:615,.19);dirty=true;driveHUD();saveCamp();
}
function roverKey(e){
 if(!rover||opened())return;
 const k=e.code;
 if(rover.mode!=='drive'&&['KeyQ','KeyE'].includes(k)){wheelInput.set(k,k==='KeyQ'?'down':'up');e.preventDefault();return}
 if(roverKeys[k]){e.preventDefault();wheelInput.set(k,roverKeys[k]);return}
 const fn={KeyF:()=>equipment(false),KeyX:()=>equipment(true),KeyC:()=>{if(!$('roverCam').disabled)roverView(!rover.top)},
   KeyJ:photo,KeyP:()=>hideUI(!pure),KeyR:()=>roverView(false),KeyB:changeSeat,KeyT:climbBack,
   Escape:()=>pure?hideUI(false):climbBack,Digit1:()=>pickInstrument(0),Digit2:()=>pickInstrument(1),Digit3:()=>pickInstrument(2)}[k];
 if(fn){e.preventDefault();if(!e.repeat)fn()}
}
function groundGuidance(t,now){
 const a=t.car,m=Ground.motion(a),hit=m.impact,near=nearestEquipment(a);
 const ready=SiteFit.boarding(a,t.dock);
 $('board').classList.toggle('boarding',ready);
 $('removeDevice').classList.toggle('inReach',near>=0);
 if(hit&&now>=(t.soundAfter||0)){
   if(audio.enabled){audio.tone(83,.116);audio.tone(54,.165,.032)}
   t.soundAfter=now+420;
   t.flash=hit.o;t.flashUntil=now+960;
   if(hit.frontal&&hit.strength>.93&&now>=(t.warningAfter||0)){
     t.warning=hit.label+' · 请绕行';t.warnUntil=now+1650;t.warningAfter=now+4400;
   }
 }
 const text=ready?'已进入登船区':now<t.warnUntil?t.warning:
   near>=0?'可回收 · '+instruments[a.items[near].type]:
   m.near&&m.near.d<1.55?'近距缓行':'';
 put('proximity',text);toggle('proximity',!!text);
}
function driveHUD(){
 const a=rover.car,i=nearestEquipment(a),p=rover.ship,air=rover.mode!=='drive';
 if(rover.mode==='hover')put('airPhase',(Math.abs(p.speed)>.1?'低飞':'悬停')+' · '+fmt(p.speed)+' m/s');
 put('groundSpeed',air?fmt(p.h)+' m':(a.speed<0?'−':'')+fmt(a.speed)+' m/s');
 put('groundMileage',fmt(a.distance,0)+' m');
 put('groundCount',a.items.length+' / 24');
 put('groundBearing',String((Math.round((air?p.yaw:a.yaw)/Luna.D)%360+360)%360).padStart(3,'0')+'°');
 $('removeDevice').disabled=i<0;
 $('removeDevice').title=i<0?'回收范围 6 米':'回收最近的'+instruments[a.items[i].type];
 const canvas=$('campMap'),c=canvas.getContext('2d');
 c.clearRect(0,0,248,248);c.save();c.translate(124,124);
 c.lineWidth=1.5;
 for(const rad of [55,113]){c.strokeStyle='#daeefa4a';c.beginPath();c.arc(0,0,rad,0,TAU);c.stroke()}
 const mapScale=113/rover.zone.radius;
 c.scale(mapScale,mapScale);
 c.fillStyle='#ffb365';const pad=rover.ship;
 c.fillRect(pad.x-4/mapScale,pad.z-4/mapScale,8/mapScale,8/mapScale);
 c.strokeStyle='#b0cdda';c.lineWidth=1.7/mapScale;c.beginPath();
 let prev;
 for(const p of a.tracks){
   if(!prev||Math.hypot(p[0]-prev[0],p[1]-prev[1])>1)c.moveTo(p[0],p[1]);else c.lineTo(p[0],p[1]);
   prev=p;
 }
 c.stroke();
 for(const obj of a.items){c.fillStyle=['#ffaf68','#70ffd6','#f5e4af'][obj.type];c.fillRect(obj.x-3/mapScale,obj.z-3/mapScale,6/mapScale,6/mapScale)}
 if(rover.flash&&performance.now()<rover.flashUntil){
   const k=(rover.flashUntil-performance.now())/960;
   c.strokeStyle='#ffb369';c.lineWidth=3/mapScale;c.globalAlpha=.4+.6*k;
   c.beginPath();c.arc(rover.flash.x,rover.flash.z,(10+7*(reduced?0:Math.sin(k*Math.PI*2)**2))/mapScale,0,TAU);c.stroke();c.globalAlpha=1;
 }
 c.translate(a.x,a.z);c.rotate(a.yaw);c.scale(.9/mapScale,.9/mapScale);c.fillStyle='#90ebff';
 c.beginPath();c.moveTo(0,-12);c.lineTo(8,8);c.lineTo(0,4);c.lineTo(-8,8);c.fill();c.restore();
}
function groundFrame(dt,now){
 if(opened())return;
 const a=rover.car,m=Ground.motion(a);
 rover.frameDt=dt;
 if(rover.flash||rover.warning||rover.pullMoving){
   if(now>=rover.flashUntil)rover.flash=null;
   if(now>=rover.warnUntil)rover.warning='';
   dirty=true;
 }
 m.impact=null;
 if(rover.cameraMix<1){rover.cameraMix=Math.min(1,rover.cameraMix+dt*1.1);dirty=true}
 if(tideEnabled&&!reduced){tour.elapsed+=dt;if(now-lastDraw>=50)dirty=true}
 if(now>rover.until)toggle('groundEvent',false);
 const pressedKeys={};
 for(const key of wheelInput.values())pressedKeys[key]=true;
 if(a.speed||wheelInput.size||Math.abs(a.steer)>.001||Math.abs(m.slip)>.003||Math.abs(m.bounce)+Math.abs(m.kick)>.001||m.grit>0){
   const edge=Ground.step(a,dt,pressedKeys,rover.floor,rover.zone.radius,rover.dock,rover.rockQuery);
   if(edge==='勘察区边缘'&&now>=(rover.warningAfter||0)){
     rover.warning='勘察区边缘';rover.warnUntil=now+1500;rover.warningAfter=now+4200;
   }
   dirty=true;
   if(now>rover.nextSave||(!a.speed&&!wheelInput.size&&rover.wasDriving)){saveCamp();rover.nextSave=now+2500}
   rover.wasDriving=!!a.speed;
 }
 if(updateSurfaceFX(rover,dt,pressedKeys.brake))dirty=true;
 if(!dirty)return;
 groundGuidance(rover,now);rover.view.draw(rover);driveHUD();dirty=false;lastDraw=now;
}
function campList(){
 const keys=new Set(camps.keys());
 try{
   for(let i=0;i<localStorage.length;i++){
     const key=localStorage.key(i);
     for(const prefix of [campPrefix,legacyCamp])if(key?.startsWith(prefix)&&key!==prefix+'last')keys.add(key.slice(prefix.length));
   }
 }catch{}
 const el=$('campList');el.replaceChildren();
 for(const key of keys){
   const d=readCamp(key);if(!d)continue;
   const b=document.createElement('button');
   b.textContent=prettyCoords(d)+' · '+d.car.items.length+' 件设备';
   b.onclick=()=>{
     $('moonMap').close();cancelPassage();
     if(rover)releaseSurface();
     Luna.place(tour,d.lat,d.lon,79);tour.speed=tour.targetV=0;playTour(false);enterRover(false,false);
   };
   el.appendChild(b);
 }
 toggle('campGroup',!!el.childElementCount);
}
function bindGround(){
 $('deploy').onclick=descendAction;
 $('launchRover').onclick=async()=>{backToDeck();await enterTour(false);if(tour)enterRover(true)};
 $('returnOrbit').onclick=climbBack;
 $('resumeOrbit').onclick=climbBack;
 $('board').onclick=changeSeat;
 $('landHere').onclick=()=>atlasLanding(selectedPlace);
 $('landDrive').onclick=async()=>{
   const dest=Luna.sights[[2,0,7][w.site]];
   await enterTour(false);
   if(tour){Luna.place(tour,dest.lat,dest.lon,79);tour.height=tour.targetH=0;enterRover(false,false)}
 };
 $('roverCam').onclick=()=>roverView(!rover.top);
 $('groundPhoto').onclick=photo;$('groundClean').onclick=()=>hideUI(true);
 $('addDevice').onclick=()=>equipment(false);$('removeDevice').onclick=()=>equipment(true);
 for(const b of document.querySelectorAll('[data-prop]'))b.onclick=()=>pickInstrument(+b.dataset.prop);
 for(const b of document.querySelectorAll('[data-drive]')){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);wheelInput.set(e.pointerId,b.dataset.drive);b.classList.add('held')};
   for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>{wheelInput.delete(e.pointerId);b.classList.remove('held')});
   b.oncontextmenu=e=>e.preventDefault();
 }
 window.addEventListener('pagehide',saveCamp);
}
