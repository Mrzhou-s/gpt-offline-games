const $=id=>document.getElementById(id),O=Orbit,B=Box,{clamp,HZ}=O;
const toggle=(id,visible)=>$(id).hidden=!visible;
const put=(id,str)=>{const el=$(id);if(el.textContent!==String(str))el.textContent=str};
const icon=name=>`<svg class="ic" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const title=(id,label)=>{$(id).title=label;$(id).setAttribute('aria-label',label)};
const fmt=(n,d=1)=>Math.abs(n).toFixed(d),dec=(v,t=2)=>Number(v).toFixed(t);
const clock=n=>`T+ ${String(Math.floor(n/7200)).padStart(2,'0')}:${String(Math.floor(n/120)%60).padStart(2,'0')}.${Math.floor(n/12)%10}`;
const pressed=(node,b)=>{const text=String(b);if(node.getAttribute('aria-pressed')!==text)node.setAttribute('aria-pressed',text)};
function range(el,n,max,tail=max){
 const floor=Number(el.min)||0;max=Math.max(floor+1,max);
 if(+el.max!==max)el.max=max;
 if(+el.value!==Math.round(n))el.value=n;
 const percent=v=>100*clamp((v-floor)/(max-floor))+'%';el.style.setProperty('--pct',percent(n));el.style.setProperty('--tail',percent(tail));
}
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const machines=new Map(),labs=new Map(),posters=new Map();
const getWorld=site=>{if(!machines.has(site))machines.set(site,O.buildTerrain(site));return machines.get(site)};
const labels={zone:'支脚未全部进入平台',v:'垂直速度超限',h:'水平速度超限',tilt:'倾角超限'};
const resultTitle=s=>s.end==='land'?'软着陆成功':s.end==='out'?'超出任务范围':s.on<1?'触及平台外地形':s.on<4?'未完全入台':'着陆未达标';
const modeNames=['自动驾驶','辅助驾驶','手动驾驶'];
let w,renderer,map,log,s,ghost=null,mode=0,showGhost=true,drawPath=true,pure=false,isLive=false,isReplay=false,ready=false,dirty=true;
let forecast=null,forecastTick=-1,forecastKey=-1,playingReport=false,simCarry=0,lastRaf=0,lastDraw=0,rate=1,referenceN=0,queuedFault=false;
let view={mode:0,yaw:0,pitch:0,zoom:1},timer=0,toast='',stored=null,helpRun=false,dead=false;
const down=new Set(),touches=new Map(),movement={KeyW:4,KeyA:1,KeyS:8,KeyD:2,ArrowLeft:1,ArrowRight:2,ArrowUp:16,ArrowDown:32,ShiftLeft:16,ShiftRight:16};
let bits=0;
function msg(str,ms=2200){toast=str;clearTimeout(timer);timer=setTimeout(()=>{toast='';dirty=true},ms);dirty=true}
const audio={enabled:false,ctx:null,
 init(){
   if(this.ctx)return;
   const a=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
   this.mix=a.createGain();this.mix.gain.value=.53;this.mix.connect(a.destination);
   const v=this.vol=a.createGain();v.gain.value=0;v.connect(this.mix);
   const b=a.createBuffer(1,a.sampleRate*3,a.sampleRate),data=b.getChannelData(0),rand=O.rng(8014);
   for(let i=0;i<data.length;i++)data[i]=rand()*2-1;
   const h=a.createBufferSource(),f=this.filter=a.createBiquadFilter();f.type='lowpass';f.frequency.value=215;
   h.buffer=b;h.loop=true;h.connect(f);f.connect(v);h.start();
   const bass=this.bass=a.createOscillator(),bassVol=a.createGain();bass.type='triangle';bass.frequency.value=50;bassVol.gain.value=.055;bass.connect(bassVol);bassVol.connect(v);bass.start();
 },
 tone(hz,d=.18,offset=0){if(!this.enabled)return;
   const a=this.ctx,t=a.currentTime+offset,osc=a.createOscillator(),vol=a.createGain();
   osc.frequency.value=hz;osc.type='sine';osc.connect(vol);vol.connect(this.mix);
   vol.gain.setValueAtTime(.0001,t);vol.gain.exponentialRampToValueAtTime(.114,t+.014);vol.gain.exponentialRampToValueAtTime(.0001,t+d);osc.start(t);osc.stop(t+d+.01);
 },
 update(){if(!this.ctx)return;const now=this.ctx.currentTime,f=tour?.running?Math.min(.50,tour.speed*.035):s?.throttle||0;
   this.vol.gain.setTargetAtTime(this.enabled && (isLive||front==="school"&&school?.held||tour?.running&&!opened()) && f>0 ? .54+f*.68 : 0,now,.056);
   this.filter.frequency.setTargetAtTime(155+f*183,now,.092);this.bass.frequency.setTargetAtTime(39+f*21,now,.072);
 },
 switch(){try{this.init();this.enabled=!this.enabled;if(this.enabled){this.ctx.resume();this.tone(660);this.tone(880,.25,.112)}
   $('audio').innerHTML=icon(this.enabled?'volume':'muted');title('audio',this.enabled?'关闭声音':'开启声音');
   $('musicTitle').innerHTML=$('audio').innerHTML;title('musicTitle',$('audio').title);this.update();
 }catch{msg('当前浏览器无法启用声音')}}
};
function keysChanged(){
 bits=0;for(const code of down)bits|=movement[code];for(const bit of touches.values())bits|=bit;
 for(const btn of document.querySelectorAll('[data-bit]'))btn.classList.toggle('held',!!(bits&Number(btn.dataset.bit)));
 dirty=true;
}
function release(){down.clear();touches.clear();keysChanged()}
function saveLog(){
 if(!log?.commands.length)return;
 stored=B.pack(log);try{localStorage.setItem('moonfall:orbit:last',JSON.stringify(stored))}catch{}
}
function lastLog(){if(stored)return stored;try{const txt=localStorage.getItem('moonfall:orbit:last');if(!txt||txt.length>B.MAX_FILE)return null;const a=JSON.parse(txt);B.validate(a);stored=a;return a}catch{return null}}
function invalidate(){forecast=null;forecastTick=-1;dirty=true}
function fit(){
 if(!renderer)return;
 quality.size($('space'));dirty=true;
}
function viewpoint(v=0){view={mode:v,yaw:0,pitch:0,zoom:1};
 for(const b of document.querySelectorAll('[data-cam]'))pressed(b,+b.dataset.cam===v);
 toggle('center',false);dirty=true;
}
function hideUI(on){pure=on;$('orbit').classList.toggle('pure',on);toggle('unclean',on);fit()}
function timeline(){
 if(!log)return;
 const min=timeFloor();$('scrub').min=min;
 const total=log.commands.length,max=log.frames.at(-1).end?total:Math.max(total,drill?drill.demoTrack.commands.length:referenceN);
 range($('scrub'),s.n,max,total);$('scrub').disabled=!total;
 $('events').innerHTML=log.events.filter(e=>e.n>=min).map(e=>`<i class="${e.fault?'fault':'mode'}" style="left:${100*(e.n-min)/Math.max(1,max-min)}%"></i>`).join('');
}
function bindWorld(site,keepCamera=false){
 if(w?.site!==site){w=getWorld(site);renderer.load(w);map=reliefMap(w);referenceN=O.predict(w,O.create(w)).s.n}
 put('mission',w.m.name);put('number',w.m.code);if(!keepCamera)viewpoint(0);
}
function reset(site=w?.site??0){
 drill=null;
 stop();toast='';ghost=null;queuedFault=false;helpRun=false;playingReport=false;isReplay=false;
 bindWorld(site);log=B.start(w);s=log.frames[0];mode=0;timeline();invalidate();sync();
}
function stop(){isLive=false;simCarry=0;release();audio.update();dirty=true}
function seek(n){
 stop();n=clamp(n,timeFloor(),log.commands.length);s=log.frames[n];mode=drill&&n===drill.n?O.AID:s.mode;playingReport=!!s.end;queuedFault=false;toast='';invalidate();sync();syncClock();
}
function syncClock(){
 const el=$('scrub');put('time',clock(s.n));range(el,s.n,+el.max,log.commands.length);el.setAttribute('aria-valuetext',clock(s.n));
}
function branch(){
 if(drill&&s.n<log.commands.length)drill.recordTick=-1;
 if(drill?.demo){drill.demo=false;drill.practice=true}
 if(s.n<log.commands.length){ghost=log;log=B.split(log,s.n);showGhost=true;timeline();}
 isReplay=false;playingReport=false;invalidate();
}
function play(replay=isReplay){
 if(s.end){if(replay){seek(timeFloor());isReplay=true}else retryFlight()}
 if(replay&&s.n<log.commands.length)isReplay=true;else branch();
 $('scrub').blur();isLive=true;toast='';simCarry=0;lastRaf=performance.now();sync();audio.tone(554,.15);
}
function startStop(){if(isLive){stop();sync()}else play()}
function restore(track,n,replay,compare=null){
 drill=null;stop();bindWorld(track.site);helpRun=false;queuedFault=false;log=track;ghost=compare;showGhost=true;
 isReplay=replay;seek(n);timeline();sync();if(replay)play(true);
}
function setMode(m){
 if(s.end||drill&&m===O.AUTO)return;
 if(isReplay)branch();if(m===0)release();
 $('scrub').blur();mode=m;invalidate();sync();audio.tone([655,534,425][m]);
}
function takeControl(){if(!s.end){branch();setMode(1);if(!isLive)play(false)}}
function pressMovement(){
 if(s.end)return;
 if(isReplay)branch();if(mode===0)setMode(1);if(!isLive)play(false);
}
function trip(){if(!drill&&!s.end&&!s.cut&&!queuedFault&&s.fuel>0){branch();queuedFault=true;if(!isLive)play(false);sync()}}
function rewind(){const n=clamp(s.n-5*HZ,0,log.commands.length);isReplay=false;seek(n);audio.tone(422)}
function eventsAfterStep(prev){
 if(s.cuts>prev.cuts){audio.tone(211,.21);audio.tone(165,.3,.17);timeline()}
 if(prev.cut&&!s.cut)audio.tone(720,.18);
 if(s.mode!==prev.mode)timeline();
 if(!s.end&&s.gap<10&&s.gap<prev.gap&&Math.floor(s.gap)!==Math.floor(prev.gap))audio.tone(s.gap<3?630:480,.09);
}
function tick(count){
 const before=s,oldReplay=isReplay;
 for(let j=0;j<count;j++){
   const prev=s;
   if(isReplay){
     if(s.n>=log.commands.length){stop();isReplay=false;invalidate();msg('已到记录末尾');break}
     s=log.frames[s.n+1];mode=s.mode;
   }else{
     s=B.append(log,w,(mode<<7)|bits|(queuedFault?64:0));queuedFault=false;
   }
   eventsAfterStep(prev);
   if(s.end){
     stop();if(pure)hideUI(false);playingReport=true;timeline();
     if(!isReplay){saveLog();recordResult()}
     if(s.end==='land'){audio.tone(440,.4);audio.tone(554,.42,.12);audio.tone(660,.68,.24)}else{audio.tone(190,.28);audio.tone(110,.66,.18)}
     break;
   }
 }
 if(s.n>+$('scrub').max){referenceN=s.n+HZ*3;timeline()}
 dirty=true;
 if(s.end||!before.n||before.mode!==s.mode||oldReplay!==isReplay||!!before.cut!==!!s.cut||Math.ceil(before.cut/12)!==Math.ceil(s.cut/12)||!!before.fuel!==!!s.fuel||!isLive)sync();
}
function finishPanel(){
 const ok=s.end==='land',bad=O.issues(s);$('report').classList.toggle('mirrored',w.site===1);
 put('flightTag',`${w.m.name}  /  ${dec(s.n/HZ)} s  ·  ${isReplay?'回放':s.cuts+' 次断推'}`);
 put('outcome',resultTitle(s));$('outcome').classList.toggle('bad',!ok);
 put('why',ok?`触地偏差 ${fmt(Math.hypot(s.x,s.z),2)} m，剩余燃料 ${fmt(s.fuel)}%。`:s.end==='out'?'超出空间边界或 150 秒时限。':bad.map(k=>labels[k]).join('、')+'。');
 $('numbers').innerHTML=[['垂直速度',fmt(s.vy,2)+' m/s','v'],['水平速度',fmt(O.planar(s),2)+' m/s','h'],['倾角',fmt(O.tilt(s))+'°','tilt'],['支脚入台',s.end==='out'?'—':s.on+' / 4','zone']].map(([a,b,k])=>`<div>${a}<b class="${s.end!=='out'&&bad.includes(k)?'bad':''}">${b}</b></div>`).join('');
 $('continue').innerHTML=ok?icon('skip')+(w.site===2?'返回首站':'下一任务'):icon('rewind')+'寻找挽救点';
 toggle('landDrive',ok&&!isReplay&&!drill);
 if(drill)courseReport();
}
function sync(){
 if(!s)return;dirty=true;
 const end=!!s.end,busy=s.cut>0&&!end;
 const label=drill&&!isLive&&!isReplay&&s.n===drill.n?'开始挑战':isLive?'暂停':isReplay?(end?'重新回放':'继续回放'):end?'重新飞行':s.n?'继续飞行':'开始下降';
 if($('play').dataset.phase!==label){$('play').innerHTML=icon(isLive?'pause':'play')+`<span>${label}</span><kbd>空格</kbd>`;$('play').dataset.phase=label}
 $('back').disabled=!s.n;$('trip').disabled=!!s.cut||end||!s.fuel||queuedFault;
 $('trip').classList.toggle('warning',busy);const str=busy?`恢复 ${(Math.ceil(s.cut/12)/10).toFixed(1)} s`:'断推 3 秒';
 const el=$('trip').querySelector('span');if(el.textContent!==str)el.textContent=str;
 for(const btn of document.querySelectorAll('[data-mode]')){pressed(btn,mode===+btn.dataset.mode);btn.disabled=end}
 const pathLabel=isReplay?'记录航迹':'预测航迹';
 const pathText=$('hints').querySelector('span');
 if(pathText.textContent!==pathLabel){pathText.textContent=pathLabel;title('hints',pathLabel)}
 const manual=mode!==0&&!end&&!isReplay;
 toggle('take',isReplay&&!end);toggle('sticks',manual);$('orbit').classList.toggle('manual',manual);
 $('sticks').querySelector('[data-bit="32"]').hidden=mode===O.DIRECT;
 $('sticks').querySelector('[data-bit="16"] span').textContent=mode===O.DIRECT?'点火':'上升';
 toggle('ghost',!!ghost);pressed($('ghost'),showGhost);pressed($('hints'),drawPath);toggle('report',end&&playingReport);
 if(end&&playingReport)finishPanel();if(log.commands.length)$('scrub').disabled=false;syncCourse();
 toggle('teach',!drill&&!end&&!s.n&&!isReplay&&!mode&&!isLive&&w.site===0);
 if(!isLive)audio.update();
}
function readouts(){
 const end=!!s.end,rangeTo=Math.hypot(s.x,s.z),angle=O.tilt(s),vx=O.planar(s);
 put('gap',fmt(s.gap));put('fall',fmt(s.vy,2));put('cross',fmt(vx,2));put('lean',fmt(angle));put('range',fmt(rangeTo,rangeTo<20?1:0)+' m');
 $('fall').parentElement.previousElementSibling.querySelector('svg').style.transform=s.vy>0?'rotate(180deg)':'';
 $('cross').parentElement.previousElementSibling.querySelector('svg').style.transform=`rotate(${Math.atan2(s.vz,s.vx)}rad)`;
 for(const [key,check] of [['fall',Math.abs(s.vy)>2],['cross',vx>1.25],['lean',angle>7]])$(key).classList.toggle('bad',check&&s.gap<5);
 put('fuel',Math.ceil(s.fuel)+'%');put('throttle',Math.round(s.throttle*100)+'%');
 $('fuelBar').style.width=s.fuel+'%';$('throttleBar').style.width=s.throttle*100+'%';$('fuelBar').style.background=s.fuel<15?coral:'';
 syncClock();
 const phase=end?(s.end==='land'?'已着陆':'任务结束'):!isLive?(s.n?'已暂停':'准备就绪'):isReplay?'记录回放':s.cut?'断推中':mode!==0?modeNames[mode]:s.gap<7?'末段着陆':s.avoid&&w.site===1&&s.y>60?'越岭修正':'自动进近';
 put('phase',phase);$('phase').parentElement.classList.toggle('amber',!!s.cut||!isLive&&s.n>0&&s.end!=='land');
 let warn=false;let info=toast;
 if(!info&&!end){
   if(s.cut){info=`主引擎断推 · ${dec(Math.ceil(s.cut/12)/10,1)} s 后恢复`;warn=true}
   else if(!s.fuel){info='燃料耗尽';warn=true}
   else if(drill)info=courseMessage();
   else if(!isLive&&s.n<log.commands.length&&!isReplay)info='时间回溯 · 继续将改写后续飞行';
   else if(isReplay)info=mode!==0?'记录回放 · '+B.describe(log.commands[Math.max(0,s.n-1)]):'记录回放 · 可随时接管';
   else if(w.m.fault>s.n&&w.m.fault-s.n<=5*HZ){info=`计划断推倒计时 ${dec((w.m.fault-s.n)/HZ,1)} s`;warn=true}
   else if(ready&&w.site===2&&!s.n)info='应急任务 · 第 11 秒自动断推';
   else if(ready&&w.site===1&&!s.n)info='越岭任务 · 留意山脊净空';
   else if(mode===O.AID&&coachPrediction&&innerWidth<=760)info=hintFor(coachPrediction.a,coachPrediction.ready);
   else if(mode!==0&&helpRun)info='辅助驾驶 · 对准橙圈，松手缓降';
   else if(drawPath&&forecast?.s.end==='miss'&&mode===0){info='预计着陆未达标 · 可回退修正';warn=true}
 }
 toggle('callout',!!info);if(info)put('callout',info);$('callout').classList.toggle('warn',warn);
 const instr=drill?'':mode===O.DIRECT?'按住 ↑ 点火　·　松开熄火':mode===O.AID?(coachPrediction?hintFor(coachPrediction.a,coachPrediction.ready):'松手刹停并缓降'):'';
 toggle('lesson',!!instr&&!end&&!isReplay);put('lesson',instr);
}
let lastPanel=0,displayDeadline=0;
function render(now){
 if(!ready||dead||$('legacy').open)return;
 const control=(mode<<7)|bits;
 if(drawPath&&!s.end&&(forecastTick<0||s.n-forecastTick>=32||forecastKey!==control||s.cuts!==forecast?.path[0].cuts)){
   forecast=isReplay?B.recordedPath(log,s.n):O.predict(w,s,control);forecastTick=s.n;forecastKey=control;
 }
 if(!drawPath||s.end)forecast=null;
 updateCourse();predictRelease();
 const cam=renderer.render(s,view,reduced?0:s.n?s.n/HZ:now*.001);
 if(!pure){overlay(cam);if(!isLive||now-lastPanel>=(quality.level===0?83:50)||!s.n){radar();readouts();lastPanel=now}}
 audio.update();lastDraw=now;dirty=false;
}
function animate(now){
 // Limit busy high-refresh screens without changing the 120 Hz physics clock.
 if(now+1<displayDeadline&&!document.hidden){requestAnimationFrame(animate);return}
 // Carry fractional frame time on 90/144 Hz displays, not a backlog after a stall.
 displayDeadline=(now-displayDeadline>16?now:displayDeadline)+1000/60;
 const dt=clamp((now-lastRaf)*.001,0,.25);lastRaf=now;
 if(ready&&!dead&&!document.hidden){
   if(front){
     quality.observe(now,front==='film'||front==='school'&&school?.held);
     paintFront(dt,now);requestAnimationFrame(animate);return;
   }
   if(onWheels()){quality.observe(now,!!rover.car.speed&&!opened());groundFrame(dt,now);requestAnimationFrame(animate);return}
   quality.observe(now,isLive||twinSession?.playing||(tour?.running&&!opened()));
   if(tour){tourFrame(dt,now);requestAnimationFrame(animate);return}
   if(twinSession){paintTwin(dt);requestAnimationFrame(animate);return}
   if(isLive){simCarry+=dt*HZ*rate;const steps=Math.floor(simCarry);simCarry-=steps;if(steps)tick(steps)}
   if(dirty)render(now);
 }
 requestAnimationFrame(animate);
}
