// In survey flight the tour stays live. The car is an explicit seat change.
const JOIN=1.6;
function onWheels(){return rover?.mode==='drive'}
function setPhase(mode){
 const t=rover;t.mode=mode;t.car.stopped=0;
 $('orbit').dataset.phase=mode;
 const driving=onWheels();
 $('orbit').classList.toggle('driving',driving);
 $('destination').disabled=driving;
 toggle('groundHUD',driving);toggle('groundDeck',driving);
 toggle('toolsRow',driving);toggle('pilotRow',false);toggle('climbKeys',false);
 put('mission',driving?'月面观测车':mode==='landed'?'已着陆':'近地飞行');
 put('switchLabel','登船起飞');$('board').disabled=false;
 $('roverCam').disabled=false;$('returnOrbit').disabled=false;
 t.until=0;toggle('groundEvent',false);dirty=true;tourStatus=0;
}
function takeWheel(){
 const t=rover;if(!t||t.mode!=='landed')return;
 clearTravel();clearWheels();tour.autoV=0;playTour(false);t.cameraMix=0;
 if(t.unload)Object.assign(t.car,t.unload);
 t.unload=null;t.visited=true;setPhase('drive');
 roverView(false);driveHUD();saveCamp();fit();audio.tone(392,.14);
}
function returnToShip(orbit=false){
 const t=rover;
 if(!t||!onWheels())return;
 parkRover();setPhase('landed');
 if(tour.mode!==0)tourView(0);
 t.cameraMix=1;playTour(true);fit();
 tour.autoV=1;tour.goHeight=orbit?Math.max(2.5,tour.cruiseH||5):.026;
 t.watch=!orbit;audio.tone(392,.21);
}
function changeSeat(){if(onWheels())returnToShip();else descendAction()}
function climbBack(){
 if(onWheels()){returnToShip(true);return}
 if(!tour)return;
 if(rover){rover.watch=false;rover.target=null}
 tour.autoV=1;tour.goHeight=Math.max(2.5,tour.cruiseH||5);
 tour.landDest=null;tour.goal=null;playTour(true);
}
function descendAction(){
 if(!tour)return;
 if(rover?.mode==='landed'){takeWheel();return}
 if(tour.autoV||tour.landDest){
   tour.autoV=0;tour.targetH=tour.height;tour.goHeight=null;tour.nextLanding=null;tour.afterClimb=null;
   if(tour.landDest){tour.goal=null;tour.targetV=0;tour.landDest=null}
 }else{
   cancelPassage();tour.goal=null;tour.speed=tour.targetV=0;tour.autoV=-1;
   if(rover)rover.ship.speed=0;
   if(!rover&&!tour.descending)tour.cruiseH=Math.max(tour.height,2.5);
 }
 playTour(true);dirty=true;tourStatus=0;
}
function atlasLanding(dest){
 if(!tour||!dest)return;
 opened()?.close();cancelPassage();
 if(rover||tour.height<2.5){
   if(Luna.angle(tour.u,dest.u)*Luna.R<.002){if(rover?.mode!=='landed')descendAction();return}
   climbBack();tour.nextLanding=dest;return;
 }
 tour.landDest=dest;tour.autoV=0;tour.cruiseH=Math.max(2.5,tour.height);
 const dist=Luna.angle(tour.u,dest.u)*Luna.R;
 if(dist<.002){tour.landDest=null;descendAction();return}
 // Ease into the course without resetting heading, altitude or position.
 tour.goal=null;tour.targetV=0;tour.courseStart=tour.f;tour.courseTime=0;
 tour.targetH=Math.max(5,Math.min(45,tour.height));playTour(true);
}
function orbitPosition(t){
 const p=t.ship;
 tour.u=t.frame.point(p.x,p.z);
 const forward=t.frame.world([Math.sin(p.yaw),0,-Math.cos(p.yaw)]);
 tour.f=norm(sub(forward,scale(tour.u,dot(forward,tour.u))));
 tour.height=tour.targetH=p.h*.001;
 tour.speed=Math.abs(p.speed)*.001;
}
function liftHeight(m,sign,dt){
 // Integrate a bounded climb/sink rate. Near contact the rate falls to 1.2 m/s.
 const rate=.51+.51*O.smooth(9,42,m);
 return Math.max(0,(m+2.4)*Math.exp(sign*dt*rate)-2.4);
}
function localFlight(t,dt,k,sign){
 const p=t.ship;
 if(t.mode==='landed'&&sign<=0)return;
 if(t.mode==='landed'){setPhase('hover');p.speed=0;t.target=null}
 if(sign>0||k.left||k.right||k.faster||k.slower)t.target=null;
 const turn=Number(!!k.right)-Number(!!k.left),drive=Number(!!k.faster)-Number(!!k.slower);
 if(p.h>3.5&&!t.target){
   p.yaw+=turn*dt*1.04;
   const max=Math.min(32,Math.max(2.5,p.h*.36));
   p.speed=O.mix(p.speed,drive*max,1-Math.exp(-6*dt));
   if(Math.abs(p.speed)<.01)p.speed=0;
   const x=p.x+Math.sin(p.yaw)*p.speed*dt,z=p.z-Math.cos(p.yaw)*p.speed*dt;
   if(Math.hypot(x,z)<t.zone.radius-7){p.x=x;p.z=z;tour.dist+=Math.abs(p.speed)*dt*.001}
   else{p.speed=0;t.notice='勘察区边缘';t.until=performance.now()+1200}
 }else p.speed=0;
 if(p.h<=15&&p.h>0){
   const probe=t.probe;
   if(!probe||Math.hypot(probe.x-p.x,probe.z-p.z)>.12||Math.abs(probe.yaw-p.yaw)>.03||probe.rocks!==t.rocks){
     t.probe={x:p.x,z:p.z,yaw:p.yaw,rocks:t.rocks,aim:SiteFit.touchdown(t)};
   }
   const aim=t.probe.aim;
   t.preview={ok:!!aim&&Math.hypot(aim.dock.x-p.x,aim.dock.z-p.z)<.18,aim};
   if(sign<0){
     if(!t.target)t.target=aim;
     if(!t.target){
       t.notice='落点受阻 · 保持悬停';t.until=performance.now()+1400;tour.autoV=0;sign=0;
     }else{
       const d=t.target.dock,dx=d.x-p.x,dz=d.z-p.z,remaining=Math.hypot(dx,dz);
       const speed=Math.min(4.8,remaining*2.65);
       t.align=O.mix(t.align||0,speed,1-Math.exp(-dt*6));
       const move=Math.min(1,dt*t.align/Math.max(.00001,remaining));
       p.x+=dx*move;p.z+=dz*move;
       if(remaining>.06){
         const limit=Math.min(8,remaining*1.9);
         sign*=O.smooth(limit,limit+3.3,p.h);
       }
     }
   }else t.align=0;
 }else{t.preview=null;t.probe=null;t.align=0}
 if(sign)p.h=liftHeight(p.h,sign,dt);
 if(t.watch&&sign>0&&p.h>12){
   const a=t.car,dx=a.x-6.3*Math.cos(a.yaw)-p.x,dz=a.z-6.3*Math.sin(a.yaw)-p.z;
   const k=Math.min(1,dt*22/Math.max(.1,Math.hypot(dx,dz)));
   p.x+=dx*k;p.z+=dz*k;
 }
 if(sign>0&&tour.goHeight&&p.h>=tour.goHeight*1000){
   p.h=tour.goHeight*1000;tour.goHeight=null;tour.autoV=0;t.watch=false;tourStatus=0;
 }
 if(p.h<=.001&&sign<0&&t.target){
   t.preview=null;t.probe=null;p.h=0;t.dock=t.target.dock;p.x=t.dock.x;p.z=t.dock.z;
   t.unload=t.target.car;t.target=null;
   if(t.unload){Object.assign(t.car,t.unload);t.unload=null}
   t.visited=true;tour.autoV=0;tour.goHeight=null;setPhase('landed');saveCamp();audio.tone(523,.23);
 }
 orbitPosition(t);
 if(tour.height>=JOIN&&sign>0){
   const aim=tour.goHeight;releaseSurface();
   if(aim&&aim>tour.height){tour.goHeight=aim;tour.autoV=1}
   else if(!tour.autoV)tour.targetH=tour.height;
 }
}
function continuousStep(dt,k){
 const t=tour;
 const manual=Number(!!k.rise)-Number(!!k.sink);
 if(!manual&&t.verticalHeld){tourStatus=0;dirty=true}
 t.verticalHeld=!!manual;
 if(manual||k.left||k.right||k.faster||k.slower||k.boost){
   t.nextLanding=null;t.afterClimb=null;
   if(t.landDest){t.landDest=null;t.goal=null}
   if(manual){t.autoV=0;t.goHeight=null;if(rover)rover.watch=false}
 }
 if(t.nextLanding&&!rover&&t.height>=2.5){
   const dest=t.nextLanding;t.nextLanding=null;atlasLanding(dest);return;
 }
 if(t.landDest){
   if(!t.goal){
     const forward=Luna.toward(t,t.landDest.u);
     const right=norm(cross(t.courseStart,t.u));
     const turn=Math.atan2(dot(right,forward),dot(t.courseStart,forward));
     t.courseTime+=dt;
     t.f=Luna.turn(t.courseStart,right,turn*O.smooth(0,1,t.courseTime));
     t.speed*=Math.exp(-dt*5);
     if(t.courseTime>=1)Luna.to(t,{...t.landDest,height:Math.min(45,Math.max(5,t.height))});
   }else{
     Luna.step(t,dt);
     if(!t.goal){t.landDest=null;t.autoV=-1;t.targetV=0;t.descending=true}
   }
   dirty=true;return;
 }
 const dir=manual||t.autoV||0;
 if(rover){
   t.elapsed+=dt;
   if(dir>0)t.descending=false;
   localFlight(rover,dt,k,dir);
   if(dir||k.left||k.right||k.faster||k.slower||rover?.ship.speed||rover?.cameraMix||rover?.until>performance.now())dirty=true;
   return;
 }
 if(dir||t.height<2.5&&!t.goal){
   if(dir<0&&!t.descending){t.cruiseH=Math.max(2.5,t.height);t.descending=true}
   if(dir>0)t.descending=false;
   t.goal=null;t.destinationH=null;
   let h=liftHeight(t.height*1000,dir,dt)*.001;
   if(dir>0&&t.goHeight&&h>=t.goHeight){h=t.goHeight;t.autoV=0;t.goHeight=null;tourStatus=0}
   t.height=t.targetH=Math.min(3000,h);
   if(dir<0&&!k.faster&&!k.slower)t.speed=t.targetV=0;
   Luna.step(t,dt,{...k,rise:false,sink:false,boost:dir<0?false:k.boost});
   if(t.height<=JOIN&&dir<0)enterRover(false,true);
   dirty=true;
 }else{
   Luna.step(t,dt,k);
 }
}
function localCamera(t,origin,aspect){
 const a=t.car,p=t.ship,high=O.smooth(0,1,Math.log(Math.max(1,p.h/54))/Math.log(1450/54));
 const pad=Math.max(...Orbit.feet.map(([x,z])=>t.floor(...Ground.at(p,x,z))));
 const ship=[p.x,O.mix(pad,t.floor(p.x,p.z),O.smooth(0,3,p.h))+p.h,p.z];
 const view=vista(tour,aspect,aspect<1);
 const seat=O.smooth(0,1,t.cameraMix||0);
 const sy=O.mix(view.sy,aspect<1?.69:.476,seat),sx=sy*aspect;
 const slope=O.mix(.23,.78,O.smooth(0,1,Math.log1p(p.h/3)/3.2));
 const angle=tour.mode===2?view.pitch:O.mix((tour.mode===1?.12:slope)+tour.pitch,view.pitch,high);
 // Arc over the wings as the tracked subject moves between the two vehicles.
 const arc=4*seat*(1-seat),basePitch=O.mix(angle,t.top?Math.PI/2:t.pitch,seat);
 const pitch=clamp(O.mix(basePitch,Math.max(basePitch,.99),arc*arc),-1.38,Math.PI/2);
 const dir=p.yaw+tour.look,delta=a.yaw+t.look-dir;
 const yaw=dir+seat*Math.atan2(Math.sin(delta),Math.cos(delta));
 const f=[Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
 const right=[Math.cos(yaw),0,Math.sin(yaw)],up=cross(right,f);
 const focus=add(scale(add(ship,[0,3.26,0]),1-seat),scale(add(origin,[0,1.41,0]),seat));
 const dist=tour.mode!==0?0:O.mix(18,aspect<1?19:24,O.smooth(0,32,p.h))*Math.max(1,.62/sx);
 const range=O.mix(dist,(t.top?19:8.8)*t.zoom*Math.max(1,.49/sx),seat)+arc*(6+.3*Math.hypot(ship[0]-a.x,ship[2]-a.z));
 const previewWeight=t.mode==='hover'?O.smooth(0,2,p.h)*(1-O.smooth(15,30,p.h)):0;
 const eye=add(sub(focus,scale(f,range)),scale(up,range*sy*(.211-.39*previewWeight)*(1-seat)));
 if(seat>.5){
   // Continuous obstruction test and critically damped boom.
   const d=t.dock,ray=sub(eye,focus),dx=d.x-focus[0],dz=d.z-focus[2];
   const run=Math.hypot(ray[0],ray[2]),along=(dx*ray[0]+dz*ray[2])/Math.max(run,.001);
   const side=Math.abs(dx*ray[2]-dz*ray[0])/Math.max(run,.001);
   const gate=O.smooth(.5,.93,seat)*O.smooth(0,2,along)*(1-O.smooth(3.8,7.7,side))*(1-O.smooth(5,9,focus[1]+along*ray[1]/Math.max(run,.001)-ship[1]));
   const tangent=Math.sqrt(Math.max(.1,32-side*side));
   const desired=1-gate*(1-clamp((along-tangent-.5)/Math.max(.01,run),.31,1));
   const dt=Math.min(.08,t.frameDt||.016),rate=desired<(t.arm??1)?19:9;
   const delta=(t.arm??1)-desired,slope=(t.armV||0)+rate*delta,decay=Math.exp(-rate*dt);
   t.arm=desired+(delta+slope*dt)*decay;
   t.armV=((t.armV||0)-rate*slope*dt)*decay;
   t.pullMoving=Math.abs(t.arm-desired)+Math.abs(t.armV)>.001;
   eye.splice(0,3,...add(focus,scale(ray,t.arm)));
   eye[1]+=(1-t.arm)*1.3;
 }else{t.arm=1;t.armV=0;t.pullMoving=false}
 eye[1]=Math.max(t.floor(eye[0],eye[2])+.67,eye[1]);
 return {eye,f,right,up,ship,sx,sy};
}
