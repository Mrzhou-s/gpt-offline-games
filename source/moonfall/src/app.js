const icon=id=>`<svg class="ic" aria-hidden="true"><use href="#i-${id}"></use></svg>`;
const siteLabel=s=>`LZ-${SITES[s.site].code}  ·  ${SITES[s.site].name}`;
const elapsed=n=>`${String(Math.floor(n/HZ/60)).padStart(2,'0')}:${String(Math.floor(n/HZ)%60).padStart(2,'0')}.${Math.floor(n/(HZ/10))%10}`;
const signs={v:'垂直速度',vx:'水平速度',x:'水平偏差',a:'倾角'};
const units={v:' m/s',vx:' m/s',x:' m',a:'°'};
const keys={left:false,right:false,burn:false};
let flight,sim,historyLog,running=false,ready=false,forecast,lastForecast=-1,rate=1,carry=0,dirty=true,frame,lastTick=0,lastPaint=0;
let sound,hum,volume,soundOn=false,lab=null;
let activeKeys=new Set(),pointers=new Map();
const flip=(id,on)=>by(id).hidden=!on;
const content=(id,str)=>{const el=by(id); if(el.textContent!==String(str))el.textContent=str};
function retitle(id,text){by(id).title=text;by(id).setAttribute('aria-label',text)}
function initAudio(){
  if(!sound){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    sound=new Audio();volume=sound.createGain();volume.gain.value=0;volume.connect(sound.destination);
    const buf=sound.createBuffer(1,sound.sampleRate*2,sound.sampleRate);const data=buf.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const filter=sound.createBiquadFilter();filter.type='lowpass';filter.frequency.value=240;
    hum=sound.createBufferSource();hum.buffer=buf;hum.loop=true;hum.connect(filter);filter.connect(volume);hum.start();
  }
  if(sound.state==='suspended')sound.resume();
}
function beep(hz=.0,length=.12,offset=0){if(!soundOn||!sound)return;
  const osc=sound.createOscillator(),gain=sound.createGain(),t=sound.currentTime+offset;
  osc.type='sine';osc.frequency.value=hz;gain.gain.value=.0001;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.048,t+.01);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(gain);gain.connect(sound.destination);osc.start(t);osc.stop(t+length+.01);
}
function audioUpdate(){if(volume)volume.gain.setTargetAtTime(soundOn && running && sim?.power>0 ? .2+.28*sim.power : 0,sound.currentTime,.056)}
function refreshKeys(){
  let prev=Object.values(keys).join();
  for(const k of Object.keys(keys)){
    keys[k]=Array.from(activeKeys).some(code=>bindings[code]===k)||[...pointers.values()].includes(k);
    document.querySelector(`[data-key="${k}"]`).classList.toggle('held',keys[k]);
  }
  if(prev!==Object.values(keys).join())lastForecast=-1;dirty=true;
}
function release(){activeKeys.clear();pointers.clear();refreshKeys()}
function reset(site=sim?.site??0){
  by('scrub').blur();release();running=false;carry=0;sim=create(site);historyLog=[{...sim}];
  if(ready)frame=view('screen',site);
  lastForecast=-1;flight={max:predict(sim).s.n,marks:[]};
  content('siteNo',SITES[site].code);content('siteName',SITES[site].name);
  by('options').innerHTML=SITES.map((m,i)=>`<button data-site="${i}" aria-current="${i===site}"><i>${m.code}</i><span>${m.name}<small>${m.note} · ${m.h} m · ${m.fuel}% 燃料</small></span>${i===site?icon('check'):''}</button>`).join('');
  drawMarks();sync();
}
function store(){
  if(historyLog.length>sim.n+1)historyLog.length=sim.n+1;
  historyLog[sim.n]={...sim};
  flight.marks=flight.marks.filter(n=>n<sim.n||n===sim.n&&sim.cut>0);
  drawMarks();lastForecast=-1;dirty=true;
}
function drawMarks(){
  const nmax=Math.max(1,historyLog.at(-1).end?historyLog.length-1:Math.max(historyLog.length-1,flight.max));
  by('scrub').max=nmax;
  by('cuts').innerHTML=flight.marks.map(n=>`<i style="left:${100*n/nmax}%"></i>`).join('');
}
function pause(){running=false;carry=0;release();sync()}
function play(){
  by('scrub').blur();if(sim.end)reset();store();running=true;carry=0;lastTick=performance.now();beep(560);sync();
}
function startStop(){if(running)pause();else play()}
function go(n){
  running=false;carry=0;release();sim={...historyLog[clamp(n,0,historyLog.length-1)]};lastForecast=-1;sync();
}
function rewind(){go(sim.n-5*HZ);beep(405)}
function changePilot(auto){
  if(sim.end||sim.auto===auto)return;
  by('scrub').blur();if(auto)release();sim.auto=auto;
  sim.power=sim.cut||sim.fuel<.001?0:auto?Moon.pilot(sim).power:keys.burn?1:0;
  store();sync();beep(auto?660:445);
}
function cut(){
  if(!inject(sim))return;
  store();flight.marks.push(sim.n);drawMarks();
  beep(268,.25);beep(170,.32,.18);if(!running)play();else sync();
}
function result(){
  const s=sim,ok=s.end==='land',outside=s.end==='out',issues=verdict(s);
  by('result').classList.toggle('otherSide',s.site!==0);
  content('resultSite',siteLabel(s)+'  /  '+(s.n/HZ).toFixed(2)+' s');
  content('resultTitle',outside?'飞出任务区':ok?'软着陆成功':issues.includes('v')?'着陆速度过高':issues.includes('x')?'偏离着陆区':'着陆未达标');
  by('resultTitle').classList.toggle('danger',!ok);
  content('resultDesc',outside?'已到达飞行边界或时间上限。':ok?`四项指标均达标，剩余燃料 ${digits(s.fuel)}%。`:issues.map(k=>`${signs[k]}上限 ${LIMIT[k]}${units[k]}`).join('，')+'。');
  by('summary').innerHTML=['v','vx','x','a'].map(k=>`<div>${signs[k]}<b class="${!outside&&issues.includes(k)?'danger':''}">${digits(s[k],k==='a'?1:2)}${units[k]}</b></div>`).join('');
  by('resBack').classList.toggle('primary',!ok);by('again').classList.toggle('primary',ok);
}
function sync(){
  dirty=true;let s=sim,ended=!!s.end;
  by('auto').setAttribute('aria-pressed',s.auto);by('manual').setAttribute('aria-pressed',!s.auto);
  by('auto').disabled=by('manual').disabled=ended;
  flip('hands',!s.auto&&!ended);flip('result',ended);
  if(ended)result();
  by('start').innerHTML=`${icon(running?'pause':'play')}<span>${ended?'再飞一次':running?'暂停':s.n?'继续下降':'开始下降'}</span><kbd>空格</kbd>`;
  by('rewind').disabled=!s.n;by('failure').disabled=!!s.cut||ended||s.fuel<=0;
  by('failure').classList.toggle('fault',s.cut>0&&!ended);
  by('scrub').disabled=historyLog.length===1;
  by('phase').parentElement.className='status'+(ended&&s.end!=='land'?' fail':s.cut&&!ended||!running&&s.n&&!ended?' wait':'');
  updateHUD();audioUpdate();
}
function updateHUD(){
  const s=sim;
  content('alt',digits(s.h));content('vs',digits(s.v,2));content('hs',digits(s.vx,2));
  content('tilt',(s.a<=-.05?'−':'')+digits(s.a)+'°');
  document.querySelector('.readings section:nth-child(2) svg').style.transform=s.v<0?'rotate(180deg)':'';
  document.querySelector('.readings section:nth-child(3) svg').style.transform=s.vx<0?'rotate(180deg)':'';
  by('needle').setAttribute('transform',`rotate(${s.a} 90 85)`);
  content('fuel',Math.ceil(s.fuel)+'%');content('power',Math.round(s.power*100)+'%');
  by('fuelBar').style.width=s.fuel+'%';by('powerBar').style.width=(s.power*100)+'%';
  by('fuelBar').style.background=s.fuel<12?'var(--sun)':'';
  for(const [id,k] of [['vs','v'],['hs','vx'],['tilt','a']])by(id).classList.toggle('danger',s.h<4&&Math.abs(s[k])>LIMIT[k]);
  const ended=!!s.end,off=s.cut>0&&!ended;
  content('phase',ended?(s.end==='land'?'已着陆':'任务结束'):!running?(s.n?'已暂停':'准备就绪'):off?'推力中断':!s.auto?'手动飞行':s.h<8?'准备着陆':s.v<s.cruise-.3?'减速下降':'自动下降');
  content('clock',`T+ ${elapsed(s.n)}`);
  const sc=by('scrub');sc.style.setProperty('--recorded',Math.min(100,(historyLog.length-1)*100/+sc.max)+'%');if(s.n>+sc.max){flight.max=s.n+HZ*2;drawMarks()}
  sc.value=s.n;sc.style.setProperty('--pct',(100*s.n/+sc.max)+'%');sc.setAttribute('aria-valuetext',elapsed(s.n));
  by('failure').querySelector('span').textContent=off?'恢复 '+(Math.ceil(s.cut/12)/10).toFixed(1)+' s':'断推 3 秒';
  const msg=ended?'':off?'引擎断推  ·  '+(Math.ceil(s.cut/12)/10).toFixed(1)+' s 后恢复':s.fuel<=0?'燃料耗尽':!running&&s.n>0&&s.n<historyLog.length-1?'时间回溯  ·  继续以改写航迹':'';
  flip('alert',!!msg);if(msg)content('alert',msg);
}
function tick(n){
  const hadFuel=sim.fuel>0,hadCut=!!sim.cut;
  for(let i=0;i<n&&!sim.end;i++){
    step(sim,keys);historyLog.push({...sim});
  }
  if(sim.end){
    running=false;carry=0;release();drawMarks();sync();
    if(sim.end==='land'){beep(440,.36);beep(554,.36,.14);beep(660,.49,.29)}else{beep(224,.28);beep(128,.55,.15)}
  }else if(hadCut&&!sim.cut||hadFuel&&sim.fuel<=0||sim.n===n){
    if(hadCut&&!sim.cut)beep(670,.29);sync();
  }
}
function paint(now){
  if(!frame)return;
  if(lastForecast<0||sim.n-lastForecast>=12){forecast=sim.end?null:predict(sim,keys);lastForecast=sim.n}
  const prev=[];for(let j=0;j<sim.n;j+=24)prev.push(historyLog[j]);prev.push(sim);
  render(frame,sim,(reduced||!running&&sim.n)?sim.n/HZ:now*.001,prev,forecast);
  updateHUD();audioUpdate();dirty=false;lastPaint=now;
}
function toggleMenu(open){by('choose').setAttribute('aria-expanded',open);flip('sites',open)}
function openDialog(name){
  toggleMenu(false);if(running)pause();else release();
  by(name).showModal();if(name==='lab')configureLab(84);
}
function configureLab(h,boost=0,keepTime=false){
  const tracks=Moon.trials(h,boost*6),max=Math.max(...tracks.map(t=>t.length))-1;
  const sameMoment=keepTime&&lab, frames=lab?.frames||[view('aView',0,true),view('bView',0,true)];
  const n=sameMoment?(lab.n===lab.max?max:Math.min(lab.n,max)):0;
  lab={h,tracks,n,max,boost,playing:sameMoment?lab.playing:true,rate:lab?.rate??1,frames};
  content('aHeight',`${h+1} m 断推`);content('bHeight',`${h} m 断推`);
  by('labScrub').max=lab.max;content('abPair',`${h+1} / ${h} m`);
  by('higher').disabled=h>=108;by('lower').disabled=h<=1;
  by('boost').value=boost;by('boost').style.setProperty('--pct',boost*5+'%');
  content('boostTime',digits(boost/20,2)+' s');by('boost').setAttribute('aria-valuetext',digits(boost/20,2)+' 秒');
  content('labSpeed',lab.rate+'×');if(!sameMoment)lastTick=performance.now();showLab();
}
function showLab(){
  const {tracks,n,frames,max,playing}=lab;
  const results=[];
  ['a','b'].forEach((id,j)=>{
    const t=tracks[j],s=t[Math.min(t.length-1,Math.floor(n))],end=s.end,ok=end==='land';
    render(frames[j],s,s.n/HZ);
    const state=end?(ok?'软着陆成功':verdict(s).map(k=>({v:'垂速',vx:'横速',a:'倾角',x:'偏差'})[k]).join('、')+'超限'):!s.auto&&s.power>0?'满推制动':s.cut?`断推中 · ${(Math.ceil(s.cut/12)/10).toFixed(1)} s`:s.lastCut!==null?`已重启 · ${digits(s.h)} m`:`离地 ${digits(s.h)} m`;
    content(id+'State',state);content(id+'V',digits(s.v,2));content(id+'X',digits(s.vx,2));
    by(id+'State').className='sub'+(ok?' ok':end||s.cut?' danger':'');
    for(const [part,k] of [['V','v'],['X','vx']])by(id+part).className=end?(Math.abs(s[k])<=LIMIT[k]?'ok':'danger'):'';
    results.push(s);
  });
  const sc=by('labScrub');sc.value=Math.floor(n);sc.style.setProperty('--pct',n/max*100+'%');
  const glyph=playing?'pause':n>=max?'back':'play';
  if(by('labRun').dataset.icon!==glyph){by('labRun').innerHTML=icon(glyph);by('labRun').dataset.icon=glyph}
  const [a,b]=results;
  const outcome=`A ${a.end==='land'?'成功':'失败'}，B ${b.end==='land'?'成功':'失败'}。`;
  let comment='';
  if(b.end==='land')comment=lab.boost?'提前制动后，B 的四项指标均达标。':'B 的四项指标均达标。';
  else if(b.end){const k=verdict(b)[0];comment=`B 的${signs[k]}超出上限 ${digits(Math.abs(b[k])-LIMIT[k],2)}${units[k]}。`}
  content('labText',n>=max?outcome+comment:'静海平原 · 拖动上方时间线可逐帧对照。');
}
function toggleLab(){if(lab.n>=lab.max)lab.n=0;lab.playing=!lab.playing;lastTick=performance.now();showLab()}
function loop(now){
  const dt=clamp((now-lastTick)*.001,0,.2);lastTick=now;
  if(lab){
    if(lab.playing){lab.n=Math.min(lab.max,lab.n+dt*HZ*lab.rate);if(lab.n>=lab.max)lab.playing=false;showLab()}
  }else if(ready){
    if(running){carry+=dt*HZ*rate;const n=Math.floor(carry);carry-=n;if(n>0)tick(n)}
    if(dirty||running||!reduced&&sim.n===0&&now-lastPaint>49)paint(now);
  }
  requestAnimationFrame(loop);
}
const bindings={ArrowUp:'burn',ArrowLeft:'left',ArrowRight:'right',KeyW:'burn',KeyA:'left',KeyD:'right'};
function controls(){
  by('choose').onclick=()=>toggleMenu(by('sites').hidden);
  by('options').onclick=e=>{const button=e.target.closest('[data-site]');if(button){reset(Number(button.dataset.site));toggleMenu(false)}};
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.missions'))toggleMenu(false)});
  by('start').onclick=startStop;by('reset').onclick=()=>reset();by('again').onclick=()=>{reset();play()};
  by('failure').onclick=cut;by('rewind').onclick=by('resBack').onclick=rewind;
  by('speed').onclick=()=>{rate=rate===4?1:rate*2;content('speed',rate+'×')};
  by('auto').onclick=()=>changePilot(true);by('manual').onclick=()=>changePilot(false);
  by('scrub').onpointerdown=()=>{if(running)pause()};by('scrub').oninput=e=>go(+e.target.value);by('scrub').onpointerup=e=>e.target.blur();
  by('audio').onclick=()=>{
    initAudio();soundOn=!!sound&&!soundOn;by('audio').innerHTML=icon(soundOn?'volume':'muted');
    retitle('audio',soundOn?'关闭声音':'开启声音');audioUpdate();beep(630,.18);
  };
  by('fullscreen').hidden=!document.fullscreenEnabled;
  by('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{by('fullscreen').hidden=true}};
  document.addEventListener('fullscreenchange',()=>{by('fullscreen').innerHTML=icon(document.fullscreenElement?'small':'full');retitle('fullscreen',document.fullscreenElement?'退出全屏':'全屏')});
  by('pair').onclick=()=>openDialog('lab');by('guide').onclick=()=>openDialog('help');
  by('labRun').onclick=toggleLab;by('labScrub').oninput=e=>{lab.n=+e.target.value;lab.playing=false;showLab()};
  by('labScrub').onpointerdown=()=>{lab.playing=false;showLab()};
  by('labSpeed').onclick=()=>{lab.rate=lab.rate===1 ? .25 : lab.rate===.25 ? 2 : 1;content('labSpeed',lab.rate+'×')};
  by('higher').onclick=()=>configureLab(lab.h+1,lab.boost);by('lower').onclick=()=>configureLab(lab.h-1,lab.boost);
  by('boost').oninput=e=>configureLab(lab.h,+e.target.value,true);
  by('defaults').onclick=()=>{lab.rate=1;configureLab(84)};
  for(const dlg of document.querySelectorAll('dialog')){
    dlg.addEventListener('click',e=>{
      const box=dlg.getBoundingClientRect();
      if(e.target.closest('.close')||e.target===dlg&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dlg.close();
    });
    dlg.addEventListener('close',()=>{lab=null;dirty=true});
  }
  for(const btn of document.querySelectorAll('[data-key]')){
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault();if(sim.end)return;
      btn.setPointerCapture(e.pointerId);pointers.set(e.pointerId,btn.dataset.key);refreshKeys();if(!running)play();
    });
    for(const evt of ['pointerup','lostpointercapture','pointercancel'])btn.addEventListener(evt,e=>{pointers.delete(e.pointerId);refreshKeys()});
    btn.oncontextmenu=e=>e.preventDefault();
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code;
    if(e.key==='Escape'){toggleMenu(false);return}
    if(document.querySelector('dialog[open]')){
      if(lab&&k==='Space'){e.preventDefault();if(!e.repeat)toggleLab()}return;
    }
    if(e.target===by('scrub')&&(k==='ArrowLeft'||k==='ArrowRight'))return;
    if(bindings[k]){
      e.preventDefault();if(!e.repeat&&!sim.end){activeKeys.add(k);refreshKeys();changePilot(false);if(!running)play()}return;
    }
    const actions={Space:startStop,KeyM:()=>changePilot(!sim.auto),KeyF:cut,KeyR:()=>reset(),KeyZ:rewind,Slash:()=>openDialog('help')};
    if(actions[k]){e.preventDefault();if(!e.repeat)actions[k]()}
  });
  document.addEventListener('keyup',e=>{if(activeKeys.delete(e.code))refreshKeys()});
  window.addEventListener('blur',()=>{if(running)pause();else release()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(running)pause();if(lab){lab.playing=false;showLab()}}});
  new ResizeObserver(()=>{if(!ready)return;frame=view('screen',sim.site);dirty=true;if(lab){lab.frames=[view('aView',0,true),view('bView',0,true)];showLab()}}).observe(by('scene'));
}
async function boot(){
  for(let i=-16;i<=16;i++){
    const major=i%4===0;
    by('ticks').insertAdjacentHTML('beforeend',`<path d="M90 9v${major?10:5}" transform="rotate(${i*5} 90 85)" stroke="${major?'#b4bdcc':'#5c6978'}" stroke-width="${major?1.6:1}"/>`);
  }
  await Promise.all(['stars','earth','craft','terrain'].map(async id=>{const im=by(id);await im.decode();gfx[id]=im}));
  ready=true;reset(0);controls();paint(performance.now());requestAnimationFrame(loop);
}
boot().catch(error=>{console.error(error);flip('alert',true);content('alert','资源加载失败，请重新打开文件。')});
