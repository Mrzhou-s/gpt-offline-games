let started=false,resizeAt=0,lastPaint=0,lastFrame=0,viewScale=1;
let activePointer=null,primaryKey=null,qualityFrames=0,qualityTime=0;
const keys=new Set();
function fit() {
  const w=innerWidth,h=innerHeight;
  const resolution=p.quality==='fine'?1.85:p.quality==='lite'?.88:viewScale*1.36;
  const maxArea=p.quality==='fine'?3800000:p.quality==='lite'?960000:2300000;
  const cssRatio=min(max(1,devicePixelRatio),resolution);
  pixels=min(cssRatio,sqrt(maxArea/(w*h)));
  const nextW=max(1,round(w*pixels)),nextH=max(1,round(h*pixels));
  if(nextW===W && nextH===H)return;
  W=canvas.width=nextW;
  H=canvas.height=nextH;
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.imageSmoothingEnabled=true;
  alignMeter();
  if(game.mode==='fish')rebuildScene();
  else resizeActivity();
  paint(0);
}
// A short, interruptible wash between the real place and its close-up.
// The old frame is a single snapshot, never a second world or time source.
let waterCut=null;
function enterWater(rising=true,still=null){
  waterCut=null;
  if(!started||!$('boot').hidden||p.motion||p.quality==='lite'||!W||!H)return;
  const frame=still||surface(W,H);
  if(!still)frame.getContext('2d').drawImage(canvas,0,0);
  waterCut={frame,rising,at:null};
}
function washAcross(c){
  // Start after the destination is drawable: rebuilding a painted port can
  // take a few frames. Never obscure input or delay the activity clock.
  const now=performance.now();
  if(waterCut.at===null)waterCut.at=now;
  const {frame,rising,at}=waterCut;
  const t=clamp((now-at)/342);
  if(t>=1||p.motion||frame.width!==W||frame.height!==H){waterCut=null;return;}
  const q=smooth(t),dy=H*.033;
  const crest=H*(rising?1.12-1.24*q:1.24*q-.12);
  const wave=new Path2D();
  for(let i=0;i<=80;i++){
    const u=i/80;
    const y=crest+dy*(sin(6*u+q*5)+.41*cos(15*u-q*7)+.1*sin(47*u+q*8));
    if(!i)wave.moveTo(0,y);else wave.lineTo(W*u,y);
  }
  const before=new Path2D(wave),far=rising?0:H;
  before.lineTo(W,far);before.lineTo(0,far);before.closePath();
  c.save();
  c.clip(before);
  c.globalAlpha=1-q*.45;
  c.drawImage(frame,0,0);
  c.restore();
  c.save();
  c.lineCap='round';c.lineJoin='round';
  const daylight=!p.night&&localHour()<18.5&&localHour()>5.5;
  for(const [width,shade] of [[.030,'#1d919037'],[.011,'#96f9ea68'],[.003,daylight?'#fff0c1':'#c2fff9']]){
    c.strokeStyle=shade;c.lineWidth=max(pixels,min(W,H)*width);c.stroke(wave);
  }
  c.restore();
}
function paint(dt) {
  if(game.mode==='fish')paintFishery(ctx,dt);
  else paintActivity(ctx,dt);
  vignette(ctx);
  if(waterCut)washAcross(ctx);
}
function frame(now) {
  if(!started)return;
  const interval=(now-lastFrame)*.001;
  if(interval<.0075){
    requestAnimationFrame(frame);
    return;
  }
  lastFrame=now;
  const dt=clamp(interval,0,.10);
  if(!($('sheet').open||document.hidden||game.paused)) {
    if(noticeTime>0){
      noticeTime-=dt;
      if(noticeTime<=0)clearNotice();
    }
    anim+=dt*(p.motion?.182:1);
    game.time+=dt;
    advanceWorld(dt);
    game.pulse=max(0,game.pulse-dt*2.95);
    game.flash=max(0,game.flash-dt*1.71);
    if(game.mode==='fish') {
      tickFishing(dt);meterFrame();
    }else tickActivity(dt);
    audio.tick(musicScene(),game.stage==='song'||game.mode==='stars');
    const calm=(game.mode==='fish'&&resting()&&game.stage!=='win')||['tank','island','river'].includes(game.mode);
    const minInterval=calm?(p.motion?64:22):13;
    if(now-lastPaint>=minInterval) {
      const elapsed=clamp((now-lastPaint)*.001,0,.12);
      paint(elapsed*(p.motion?.182:1));
      lastPaint=now;
    }
    if(p.quality==='auto' && interval<.45 && viewScale>.67) {
      qualityTime+=interval;qualityFrames++;
      if(qualityTime>3.6) {
        if(qualityFrames/qualityTime<25) { viewScale*=.78;fit(); }
        qualityFrames=0;qualityTime=0;
      }
    }
  }
  requestAnimationFrame(frame);
}
function resetKeys() {
  if(game.mode!=='fish')upActivity();
  release();primaryKey=null;activePointer=null;keys.clear();
}
function primary(event,position=null) {
  if(!started||$('sheet').open||game.paused||game.photo)return;
  audio.unlock();
  if(game.mode==='fish')activityPress(position);
  else pressActivity(position,event?.button===2?-1:1);
}
function localPoint(event) {
  const rect=canvas.getBoundingClientRect();
  return [clamp((event.clientX-rect.left)/rect.width),clamp((event.clientY-rect.top)/rect.height)];
}
function down(event) {
  if(game.photo){wakeCamera();return;}
  if(game.mode==='duet'&&event.currentTarget===canvas&&event.button===0) {
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    expedition?.touchDown?.(event.pointerId,localPoint(event));return;
  }
  if(activePointer!==null || (event.button!==0 && !(['river','passage'].includes(game.mode)&&event.button===2)))return;
  if($('sheet').open||!started)return;
  const water=event.currentTarget===canvas;
  const pos=water?localPoint(event):null;
  if(water && game.mode==='fish'&&resting() && (pos[1]<.51 || pos[0]<.38 || pos[1]>.89))return;
  event.preventDefault();
  activePointer=event.pointerId;
  event.currentTarget.setPointerCapture(event.pointerId);
  primary(event,pos);
}
function up(event) {
  if(game.mode==='duet')expedition?.touchUp?.(event.pointerId);
  if(activePointer!==event.pointerId)return;
  activePointer=null;
  if(!primaryKey){
    if(event.type==='pointerup')letOutLine();
    else release();
    if(game.mode!=='fish')upActivity();
  }
}
function interfaceKeys(e) {
  if(!started)return;
  if($('sheet').open) {
    if(e.key==='Escape'){e.preventDefault();back();}
    return;
  }
  if(game.photo){
    if(e.key==='Escape')photo(false);
    if(e.code==='Space'){e.preventDefault();takePhoto();}
    return;
  }
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Escape'||e.code==='KeyP'){
    e.preventDefault();
    if(e.repeat)return;
    if(game.mode==='fish'&&resting()&&!game.cup&&!leg)navigate('settings');
    else pausePanel();
    return;
  }
  if(e.code==='Space' || (e.code==='Enter' && !e.target.closest('button:not(#action)'))) {
    if(e.code==='Space' && e.target.closest('button:not(#action)')?.matches(':focus-visible'))return;
    e.preventDefault();
    if(e.repeat||primaryKey)return;
    primaryKey=e.code;
    primary(e);return;
  }
  keys.add(e.code);
  if(game.mode!=='fish') {
    if(e.code.startsWith('Arrow'))e.preventDefault();
    activityKey(e);return;
  }
  if(!resting()||e.repeat||game.cup||leg)return;
  const open={KeyM:'map',KeyB:'guide',KeyJ:'tasks',KeyV:'hold',KeyS:'settings'};
  if(open[e.code])navigate(open[e.code]);
  if(e.code==='KeyL'&&p.night)toggleLamp();
}
function toggleSound() {
  p.sound=!p.sound;save();
  if(p.sound){audio.unlock();audio.play('bell',660);}
  else audio.adjust(true);
  updateHud();
}
function bind() {
  for(const target of [canvas,$('action')]){
    target.addEventListener('pointerdown',down);
    target.addEventListener('lostpointercapture',up);
    target.addEventListener('contextmenu',e=>e.preventDefault());
  }
  canvas.addEventListener('wheel',e=>{
    if(!expedition?.zoom||game.paused||e.ctrlKey||!e.deltaY)return;
    if(expedition.zoom(-Math.sign(e.deltaY)))e.preventDefault();
  },{passive:false});
  canvas.addEventListener('pointermove',e=>{
    if(game.photo){wakeCamera();return;}
    if(game.mode!=='fish'&&e.pointerId===activePointer)moveActivity(localPoint(e));
    else if(e.pointerType==='mouse'&&activePointer===null&&!primaryKey&&!game.paused&&!$('sheet').open)
      expedition?.hover?.(localPoint(e));
  });
  $('action').addEventListener('click',e=>{if(!e.detail)primary(e);});
  // Touch browsers can omit the second finger's click while the first
  // steers on the canvas. These two actions already have a cooldown.
  $('special').addEventListener('pointerdown',event=>{
    if(event.isPrimary||event.pointerType!=='touch'||game.paused)return;
    const control=event.target.closest('button[data-act="dash"],button[data-act="ping"]');
    if(!control||control.disabled)return;
    event.preventDefault();
    activityButton(control.dataset.act,0);
  });
  window.addEventListener('pointerup',up);
  window.addEventListener('pointercancel',up);
  window.addEventListener('keydown',interfaceKeys);
  window.addEventListener('keyup',e=>{
    keys.delete(e.code);
    expedition?.keyup?.(e);
    if(e.code===primaryKey){
      primaryKey=null;
      if(activePointer===null){
        letOutLine();
        if(['flight','cruise','tank','passage'].includes(game.mode))upActivity();
      }
    }
  });
  function loseFocus() {
    if($('sheet').open)return;
    if(resting()&&game.mode==='fish'&&!game.cup&&!leg){resetKeys();return;}
    pausePanel(true);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)loseFocus();
    lastFrame=performance.now();
    audio.adjust(document.hidden||menu.name==='pause');
  });
  window.addEventListener('blur',loseFocus);
  window.addEventListener('resize',()=>{
    clearTimeout(resizeAt);resizeAt=setTimeout(fit,85);
  });
  $('sound').onclick=toggleSound;
  $('dismiss').onclick=()=>{
    if(menu.name==='finish'||menu.history.some(entry=>entry.name==='finish'))returnHome();
    else closeSheet();
  };
  $('panelBack').onclick=back;
  $('sheet').addEventListener('cancel',event=>{event.preventDefault();back();});
  $('sheet').addEventListener('click',e=>{
    if(e.target!==$('sheet'))return;
    const r=e.target.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back();
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b || b.disabled || b.id==='action')return;
    if(e.detail)b.blur();
    if(!b.dataset.show&&!b.dataset.act)return;
    if(menu.name!=='pause')audio.unlock();
    if(game.mode==='passage'&&$('special').hasAttribute('data-busy')&&b.closest('#special')&&b.id!=='tailWind'&&b.id!=='racePause')return;
    if(b.dataset.show)navigate(b.dataset.show);
    else interact(b.dataset.act,Number(b.dataset.id||0),b);
  });
  window.addEventListener('pagehide',()=>{expedition?.checkpoint?.();save();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)expedition?.checkpoint?.();});
  $('importSave').onchange=readSaveFile;
  $('importSong').onchange=readSong;
}

async function begin() {
  try {
    await Promise.all([
      loadPictures(/* PICTURES */),
      document.fonts.load('500 18px Harbor','归潮航记 123'),
      document.fonts.load('36px Brush','归潮航记')
    ]);
    bind();
    updateHud();
    fit();
    started=true;
    sailHome();
    $('boot').hidden=true;
    $('hud').hidden=false;
    lastFrame=performance.now();
    lastPaint=lastFrame;
    requestAnimationFrame(frame);
  }catch(error){
    console.error(error);
    $('loadLabel').textContent='加载失败，请用新版浏览器重新打开文件';
  }
}
begin();
