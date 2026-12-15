import {newTrip} from './trip.js';
import {guide} from './guide.js';
import {spots,distance,WORLD} from './atlas.js';
import {entryCar,motors} from '../data.js';
import {clamp,mod,damp} from '../core.js';

const storeKey='coastrush-roam-1';
function resume(){
 try{return JSON.parse(localStorage.getItem(storeKey))||{}}catch{return {}}
}
function valid(place){
 return place&&[place.x,place.z,place.yaw].every(Number.isFinite)&&Math.max(Math.abs(place.x),Math.abs(place.z))<WORLD
}
export async function session(g,view,toast,clear,leave){
 const saved=resume(),car=Number.isInteger(saved.car)&&motors[saved.car]?saved.car:entryCar(g.p,g.p.showroom);
 const t=newTrip(car,valid(saved.location)?saved.location:null),p=t.p;
 t.stamps=new Set(Array.isArray(saved.stamps)?saved.stamps:[]);
 t.visited=new Set(Array.isArray(saved.visited)?saved.visited:[]);
 t.odometer=Number.isFinite(saved.odometer)?saved.odometer:0;
 const scene=await view.excursion(t),ui=guide(t,g.p,scene.preview,scene.tiles.footprints);
 let clock=2.6,sinceSave=0,uiTick=0,frozen=false,warning=0,persist=true;
 function save(){
  const location={x:p.x,z:p.z,yaw:p.yaw};
  try{localStorage.setItem(storeKey,JSON.stringify({location,odometer:t.odometer,car:t.car,visited:[...t.visited],stamps:[...t.stamps]}))}
  catch{if(persist)toast('当前窗口无法保存漫游足迹');persist=false}
 }
 function visit(){
  if(t.at&&!t.visited.has(t.at.id)){
   t.visited.add(t.at.id);save()
  }
 }
 function show(mode){
  clear();t.mode=mode;t.showCar=false;t.rear=false;ui.render();uiTick=0;
  g.music.update(null,false,{})
 }
 function compose(){
  t.photo={yaw:p.yaw-.68,distance:8.4,height:1.62,aim:1.05,fov:36,pan:0,tilt:.036,clean:false,focus:false,hide:false}
 }
 function shutter(){
  scene.draw(clock,0,true);
  const link=document.createElement('a');
  link.download='九境漫游-'+(t.at?.name??'旅途')+'-'+Date.now()+'.png';
  link.href=document.getElementById('view').toDataURL('image/png');link.click();
  if(t.at)t.stamps.add(t.at.id);
  save();toast((t.at?t.at.name+' · 打卡成功':'风景照片')+'　PNG')
 }
 function select(s){t.select=mod(s,spots.length);t.showCar=false;t.locating=false;ui.render()}
 async function action(cmd,val){
  if(frozen)return;
  switch(cmd){
   case 'leave':save();scene.close();clear();leave();return;
   case 'back':
    if(t.mode==='photo'&&t.photo.clean){t.photo.clean=false;ui.render();return}
    if(t.mode==='drive')return action('map');
    show('drive');return;
   case 'map':
    t.locating=false;
    t.select=t.goal?.id??t.at?.id??spots.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b).id;
    show('map');return;
   case 'locate':t.locating=!t.locating;ui.render();return;
   case 'camera':compose();show('photo');return;
   case 'drive':show('drive');return;
   case 'view':t.cam=(t.cam+1)%3;return;
   case 'rescue':{
    clear();const metres=t.recover();
    g.music.update(null,false,{});
    if(t.mode==='map')show('drive');
    scene.draw(clock,0);ui.update(clock);save();
    toast('已回到最近的公路'+(metres>=1?'　·　'+Math.round(metres)+' m':''));return
   }
   case 'pick':select(+val);return;
   case 'prev':select(t.select-1);return;
   case 'next':select(t.select+1);return;
   case 'showCar':t.showCar=!t.showCar;ui.render();return;
   case 'reverseView':t.rear=!t.rear;ui.render();return;
   case 'carPrev':case 'carNext':case 'carPick':{
    const id=cmd==='carPick'?Number(val):mod(t.car+(cmd==='carNext'?1:-1),motors.length);
    if(!motors[id])return;
    if(id!==t.car){scene.car(id);save()}
    t.showCar=true;ui.render();return
   }
   case 'jump':
    frozen=true;
    try{
     t.place(spots[t.select]);await scene.landAt();visit();save();
     scene.draw(clock,0);show('drive')
    }finally{frozen=false}
    return;
   case 'auto':case 'nav':
    if(distance(p,spots[t.select])<15){toast('已在景点附近');return}
    t.navigate(spots[t.select],cmd==='auto');show('drive');return;
   case 'cancel':if(t.auto)p.v=0;t.navigate(null,false);show('drive');return;
   case 'capture':shutter();return;
   case 'clean':t.photo.clean=!t.photo.clean;break;
   case 'carVis':{
    const ph=t.photo;ph.hide=!ph.hide;ph.pan=0;ph.tilt=.036;
    if(ph.hide){ph.oldYaw=ph.yaw;ph.yaw=p.yaw;ph.oldFov=ph.fov;ph.fov=58;ph.focus=false}
    else {ph.yaw=ph.oldYaw;ph.fov=ph.oldFov}
    break
   }
   case 'lens':t.photo.focus=!t.photo.focus;break;
   case 'higher':case 'lower':t.photo.height=clamp(t.photo.height+(cmd==='higher'?1:-1)*1.8,.36,32);return;
   case 'wide':case 'zoom':zoom(cmd==='wide'?4:-4);return;
   case 'reset':compose();break;
   default:return
  }
  ui.render()
 }
 function drag(dx,dy){
  if(t.mode==='drive')t.look-=dx*.007;
  if(t.mode!=='photo')return;
  const ph=t.photo;
  if(ph.hide){
   ph.pan-=dx*.004;ph.tilt=clamp(ph.tilt-dy*.004,-.96,1.21)
  }else{
   ph.yaw-=dx*.006;ph.height=clamp(ph.height+dy*.032,.37,32)
  }
 }
 function zoom(delta){if(t.mode==='photo')t.photo.fov=clamp(t.photo.fov+delta,17,91)}
 function key(code){
  if(code==='Escape')return action(t.mode==='map'&&t.showCar?'showCar':'back');
  if(code==='KeyY')return action(t.mode==='photo'?'capture':'camera');
  if(code==='KeyH'&&t.mode==='photo')return action('clean');
  if(code==='Tab'||code==='KeyN'){t.showCar=false;return action(t.mode==='map'?'back':'map')}
  if(t.mode==='map'){
   if(code==='KeyR'&&!t.showCar)return action('rescue');
   if(t.showCar){
    if(code==='ArrowLeft'||code==='ArrowRight')return action(code==='ArrowLeft'?'carPrev':'carNext');
    if(code==='KeyV')return action('reverseView');
    if(code==='Enter')return show('drive')
   }
   if(code==='ArrowLeft'||code==='ArrowRight')return action(code==='ArrowLeft'?'prev':'next');
   if(code==='Enter')return action('jump');
   if(code==='KeyT')return action('auto')
  }
  if(t.mode==='photo'){
   if(code==='Enter')return action('capture');
   if(code==='KeyV')return action('carVis');
   if(['Minus','Equal'].includes(code))zoom(code==='Minus'?4:-4)
  }
  if(t.mode!=='drive')return;
  if(code==='KeyC')return action('view');
  if(code==='KeyR')return action('rescue');
  if(code==='KeyP'){t.auto=false;p.v=0}
 }
 function tick(dt,k,held,dragging){
  if(frozen||t.mode==='map'){g.music.update(null,false,{});return}
  if(t.mode==='drive'){
   clock+=dt;
   if(!dragging)t.look=damp(t.look,0,5,dt);
   const steps=Math.ceil(dt*90);
   for(let i=0;i<steps;i++)t.step(dt/steps,k,scene.tiles.blocked);
   visit();
   if(t.arrived){toast('已抵达　'+t.arrived);t.arrived=null}
   if(t.obstacle&&clock>warning){
    toast(Math.max(Math.abs(p.x),Math.abs(p.z))>WORLD-4?'已抵达地图边界':'前方无法通行');warning=clock+3
   }
   t.obstacle=false;
   if((sinceSave+=dt)>5){save();sinceSave=0}
   g.music.update(t,true,k);
   if((uiTick-=dt)<=0){ui.update(clock);uiTick=.054}
  }else{
   g.music.update(null,false,{});
   const ph=t.photo;
   drag((+held.has('ArrowRight')-held.has('ArrowLeft'))*dt*155,(+held.has('ArrowUp')-held.has('ArrowDown'))*dt*120);
   ph.distance=clamp(ph.distance+dt*14*(+held.has('KeyS')-held.has('KeyW')),4.6,55);
   ph.tilt=clamp(ph.tilt+dt*.5*(+held.has('KeyE')-held.has('KeyQ')),-1,1.2)
  }
  scene.draw(clock,dt)
 }
 visit();scene.draw(clock,0);show('drive');
 return {t,scene,action,key,tick,drag,zoom,save,blur(){save();if(t.mode==='drive')action('map')}}
}
