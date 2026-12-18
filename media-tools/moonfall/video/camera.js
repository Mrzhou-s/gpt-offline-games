// Director's rig for the standalone film. All distances in metres except the orbital views (km).
// This function is embedded in the exported page's private closure, never in index.html.
async function startCamera(width,height){
 backToDeck();await enterTour(false);playTour(false);quality.choice='high';quality.apply(false);
 const canvas=$('space'),g=renderer.g,dt=1/120,S=Orbit.smooth,M=Orbit.mix;
 const landing=B.fly(getWorld(0)),frames=landing.frames;
 let now=0,groundTime=0,driving=0,button='',hitFrame=null,issued=0;
 const rig=(origin,ship,angle,pitch,d,sy,x=0,y=0)=>{
   const sx=sy*width/height;
   const f=[Math.sin(angle)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch)];
   const right=[Math.cos(angle),0,Math.sin(angle)],up=cross(right,f);
   const eye=sub(origin,scale(add(f,add(scale(right,x*sx),scale(up,y*sy))),d));
   eye[1]=Math.max(eye[1],rover.floor(eye[0],eye[2])+.23);
   return {eye,f,right,up,ship,sx,sy};
 };
 const oldCamera=localCamera;
 localCamera=(t,origin,ratio)=>{
   const cam=oldCamera(t,origin,ratio),{ship}=cam,a=t.car,h=t.ship.h,alpha=a.yaw;
   const car=add(origin,[0,1.12,0]),pod=add(ship,[0,3.15,0]);
   if(now>=27.5&&now<30.25){
     const k=(now-27.5)/2.75;
     const shot=rig(pod,ship,-.68+.87*k,-.035+.054*k,17-3*k,.382,-.14+.15*k,-.01);
     const w=S(.59,1,k);
     const eye=add(scale(shot.eye,1-w),scale(cam.eye,w)),f=norm(add(scale(shot.f,1-w),scale(cam.f,w)));
     const right=norm(cross(f,Y)),up=cross(right,f);
     return {eye,f,right,up,ship,sx:M(shot.sx,cam.sx,w),sy:M(shot.sy,cam.sy,w)};
   }
   if(now>=35&&now<37.5){
     const k=(now-35)/2.5;
     return rig(add(origin,[0,.77,0]),ship,alpha+1.92-.83*k,.08+.079*k,4.2+.78*k,.361,.08-.22*k,0);
   }
   if(now>=37.5&&now<40){
     const k=(now-37.5)/2.5;
     return rig(car,ship,alpha+.13+.48*k,1.16+.29*k,8+9*k,.46,-.11,.32);
   }
   if(now>=40&&now<42.5){
     const k=(now-40)/2.5;
     return rig(add(origin,[0,1.45,0]),ship,alpha+.48-.57*k,.27-.08*k,11.3-1.26*k,.418,-.105,.05);
   }
   if(now>=42.5&&now<47.5){
     const k=(now-42.5)/7.5, rise=S(0,.45,k);
     const center=M(0,.48,rise);
     const middle=add(scale(add(origin,[0,1.45,0]),1-center),scale([t.dock.x,2,t.dock.z],center));
     return rig(middle,ship,alpha-.09+.56*rise-.4*k,.19+1.28*rise,10.04+43*rise+6*k+S(.44,.78,k)*8,.418+.093*rise,-.105*(1-rise),.05*(1-rise));
   }
   return cam;
 };
 function begin(){
   // B: automatic descent from the actual tour at the Earthrise lookout.
   const s=Luna.sights[9];Luna.place(tour,s.lat,s.lon,79);
   tour.height=tour.targetH=42;tour.speed=tour.targetV=0;tour.sun=Luna.sun(0);
   tour.mode=0;tour.tide=false;tideEnabled=true;tour.elapsed=15;
   descendAction();
 }
 function playTick(t){
   if(t>=30.25&&issued===0){
     if(rover?.mode!=='landed')throw Error('No touchdown: '+tour.height);
     takeWheel();issued++;
   }
   if(t>=40.5&&issued===1){pickInstrument(0);equipment(false);issued++}
   if(t>=41.23&&issued===2){pickInstrument(1);equipment(false);issued++}
   if(t>=42.5&&issued===3){changeSeat();pure=true;issued++}
   if(t>=47.5&&issued===4){climbBack();issued++}
   if(onWheels()){
     const k={forward:t>=31.65&&t<38.42,left:t>=33.4&&t<33.91||t>=37.42&&t<38.27,right:t>=35.12&&t<35.93,brake:t>=38.42};
     button=k.brake?'SPACE':k.left?'W + A':k.right?'W + D':k.forward?'W':'';
     Ground.step(rover.car,dt,k,rover.floor,rover.zone.radius,rover.dock,rover.rockQuery);
     rover.cameraMix=Math.min(1,rover.cameraMix+dt*.71);
     tour.elapsed+=dt;
     updateSurfaceFX(rover,dt,k.brake);
     driving=rover.car.distance;
   }else{
     button='';
     continuousStep(dt,{});
     if(rover){
       if(rover.mode==='landed'&&hitFrame===null)hitFrame=t;
       rover.cameraMix=Math.max(0,rover.cameraMix-dt*1.1);
       updateSurfaceFX(rover,dt);
     }
   }
 }
 function game(sec){
   // Fixed 120 Hz, ramp the first part of descent only. No position keyframes.
   const end=Math.round((sec-20)*120);
   while(groundTime<=end){
     const t=20+groundTime/120;
     if(!groundTime)begin();
     playTick(t);
     if(t<23.4)playTick(t);
     if(t>=47.5){playTick(t);playTick(t);}
     groundTime++;
   }
 }
 function orbit(t){
   const a=Luna.create();a.elapsed=t+3;a.cinema=true;a.mode=1;
   if(t<5){
     const k=t/5;
     Luna.place(a,-13+6*k,132-23*k,58+17*k);
     a.height=2700-410*k;a.sun=Luna.normal(33,-127);a.pitch=-.06+.055*k;a.zoom=1.06-.21*k;
   }else if(t<10){
     const k=(t-5)/5;
     Luna.place(a,-19.7,-106.7+15*k,79);a.height=44-k*9;
     a.zoom=.58+.08*k;a.look=.12-.05*k;a.pitch=-.067-.058*k;
   }else if(t<15){
     const k=(t-10)/5;
     Luna.place(a,-19.7,-101+10*k,79);a.height=42-21*k;a.mode=0;
     a.zoom=1;a.speed=64;a.tide=true;a.pitch=-.204-.078*k;
     a.look=-.32+.44*k;a.offset=.12-.31*k;a.pull=1.55-.74*S(0,1,k);a.bank=.16*Math.sin(k*5.4);
   }else if(t<17.5){
     const k=(t-15)/2.5;
     Luna.place(a,4,-176+6*k,89);a.height=50-19*k;a.speed=65;a.mode=0;a.sun=Luna.normal(-21,-105);
     a.tide=true;a.look=.56-.48*k;a.bank=-.27+.32*k;a.pitch=-.22;a.pull=.75+.61*k;a.offset=.14;
   }else if(t<20){
     const k=(t-17.5)/2.5;
     const s=frames[Math.floor((frames.length-1)*(.36+.48*k))];
     const shot=k<.5?{fov:.365,d:13+4.9*k,yaw:-.94+1.76*k,pitch:-.08+.29*k,x:-.23+.39*k,y:.035}:
       {fov:.412,d:20+11*k,yaw:-.17+.62*k,pitch:.145+.71*k,x:-.3+.28*k,y:.063};
     renderer.render(s,{mode:0,yaw:0,pitch:0,zoom:1,shot},s.n/120);return;
   }else if(t<55){
     const k=(t-50)/5;
     Luna.place(a,-19.7,-101.2+12*k,79);a.height=42+32*k;a.mode=0;a.speed=49*S(0,.16,k);a.cinema=false;a.elapsed=tour.elapsed+(t-50);
     a.tide=true;a.look=-.18+.63*k;a.pitch=-.096-.16*S(0,.64,k);a.offset=-.27*Math.sin(3.3*k);
     a.pull=1.-.44*Math.sin(k*3.14)+.34*k;a.bank=.17*Math.sin(5*k);
   }else{
     const k=(t-55)/5;
     Luna.place(a,-19.7,-92+5*k,80);a.height=39+11*k;a.pitch=-.27-.06*k;
     a.look=-.245+.052*k;a.zoom=.83-.035*k;a.tide=false;
   }
   globe.draw(a);
 }
 function draw(frame){
   const t=now=frame/30;
   if(t>=20&&t<50)game(t);
   // Tour & seat switches call fit(). The film uses a fixed 2:1 gate.
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   if(t<20||t>=50)orbit(t);
   else{
     if(t<27.5){
       const u=S(20,24,t);
       tour.pitch=.14+.41*u-.34*S(24.75,27.65,t);tour.look=-.24+.44*u;
     }else if(t>=27.5&&t<42.5){
       tour.pitch=.14;tour.look=.17;
       rover.look=.19-.43*S(31.6,35,t);rover.pitch=.23-.064*S(31,34,t);rover.zoom=.84;
     }else if(t>=42.5){
       tour.pitch=.16-.256*S(47.5,50,t);tour.look=.13-.31*S(47.5,50,t);
       if(rover){rover.pitch=.19;rover.look=-.35;rover.zoom=.94}
     }
     if(rover){rover.frameDt=1/30;rover.view.draw(rover)}
     else globe.draw(composeSky(tour));
   }
   const car=rover?.car;
   let route,marks;
   // Project the wheel paths and instruments into the exact recording lens.
   if(t>=40&&t<47.5){
     const r=rover,{origin}=Ground.wheels(car,r.floor);
     const c=localCamera(r,origin,width/height);
     const project=(x,z,above=0)=>{
       const d=sub([x,r.floor(x,z)+above,z],c.eye),range=dot(d,c.f);
       return [Math.round(9600*(1+dot(c.right,d)/(range*c.sx)))/10,Math.round(4800*(1-dot(c.up,d)/(range*c.sy)))/10];
     };
     marks=car.items.map(item=>project(item.x,item.z,.06));
     if(t>=43.7)route=car.tracks.filter((p,i)=>i%2===0).map(([x,z])=>project(x,z,.028)).reverse();
   }
   return {frame,marks,route,alt:tour.height*1000,mode:rover?.mode||'orbit',distance:driving,speed:car?.speed||0,
     gear:car?.items.length||0,button,hitFrame,x:car?.x,z:car?.z,yaw:car?.yaw,lat:Luna.geo(tour.u).lat,lon:Luna.geo(tour.u).lon,
     gl:g.getError(),img:canvas.toDataURL('image/jpeg',.967)};
 }
 window.renderShots=list=>list.map(draw);
}
