import {makeExcursion} from './roam/scene.js';
import {ecology} from './nature.js';
import {overhead} from './expedition.js';
import {viewport} from './viewport.js';
import {atmosphere} from './weather.js';
import {makeLens} from './lens.js';
import * as T from 'three';
import {TAU,PI,sin,cos,clamp,smooth,lerp,damp,add,sub,mix,mul,dispose,vec} from './core.js';
import {makeRoute} from './route.js';import {loadSky,makeSky} from './sky.js';import {makeCar} from './car.js';import {makeWorld,loadSurfaces} from './world.js';import {makeFX} from './fx.js';import {motors,paints} from './data.js';
export function makeView(canvas,prefs){
 const render=new T.WebGLRenderer({canvas,antialias:false,depth:false,stencil:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 const lens=makeLens(render,prefs);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.069,700),skies=[];let life,air,still=null,twins=[],sky,world,route,cars=[],hero,fx,ghost,pan,orbit=-.785,rotating=false,spin=0,angle=0,tilt=0,blendTime=0,shake=0,night=0,anim=0,zoom=0;
 function resize(){lens.budget.reset();let w=Math.max(1,viewport.width),h=Math.max(1,viewport.height),pr=Math.min(devicePixelRatio||1,[.83,1.34,2][prefs.quality],Math.sqrt([1200000,2320000,4420000][prefs.quality]/(w*h)));render.setDrawingBufferSize(w,h,pr);cam.aspect=w/h;cam.updateProjectionMatrix()}
 function clear(){still=null;world?.clear();for(let o of [...scene.children])dispose(o);cars=[];twins=[];hero=ghost=fx=sky=world=null}
 async function prepare(index,show,race=null,display=prefs.car){
  lens.budget.reset();const compact=matchMedia('(pointer:coarse)').matches||prefs.quality===0||(navigator.deviceMemory&&navigator.deviceMemory<=4);
  const book=race?.route.book??prefs.book??0,secret=book===2,key=index+(secret?3:0);
  clear();
  // Bound the panorama cache when touring all six environments on a phone.
  for(let i=0;i<skies.length;i++)if(i!==key&&skies[i]&&(compact||Math.floor(i/3)!==Math.floor(key/3))){
   skies[i].dispose();skies[i]=null;
  }
  if(!skies[key])skies[key]=await loadSky(key,Math.min(compact?4096:8192,render.capabilities.maxTextureSize));
  pan=skies[key];await loadSurfaces(index,secret);route=race?.route||makeRoute(index,book);night=[0,.22,1][index];
  sky=makeSky(pan,index,secret);world=makeWorld(route,pan,show);air=atmosphere(index,secret,world.uniforms);life=ecology(route);scene.add(sky.g,world.group,air.obj,life.group);world.update(show?-65:0,0,prefs.quality>0);
  swap(race?.vehicle??display);orbit=[-.752,2.37,2.33][index];angle=0;tilt=0;blendTime=0;shake=0;anim=0;zoom=0;
  if(race){fx=makeFX(route,race.vehicle);scene.add(fx.group);for(let a of race.ai){let c=makeCar(a.car,paints[a.livery][1],[3,1,3,0,2,3,1][a.tag],pan,false);scene.add(c.root);cars.push(c)}
   if(race.players){let id=race.players[1].vehicle,alt=prefs.paint[id],body=makeCar(id,paints[alt===prefs.paint[race.vehicle]?alt===2?1:2:alt][1],prefs.stripe[id],pan),fx2=makeFX(route,id);scene.add(body.root,fx2.group);twins=[{body:hero,fx},{body,fx:fx2}].map(row=>({...row,angle:0,tilt:0,zoom:0,shake:0}))}
   if(race.best?.trace&&race.mode==='time'){ghost=makeCar(race.best.car??0,0x02d2fe,1,pan,false);ghost.uni.echo.value=1;ghost.mat.transparent=true;ghost.mat.depthWrite=false;ghost.base.visible=false;scene.add(ghost.root)}
  }
 }
 function swap(id){if(!pan)return;if(hero)dispose(hero.root);hero=makeCar(id,paints[prefs.paint[id]][1],prefs.stripe[id],pan);scene.add(hero.root);hero.root.position.set(...route.xyz(-65,[.61,.47,-.45][route.index],.01));hero.update(0,0,0,0,0,0,night,0)}
 function pose(c,p,dt,player=false){let o=route.at(p.d),d=p.d;
   c.root.position.set(o.x+cos(o.a)*p.x,o.y+o.b*p.x+.012,o.z+sin(o.a)*p.x);
   c.root.rotation.set(Math.atan(o.h),-o.a,Math.atan(o.b),'YXZ');c.root.rotateY(-p.angle);c.chassis.position.y=player?Math.sin(d*1.46)*.004:0;
   c.update(dt,p.v,p.steer||p.angle*1.9,player?clamp((p.steer*.022+p.vy*.002)*clamp(p.v*.066),-.047,.047):p.angle*.12,p.brake||0,p.boost,night,route.tunnel(d))
 }
 function position(x,y,z,offX,offY,fov){let a=cam.aspect;cam.fov=fov;cam.updateProjectionMatrix();cam.position.copy(hero.root.position).add(new T.Vector3(x,y,z));cam.lookAt(hero.root.position.clone().add(new T.Vector3(0,.67,0)));cam.rotateY(Math.atan(offX*2*a*Math.tan(fov*PI/360)));cam.rotateX(Math.atan(offY*2*Math.tan(fov*PI/360)))}
 function menu(t,dt,garage){let aspect=cam.aspect,portrait=aspect<1.07,move=prefs.motion?1:0;
  if(still){
   const {yaw,distance,height,lead}=still;
   hero.root.rotation.y=[0,-.155,.54][route.index];
   // Zoom with focal length, not a camera translation through the roadside wall.
   const radius=Math.min(distance,(route.w-.42-Math.abs(hero.root.position.x))/Math.max(.1,Math.abs(sin(yaw))));
   const vfov=2*Math.atan(Math.tan(PI*29/360)*Math.max(1,1.61/aspect)*distance/radius)*180/PI;
   let by=clamp(height,-.01,4.7);
   position(sin(yaw)*radius,by,cos(yaw)*radius,lead,aspect<1?.005:.083,clamp(vfov,26,113));
   hero.update(0,0,.061,0,0,0,night,0);return;
  }
  hero.root.rotation.y=0;
  anim=damp(anim,garage?1:0,6,dt);if(!garage){orbit=damp(orbit,[-.752,2.37,2.33][route.index],5,dt);spin=0}else if(!rotating){orbit+=spin*dt;spin=damp(spin,0,4.1,dt)}
  let intro=move*(1-smooth(clamp(blendTime/.9)));blendTime+=dt;
  let a=lerp([-.733,2.312,2.36][route.index]+.057*move*sin(t*.199)-intro*.094,orbit,anim),r=(route.index===2?8.62:8.49)+sin(t*.29)*.087*move+intro*.51;
  let fov=2*Math.atan(Math.tan(.5*37*PI/180)*Math.max(1.0,(portrait?1.035:1.53)/aspect))*180/PI;
  if(portrait)fov=clamp(fov,42,78);
  let offX=portrait?0:lerp(.119,.126,anim),offY=portrait?lerp(.033,-.115,anim):lerp(route.index===2?.122:.134,.008,anim);
  r*=portrait?1.085:lerp(1.008,1.04,anim);
  const orbitR=Math.min(r,(route.w-.18-Math.abs(hero.root.position.x))/Math.max(.1,Math.abs(sin(a))));
  fov=2*Math.atan(Math.tan(.5*fov*PI/180)*r/orbitR)*180/PI;r=orbitR;
  position(sin(a)*r,lerp([1.29,1.12,.855][route.index],1.84+sin(orbit*2)*.43,anim)+.064*move*sin(t*.23),cos(a)*r,offX,offY,fov);
  hero.chassis.position.y=.005*sin(t*5.1)*move;hero.update(0,0,garage?.32:.15,0,0,0,night,0);
 }
 function raceCam(t,dt,race,finishTime){let p=race.p,d=p.d,pose0=route.at(d),look=route.at(d+clamp(p.v*.14,2,14)),prog=clamp(p.v/77),st=prog*prog,move=prefs.motion?1:0;
  pose(hero,p,dt,true);world.setTime(t);world.update(d,p.x,prefs.quality>0,race.peer?.d,race.reverseView===true||race.finish&&!race.peer);fx.update(p,dt,render.domElement.height*(prefs.quality===2?1:lens.budget.scale),race,prefs.motion);
  hero.root.visible=p.reset<=0||Math.floor(p.reset*12)%2===0;
  for(let i=0;i<cars.length;i++){let c=cars[i],a=race.ai[i];c.root.visible=a.d-d>-12&&a.d-d<349&&(a.d-d>-2||Math.abs(a.x-p.x)>1.9);if(c.root.visible)pose(c,a,dt)}
  let echo=race.echo();if(ghost){ghost.root.visible=prefs.ghost&&!!echo&&Math.abs(echo.d-p.d)<286&&(Math.abs(echo.d-p.d)>2.85||Math.abs(echo.x-p.x)>1.38);if(ghost.root.visible)pose(ghost,echo,dt)}
  let far=prefs.cam===1,hood=prefs.cam===2,crash=(p.crash??0)*move;
  if(race.finish){
   let u=clamp(finishTime/2.66);let a=lerp(-.36,-2.48,smooth(u))*(p.x<0?-1:1);let f=route.frame(d),eye=f.point(clamp(p.x+sin(a)*6.63,-route.w+1.38,route.w-1.38),1.43+.77*sin(u*PI),-cos(a)*6.63);cam.position.set(...eye);cam.lookAt(...f.point(p.x,.74,0));cam.fov=race.peer?52:40;cam.updateProjectionMatrix();return;
  }
  let intro=(race.peer?0:move)*smooth(clamp((race.count-1.04)/2.42));shake=damp(shake,0,9,dt);
  let h=hood?(hero.id===7?1.72:hero.id===4?1.47:hero.id===5?1.08:1.31):far?3.21:2.28,dist=hood?1.44:far?-8.43:-6.71;
  let dir=lerp(pose0.a,look.a,.51)+clamp(p.vy*.0025*(hood?1:.65),-.049,.049)+p.grip*.03;
  angle=damp(angle,dir,12.3,dt);tilt=damp(tilt,pose0.b*.31+(p.steer*.017+p.grip*.027)*move,7.9,dt);
  let panL=clamp(p.vy*.049,-.68,.68),relX=lerp(-panL,-3.94,intro),relZ=lerp(dist-st*.3,-4.78,intro);
  let x=hero.root.position.x+cos(angle)*relX+sin(angle)*relZ,z=hero.root.position.z+sin(angle)*relX-cos(angle)*relZ,y=hero.root.position.y+lerp(h,1.28,intro)+Math.max(-.84,pose0.h*relZ)+pose0.b*relX;
  let vib=(shake+.022*p.boost+crash*.096)*move;y+=sin(t*72)*vib;x+=sin(t*83)*vib*.83;
  // Never swing the camera outside the active road corridor even at the drift limit.
  const station=route.frame(d+relZ),cameraX=(x-station.x)*station.r[0]+(z-station.z)*station.r[2];
  const pull=clamp(cameraX,-route.w+.55,route.w-.55)-cameraX;
  cam.position.set(x+pull*station.r[0],y,z+pull*station.r[2]);let pitch=hood?-.086:far?-.199:route.book===2&&route.index===2?-.087:-.136;
  cam.rotation.set(lerp(pitch+pose0.h*.74+look.h*.26,-.072,intro),-angle-intro*.57,tilt,'YXZ');
  zoom=damp(zoom,st*5.1+p.boost*7*move,6,dt);let fov=lerp((hood?68:far?53:54)+zoom,43,intro);
  cam.fov=fov+clamp(1.19-cam.aspect,0,.88)*25;cam.updateProjectionMatrix();
 }
 function expose(t,opts={}){
   life.update(opts.elapsed??t,opts.actor?.d??-65,prefs.motion&&prefs.quality>0);sky.update(prefs.motion?t:0,cam);world.setTime(prefs.motion?t:0);
   air.update(t,opts.actor?.v||0,route.tunnel(opts.actor?.d||0),render.domElement.height*(opts.print||prefs.quality===2?1:lens.budget.scale),prefs.motion&&prefs.quality>0,prefs.quality);
   const vehicles=[hero,...cars,ghost,...twins.map(t=>t.body)].filter(Boolean);
   lens.shoot(scene,cam,{world,index:route.index,route,vehicles},hero,{t:prefs.motion?t:0,...opts});
 }
 function draw(t,dt,race,screen,finishTime=0,print=false){if(!hero||!sky)return;
  if(twins.length&&race){
   let side=viewport.width>viewport.height,w=side?Math.floor(viewport.width*.5):viewport.width,h=side?viewport.height:Math.floor(viewport.height*.5);cam.aspect=w/h;render.setScissorTest(true);
   for(let i=0;i<2;i++){
    let current=twins[i],r=race.players[i],other=twins[1-i].body;hero=current.body;fx=current.fx;angle=current.angle;zoom=current.zoom;shake=current.shake;tilt=current.tilt;
    if(!i)pose(other,r.peer,0,true);
    other.root.visible=r.peer.d-r.p.d> -3&&Math.abs(r.peer.d-r.p.d)<380&&!r.peer.finish;
    raceCam(t,dt,r,race.limit+finishTime);Object.assign(current,{angle,zoom,tilt,shake});
    let x=i&&side?w:0,y=!i&&!side?h:0;expose(t,{rect:[x,y,w,h],seat:i,actor:r.p,elapsed:r.time||0});
   }
   hero=twins[0].body;fx=twins[0].fx;cam.aspect=viewport.width/viewport.height;render.setScissorTest(false);render.setViewport(0,0,viewport.width,viewport.height);return;
  }
  if(race)raceCam(t,dt,race,finishTime);else menu(t,dt,screen==='garage');expose(t,{print,menu:!race,actor:race?.p,elapsed:race?.time,film:race?.finish})
 }
 function film(t,dt,r,lens,skip,print=false){
  let p=r.p,d=p.d,fr=route.frame(d),cut=Math.floor(t/3.84),phase=t/3.84-cut;
  let shot=lens||[2,6,1,3,4,2,5,1,6,4,3,1][cut%12];
  if(skip){fx.reset();angle=fr.a;tilt=0;zoom=0}
  r.reverseView=shot===3||shot===5||shot===6;raceCam(t,dt,r,0);
  if(shot!==1){let sx=cut%2?1:-1,ox,oz,h,fov,lead=0,aim=.65;
   if(shot===2){ox=sx*(3.86+sin(t*.81)*.92);oz=-5.86+.6*sin(t*.62);h=1.94-1.06*smooth(phase);aim=.82;fov=41-3.1*smooth(phase)}
   if(shot===3){ox=sx*(3.39+.94*cos(t*.83));oz=5.67+.38*sin(t);h=.969+.32*cos(t*.72);fov=37;aim=.821}
   if(shot===6){
    ox=(cut%2===0?-1:1)*(5.07+.67*sin(t*.91));oz=4.24+.69*cos(t*.92);h=.598+.095*cos(t*.86);fov=36;aim=.836;
    if(Math.abs(p.x+ox)>route.w-1.38)ox=-Math.sign(p.x||1)*5.35;
   }
   if(shot===4){
    ox=sx*3.7;oz=-9.38;
    // Give the aerial camera room to dip under tunnel portals, gates and sign gantries.
    const near=d+oz;
    let clearance=1;
    for(const [a,b] of route.tubes)clearance=Math.min(clearance,clamp(Math.max(a-16-near,near-b-6)/41));
    for(const station of overhead(route))clearance=Math.min(clearance,clamp((Math.abs(station-near)-11)/36));
    for(const station of route.signs)clearance=Math.min(clearance,clamp((Math.abs(station-near)-7)/35));
    if(route.index===1&&((near>140&&near<546)||(near>1170&&near<1380)||(near>5440&&near<6410)||(near>7730&&near<8130)||(near>9380&&near<9610)))clearance=Math.min(clearance,.39);
    if(!route.book&&route.index===2&&((near>8780&&near<9670)||(near>10830&&near<11375)))clearance=Math.min(clearance,.34);
    if(route.index===2)for(let d of route.nightGates)clearance=Math.min(clearance,clamp((Math.abs(d-near)-12)/36));
    h=lerp(4.39,10.7,smooth(clearance));fov=53;lead=4.7;
   }
   if(shot===5){ox=clamp((route.w-1.63)*sx-p.x,-8.4,8.4);oz=lerp(17,-10,phase);h=1.13+sin(phase*PI)*.72;fov=clamp(250/Math.hypot(ox,oz),26,64)}
   if(shot===5&&Math.abs(ox)<4.8&&Math.abs(oz)<6)ox=-Math.sign(p.x||1)*5.2;
   const pos=route.frame(d+oz).point(clamp(p.x+ox,1.32-route.w,route.w-1.32),h);
   cam.position.set(...pos);cam.lookAt(...fr.point(p.x,aim,lead));
   if(prefs.motion&&(shot===2||shot===3||shot===6)){
    cam.rotateY(-Math.sign(ox)*Math.min(.061,.034*cam.aspect));
    cam.rotateZ(.29*fr.b+.009*Math.sign(ox)*sin(PI*phase));
   }
   cam.fov=fov+clamp(1.24-cam.aspect,0,1)*35;cam.updateProjectionMatrix();
   for(let i=0;i<cars.length;i++){
    let other=r.ai[i],c=cars[i],v=route.frame(other.d).point(other.x,.72),dd=Math.hypot(pos[0]-v[0],pos[2]-v[2]);
    c.root.visible=Math.abs(other.d-d)<285&&(dd>4.8||pos[1]-v[1]>1.8);if(c.root.visible)pose(c,other,0)
   }
  }
  expose(t,{print,film:shot!==1,actor:p})
 }
 function kick(p,dir,wall,seat=0){if(twins.length){twins[seat].shake=wall?.116:.047;twins[seat].fx.burst(p,dir,wall);return}shake=wall?.116:.047;fx?.burst(p,dir,wall)}
 function photoMode(enable){
   still=enable?{yaw:[-.67,2.638,2.821][route.index],distance:route.index===2?8.694:8.36,height:route.index===2?.694:1.17,lead:route.index===2?.043:0}:null;
   spin=0;rotating=false;
 }
 function drag(px,py=0){if(still){still.yaw+=px*.005;still.height=clamp(still.height+py*.008,.27,4.15);return}orbit+=px*.008;spin=px*.092;rotating=true}
 function zoomPhoto(n){if(still)still.distance=clamp(still.distance+n,5.75,10.32)}
 function updatePaint(){hero.paint(paints[prefs.paint[hero.id]][1],prefs.stripe[hero.id])}
 async function excursion(trip){
  clear();lens.budget.reset();
  for(let i=0;i<skies.length;i++)if(skies[i]){skies[i].dispose();skies[i]=null}
  return makeExcursion(render,lens,prefs,trip)
 }
 resize();return {excursion,sampleTime:ms=>{if(prefs.quality>0)lens.budget.tick(ms)},resetBudget:lens.budget.reset,photoMode,zoomPhoto,prepare,draw,film,resize,swap,clear,kick,drag,release:()=>rotating=false,updatePaint,rotate:(step)=>{orbit+=step;spin=0},get info(){return render.info},get book(){return route?.book},get district(){return route?.index},get car(){return hero},get cam(){return cam},get life(){return life}}
}



