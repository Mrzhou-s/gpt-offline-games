import {bindPads,drivingPads} from './touch.js';
import {session} from './roam/session.js';
import {layout,localDrag,viewport} from './viewport.js';
import {tape,replayUI,advanceFilm,lenses} from './replay.js';
import {makeDuel,twinHUD,twinMeters} from './duel.js';
import {clamp,mod} from './core.js';
import {makeView} from './view.js';import {makeRoute} from './route.js';import {makeRace,gameStep,awards} from './race.js';
import {audio,scores} from './music.js';import {hud} from './hud.js';import * as ui from './ui.js';import {icon} from './icons.js';import {routeBooks,motors,entryCar} from './data.js';
import {loadProfile} from './profile.js';
const $=s=>document.getElementById(s),storeKey='coastrush-v2';
const hints={back:'返回',toggleFilm:'播放或暂停',rate:'切换回放速度',lens:'切换机位',shot:'保存无界面照片',pause:'暂停',coDriver:'切换 2 号赛车'};
document.addEventListener('mouseover',e=>{const b=e.target.closest('button[data-do]');if(b&&hints[b.dataset.do])b.title=hints[b.dataset.do]});
const defaults={book:0,car:0,matchCar:true,showroom:2,coDriver:1,paint:motors.map(m=>m.paint),stripe:motors.map(()=>3),level:1,quality:1,auto:true,steering:0,cam:0,mute:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,ghost:true,music:53,sfx:75};
let profile,local=true;
try{profile=loadProfile(defaults,localStorage.getItem(storeKey),localStorage.getItem('coastrush-v1'))}catch{profile=loadProfile(defaults);local=false}
const p=profile.settings;
// Extend old three-car garages in place without changing their original paint choices.
for(const field of ['paint','stripe'])p[field]=defaults[field].map((v,i)=>p[field]?.[i]??v);
if(!Number.isInteger(p.showroom)||p.showroom<0||p.showroom>2)p.showroom=2;
let data=profile.books[p.book];
const g={p,data,music:audio(p),screen:'home',layers:[],busy:true,mode:'cup',track:p.showroom,preview:p.car,race:null,touch:matchMedia('(pointer:coarse)').matches};
g.lastRoad=p.book===2?0:p.book;
let view,h,clock=0,acc=0,last=0,after=0,token=0,flashTimer=0,garageFrom='home',drag=null,manual=false,controller=null,hold=new Set(),padPress=[],latched=false,blurred=false,ready=false,qaSpeed=1;
const pads=bindPads($('ui'));
const top=()=>g.layers.at(-1)||g.screen,modeIndex=()=>g.mode==='cup'?g.data.cup?.next||0:g.track;
function toast(txt){$('toast').textContent=txt;$('toast').classList.add('on');clearTimeout(flashTimer);flashTimer=setTimeout(()=>$('toast').classList.remove('on'),1850)}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(profile))}catch{if(local)toast('浏览器未允许本地保存，本次进度仅在当前窗口保留');local=false}}
function shell(){if(g.screen==='race')return;$('ui').innerHTML=g.screen==='film'?replayUI(g):ui[g.screen](g);updateRadio()}
function modal(){const name=g.layers.at(-1);$('layers').innerHTML=name?ui[name](g):'';$('ui').inert=!!name}
function layer(name){if(g.layers.at(-1)!==name)g.layers.push(name);modal()}
function screen(name){g.layers.length=0;g.screen=name;modal();if(name==='race'){$('ui').innerHTML=g.race.players?twinHUD(g):ui.raceOverlay(g);h=g.race.players?twinMeters(g):hud(g)}else shell()}
function updateRadio(){const w=document.querySelector('.radio');if(w){w.classList.toggle('on',!!g.music.playing);w.querySelector('strong').textContent=scores[g.music.index].name}}
function booting(text){g.busy=true;$('loading').textContent=text;$('boot').classList.remove('hide');clearInput()}
function busyEnd(){g.busy=false;latched=false;last=performance.now();$('boot').classList.add('hide');if(!local)toast('当前浏览器限制存储，成绩仅保留到关闭窗口')}
function fail(e){console.error(e);$('boot').classList.remove('hide');$('loading').textContent='未能启动  ·  请在支持 WebGL 2 的浏览器中开启硬件加速后重试';$('boot').lastElementChild.style.display='none'}
const frame=()=>new Promise(r=>requestAnimationFrame(r));
async function stage(index,model){
 const change=++token;
 try{
  if(view.district!==index||view.book!==p.book){g.busy=true;await view.prepare(index,true,null,model)}
  else if(view.car?.id!==model)view.swap(model);
  if(change!==token)return;
  document.body.dataset.mood=index;g.busy=false;last=performance.now();
  view.draw(clock,g.screen==='garage'?1.1:.02,null,g.screen);shell();
 }catch(e){fail(e)}
}
async function lobby(to='home'){
 if(!ready||g.race||g.screen==='podium'){
  booting('正在驶入赛道');await frame();g.film=g.tape=g.race=null;const index=to==='home'?p.showroom:modeIndex();await view.prepare(index,true,null,entryCar(p,index));document.body.dataset.mood=index;ready=true;after=0;acc=0;view.draw(clock,.02,null,to);g.music.select(index);
 }
 screen(to);busyEnd()
}
async function begin(restart=false){
 const id=restart?g.race.route.index:modeIndex();g.track=id;let level=g.mode==='cup'&&data.cup?data.cup.level:p.level;
 booting(`${routeBooks[p.book][id].name}　/　${routeBooks[p.book][id].en}`);await frame();await frame();
 try{const route=makeRoute(id,p.book),best=(g.mode==='time'?data.ghosts:data.best)[id];let vehicle=restart?g.race.vehicle:entryCar(p,id);let r=g.mode==='duel'?makeDuel(route,vehicle,p.coDriver,level,onEvent):makeRace(route,vehicle,g.mode,level,onEvent,best);
  await view.prepare(id,false,r);g.race=r;g.tape=r.players?null:tape(r);g.music.select(id);screen('race');view.draw(clock,0,r,'race');h.draw(0,clock,0);acc=after=0;busyEnd();if(document.hidden)pause();
 }catch(e){fail(e)}
}
function onEvent(name,a){h?.event(name,a);g.music.fx(name,a);if(name==='wall'||name==='bump'){view.kick(g.race.players?.[a.seat]?.p||g.race.p,a.dir,name==='wall',a.seat);if(p.motion&&controller?.vibrationActuator?.playEffect)controller.vibrationActuator.playEffect('dual-rumble',{duration:110,strongMagnitude:name==='wall'?.63:.19,weakMagnitude:.38}).catch(()=>{})}
 if(name==='finish')storeResult()
}
function storeResult(){if(g.race.players){g.last={};clearInput();after=0;return}const r=g.race,t=r.p.finish,id=r.route.index,arr=r.mode==='time'?data.ghosts:data.best,old=arr[id],isBest=!old||t<old.time;
 if(isBest){let info={time:t,splits:r.splits,car:r.vehicle};if(r.mode==='time'&&r.record.length<4800)info.trace=r.record;arr[id]=info}
 let medal=r.route.info.medals.findIndex(x=>t<=x);if(medal<0)medal=3;g.last={isBest,medal};
 if(r.mode==='cup'){let c=data.cup||{next:0,level:r.level,points:Array(8).fill(0),total:0,ranks:[]};for(let [i,tag] of r.order.entries())c.points[tag]+=awards[i];c.ranks.push(r.rank);c.total+=t;c.next++;g.last={...g.last,...c};data.cup=c.next===3?null:c;if(c.next===3&&c.points[7]===Math.max(...c.points))data.titles++}
 save();after=0;clearInput()
}
function clearInput(){hold.clear();pads.clear();controller=null;drag=null}
function pause(){if(g.screen!=='race'||g.busy||g.layers.length||g.race?.finish)return;clearInput();layer('paused');g.music.update(null,false,{})}
function resume(){if(top()!=='paused')return;clearInput();g.layers=[];modal();last=performance.now();acc=0}
function back(){
 if(top()==='paused')return resume();if(g.layers.length){g.layers.pop();modal();if(g.screen!=='race')shell();return}
 if(g.screen==='photo'){view.photoMode(false);view.release();drag=null;screen('garage');return}
 if(g.screen==='film'){g.film=null;view.draw(clock,.01,g.race,'results',2.6);screen('results');return}if(g.screen==='race')return pause();if(g.screen==='garage'){view.release();drag=null;screen(garageFrom);let target=garageFrom==='home'?p.showroom:modeIndex();stage(target,entryCar(p,target));return}
 if(g.screen==='selection'){screen('home');stage(p.showroom,entryCar(p,p.showroom))}else if(g.screen==='results')lobby('selection').catch(fail);else if(g.screen==='podium')lobby().catch(fail)
}
async function enterTour(){
 booting('驶入九境');await frame();
 try{
  g.layers=[];g.screen='roam';modal();$('ui').innerHTML='';
  g.tour=await session(g,view,toast,clearInput,()=>{
   g.tour=null;ready=false;lobby('home').catch(fail)
  });busyEnd()
 }catch(e){fail(e)}
}
function audioUnlock(){g.music.awake();updateRadio()}
function updateTools(){document.querySelectorAll('.tools button[data-do=mute] span').forEach(el=>el.innerHTML=icon(p.mute?'silent':'sound'));document.querySelectorAll('.tools button[data-do=fullscreen] span').forEach(el=>el.innerHTML=icon(document.fullscreenElement?'shrink':'full'));updateRadio()}
function action(code){if(!code||g.busy)return;const [op,val]=code.split(':'),i=Number(val);g.music.fx(['back','quit'].includes(op)?'back':'click');
 if(op==='tour'){g.tour?.action(val,code.split(':')[2]).catch(fail);return}
 switch(op){
  case 'roam':enterTour();break;
  case 'choose':screen('selection');break;
  case 'back':back();break;
  case 'region':p.book=p.book===2?(g.lastRoad??0):2;g.data=data=profile.books[p.book];g.track=p.showroom;g.mode='single';save();stage(g.track,entryCar(p,g.track));break;
  case 'scene':p.showroom=i;g.track=i;g.mode='single';g.music.select(i);save();stage(i,entryCar(p,i));break;
  case 'match':p.matchCar=!p.matchCar;save();shell();break;
  case 'garage':{
   garageFrom=g.screen;const idx=garageFrom==='home'?p.showroom:modeIndex();g.preview=entryCar(p,idx);g.garageScene=idx;screen('garage');stage(idx,g.preview);break;
  }
  case 'deploy':p.matchCar=false;p.car=g.preview;if(garageFrom==='home'){p.showroom=g.garageScene;g.track=p.showroom;g.music.select(p.showroom)}save();back();break;
  case 'car':g.preview=mod(g.preview+i,motors.length);g.garageScene=g.preview%3;stage(g.garageScene,g.preview);break;
  case 'backdrop':g.garageScene=i;stage(i,g.preview);break;
  case 'paint':case 'stripe':p[op][g.preview]=i;view.updatePaint();shell();save();break;
  case 'coDriver':p.coDriver=(p.coDriver+1)%motors.length;save();shell();break;
  case 'mode':g.mode=['cup','single','time','duel'][i];shell();break;
  case 'track':if(g.mode!=='cup'){g.track=i;shell()}break;
  case 'resetCup':layer('confirmReset');break;
  case 'confirmReset':data.cup=null;save();back();break;
  case 'book':if(i!==2)g.lastRoad=i;p.book=i;g.data=data=profile.books[i];save();shell();break;
  case 'level':p.level=i;save();shell();break;
  case 'settings':layer('settings');break;
  case 'help':layer('controls');break;
  case 'pause':pause();break;case 'resume':resume();break;
  case 'begin':begin();break;case 'retry':begin(true);break;
  case 'quit':lobby('selection').catch(fail);break;
  case 'home':lobby('home').catch(fail);break;
  case 'podium':screen('podium');break;
  case 'photo':view.photoMode(true);screen('photo');break;
  case 'zoom':view.zoomPhoto(i*.63);break;
  case 'still':{view.draw(clock,0,null,'photo',0,true);const a=document.createElement('a');a.href=$('view').toDataURL('image/png');a.download=`CoastRush-${motors[g.preview].name}-${Date.now()}.png`;a.click();toast('已生成无界面照片');break}
  case 'watch':g.film={t:0,lens:0,play:true,speed:1,last:null};screen('film');break;
  case 'toggleFilm':if(g.film.t>=g.tape.length)g.film.t=0;g.film.play=!g.film.play;document.querySelector('[data-do=toggleFilm]').innerHTML=icon(g.film.play?'pause':'play');break;
  case 'rate':g.film.speed=g.film.speed===2?.5:g.film.speed*2;shell();break;
  case 'lens':g.film.lens=(g.film.lens+1)%lenses.length;shell();break;
  case 'shot':{advanceFilm(g,view,0,true);let link=document.createElement('a');link.href=$('view').toDataURL('image/png');link.download=`CoastRush-${g.race.route.index+1}-${Math.round(g.film.t*100)}.png`;link.click();toast('已生成无界面照片');break}
  case 'mute':p.mute=!p.mute;g.music.volume();save();updateTools();if(top()==='settings')modal();break;
  case 'radio':if(!g.radioWasPlaying){p.mute=false;p.music=p.music||g.prevMusic||53;g.radioStarted=true}else{g.prevMusic=p.music;p.music=0;g.radioStarted=false}g.music.volume();updateRadio();save();break;
  case 'nextsong':p.mute=false;p.music=p.music||g.prevMusic||53;g.radioStarted=true;g.music.select((g.music.index+1)%3);g.music.volume();updateRadio();save();break;
  case 'fullscreen':if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('请按 F11 全屏'));else toast('请使用浏览器的全屏模式');break;
  case 'quality':case 'cam':case 'motion':case 'auto':case 'steering':case 'ghost':
   p[op]=['cam','quality','steering'].includes(op)?i:!!i;
   if(op==='quality'){view.resize();if(g.screen==='race')view.draw(clock,0,g.race,g.screen)}
   if(op==='auto'||op==='steering'){
    pads.clear();
    const panel=document.querySelector('.race-pads');
    if(panel)panel.outerHTML=drivingPads(p)
   }
   if(op==='motion')document.body.classList.toggle('reduce',!p.motion);modal();save();break;
 }
}
function key(code,e){let page=top(),playing=page==='race';if(g.busy)return;
 if(g.screen==='roam'&&!['KeyM','KeyF'].includes(code)){
  if(code==='Tab')e?.preventDefault();
  return g.tour?.key(code)
 }
 if(page==='home'&&code==='KeyT')return action('roam');
 if(code==='Escape'||code==='KeyP'&&['race','paused'].includes(page))return action('back');
 if(code==='KeyM')return action('mute');if(code==='KeyF'&&!e?.ctrlKey)return action('fullscreen');
 if(page==='photo'){
  if(code==='KeyY'||code==='Enter')action('still');
  if(code==='ArrowLeft'||code==='ArrowRight')view.drag(code==='ArrowLeft'?-21:21);
  if(code==='ArrowUp'||code==='ArrowDown')view.drag(0,code==='ArrowUp'?30:-30);
  if(code==='Equal'||code==='Minus')view.zoomPhoto(code==='Equal'?-.5:.5);
  return
 }
 if(page==='garage'&&code==='KeyY')return action('photo');
 if(page==='film'){if(code==='Space'||code==='Enter')action('toggleFilm');else if(code==='KeyC')action('lens');else if(code==='KeyY')action('shot');else if(code==='ArrowRight'||code==='ArrowLeft')g.film.t=clamp(g.film.t+(code==='ArrowRight'?3:-3),0,g.tape.length);return}
 if(playing){let r=g.race;if(r.finish){if(code==='Enter'&&after>.35)after=2.66;return}
  if(code==='Delete'&&r.players)r.players[1].recover();if(code==='KeyR')r.recover();if(code==='KeyC'){p.cam=(p.cam+1)%3;h.msg(['追尾视角','远景视角','引擎盖视角'][p.cam]);save()}return}
 if(e?.target?.tagName==='INPUT')return;
 if(code==='Enter'||code==='Space'){
  if(document.activeElement?.matches('button:focus-visible:not(:disabled)'))document.activeElement.click();else action({home:'choose',selection:'begin',garage:'deploy',controls:'back',settings:'back',paused:'resume',results:g.mode==='cup'?g.race?.route.index===2?'podium':'begin':'retry',podium:'home',confirmReset:'back'}[page]);return
 }
 if(page==='home'&&code==='KeyG')return action('garage');
 if(page==='home'&&code==='Digit4')return action('region');
 if(page==='home'&&['Digit1','Digit2','Digit3'].includes(code))return action('scene:'+(Number(code.at(-1))-1));
 let l=['ArrowLeft','KeyA'].includes(code),r=['ArrowRight','KeyD'].includes(code);
 if(page==='garage'&&(l||r))return action('car:'+(l?-1:1));
 if(page==='selection'&&(l||r)&&g.mode!=='cup')return action('track:'+mod(g.track+(l?-1:1),3));
 if(l||r||['ArrowUp','ArrowDown','KeyW','KeyS'].includes(code)){
   let buttons=[...document.querySelectorAll(g.layers.length?'#layers button:not(:disabled)':'#ui button:not(:disabled)')],k=buttons.indexOf(document.activeElement),inc=l||['ArrowUp','KeyW'].includes(code)?-1:1;
   if(k<0){let focus=(g.layers.length?$('layers'):$('ui')).querySelector('.play, .chosen, .solid');if(focus){focus.focus({preventScroll:true});return}}
   buttons[mod(k+inc,buttons.length)]?.focus({preventScroll:true})
 }
}
window.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;hold.add(e.code);if(e.target.tagName!=='INPUT'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'].includes(e.code))e.preventDefault();if(g.tour&&e.code==='Tab')e.preventDefault();if(e.repeat)return;audioUnlock();key(e.code,e)});
window.addEventListener('keyup',e=>hold.delete(e.code));
document.addEventListener('click',e=>{if(g.tour?.t.mode==='photo'&&g.tour.t.photo.clean){action('tour:clean');return}let b=e.target.closest('[data-do]');if(b&&!b.disabled){const cmd=b.dataset.do;action(cmd);if(e.detail>0)b.blur()}});
document.addEventListener('input',e=>{if(e.target.id==='seek'){g.film.t=Number(e.target.value);return}let k=e.target.dataset.volume;if(!k)return;p[k]=Number(e.target.value);e.target.nextElementSibling.textContent=p[k];g.music.volume();save()});
document.addEventListener('pointerdown',e=>{g.radioWasPlaying=g.music.playing;audioUnlock();if(e.pointerType==='touch'){g.touch=true;document.body.classList.add('touch')}
 if(e.target.id==='spin'||e.target.id==='tour-drag'){drag=[e.pointerId,e.clientX,e.clientY];e.target.setPointerCapture(e.pointerId)}
});
document.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag[0]){(g.tour??view).drag(...localDrag(e.clientX-drag[1],e.clientY-drag[2]));drag[1]=e.clientX;drag[2]=e.clientY}});
document.addEventListener('wheel',e=>{if(g.tour?.t.mode==='photo'){e.preventDefault();g.tour.zoom(Math.sign(e.deltaY)*2);return}if(top()==='photo'){e.preventDefault();view.zoomPhoto(Math.sign(e.deltaY)*.34)}},{passive:false});
function lift(e){if(drag&&e.pointerId===drag[0]){drag=null;view.release()}}
for(let ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,lift);
window.addEventListener('pagehide',()=>{clearInput();g.tour?.save()});
window.addEventListener('blur',()=>{drag=null;clearInput();g.tour?.blur();pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();g.tour?.blur();pause()}g.music.volume();last=performance.now()});
window.addEventListener('resize',()=>{
 const turned=viewport.turned,wide=viewport.width>viewport.height;
 layout();
 // An address bar moving doesn't mean the player lifted a finger.
 if(turned!==viewport.turned||wide!==(viewport.width>viewport.height)){drag=null;pads.clear()}
 if(!view)return;view.resize();if(g.race&&!g.busy&&g.screen!=='film')view.draw(clock,0,g.race,g.screen,after)});document.addEventListener('fullscreenchange',updateTools);
function getPad(){let pad=navigator.getGamepads?.()?.[0];controller=pad;if(!pad)return;let held=pad.buttons.map(x=>x.pressed);for(let [k,v] of held.entries())if(v&&!padPress[k]){g.music.awake();let op=g.tour?({3:'KeyC',8:'KeyR',9:'Tab',1:'Escape'})[k]:top()==='race'?({3:'KeyC',8:'KeyR',9:'Escape'})[k]:({0:'Enter',1:'Escape',9:'Enter',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'})[k];if(op)key(op)}padPress=held}
function inputs(){let set=pads.pressed,button=(i)=>!!controller?.buttons[i]?.pressed,held=(...k)=>k.some(x=>hold.has(x));let a=controller?.axes[0]||0;
 if(g.race?.players){let k=(l,r,b,d,n,w)=>({turn:Number(hold.has(r))-Number(hold.has(l)),brake:hold.has(b),drift:hold.has(d),nitro:hold.has(n),manual:hold.has(w),gas:true});let one=k('KeyA','KeyD','KeyS','Space','ShiftLeft','KeyW'),two=k('ArrowLeft','ArrowRight','ArrowDown','Comma','Period','ArrowUp');two.nitro||=held('ShiftRight');if(controller){if(Math.abs(a)>.13)two.turn=a;two.drift||=button(0);two.nitro||=button(2);two.brake||=button(6)}return {...one,p2:two}}
 let turn=Number(held('ArrowRight','KeyD')||button(15))-Number(held('ArrowLeft','KeyA')||button(14));if(!turn)turn=pads.turn;if(!turn&&Math.abs(a)>.128)turn=Math.sign(a)*(Math.abs(a)-.128)/.872;
 let manual=held('KeyW','ArrowUp')||button(7)||set.has('gas');return {turn,gas:p.auto||manual,manual,brake:held('KeyS','ArrowDown')||button(6)||set.has('brake'),drift:hold.has('Space')||button(0)||set.has('drift'),nitro:held('ShiftLeft','ShiftRight','KeyX')||button(2)||set.has('nitro')}
}
let previewTime=0;
function loop(now){requestAnimationFrame(loop);const ms=now-last;let dt=clamp(ms/1000,0,.09);last=now;if(g.busy||document.hidden)return;
 getPad();let riding=g.screen==='race',live=riding&&!g.layers.length&&!g.race.finish,k=inputs();
 if(g.tour){
  if(g.tour.t.mode==='drive')view.sampleTime(ms);
  g.tour.tick(dt,k,hold,!!drag);return
 }
 if(!g.layers.length&&(live||g.screen==='film'&&g.film.play||!g.race&&g.screen!=='selection'))view.sampleTime(ms);
 if(g.screen==='film'){advanceFilm(g,view,dt);return}g.music.update(g.race,live,k);if(g.layers.length)return;
 if(!riding){if(!g.race){clock+=dt;
   if(g.screen!=='selection'||now-previewTime>=80){view.draw(clock,dt,null,g.screen);previewTime=now}
  }return}
 const r=g.race;if(!r.finish){acc+=dt*qaSpeed;while(acc>=gameStep&&!r.finish){r.step(gameStep,k);g.tape?.record();acc-=gameStep}
  if(r.p.gas&&!latched)g.music.fx('boost');latched=r.p.gas;
 }else after+=dt;
 clock+=dt;view.draw(clock,dt,r,g.screen,after);h.draw(dt,clock,after);
 if(after>2.54&&r.finish){screen('results');g.music.update(null,false,k)}
}
async function init(){layout();document.body.classList.toggle('touch',g.touch);document.body.classList.toggle('reduce',!p.motion);
 view=makeView($('view'),p);$('view').addEventListener('webglcontextlost',e=>{e.preventDefault();pause();toast('图形上下文中断，请刷新后重试')});$('view').addEventListener('webglcontextrestored',()=>location.reload());await lobby();requestAnimationFrame(loop);
 if(__QA__)window.qa={g,view,action,inputs,speed:x=>qaSpeed=x,get status(){let r=g.race;return {page:top(),track:r?.route.index,mode:r?.mode,count:r?.count,d:r?.p.d,x:r?.p.x,v:r?.p.v,position:r?.rank,clock:r?.time,boost:r?.p.boost,hits:r?.hits,finish:r?.finish,storage:local,faces:view.info.render.triangles,geos:view.info.memory.geometries,textures:view.info.memory.textures}}};
}
init().catch(fail);
