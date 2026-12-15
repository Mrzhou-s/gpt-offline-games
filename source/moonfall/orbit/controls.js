function controls(){
 bindPanels();bindTour();bindGround();quality.bind();bindCinema();$('play').onclick=startStop;$('reset').onclick=retryFlight;$('trip').onclick=trip;$('back').onclick=rewind;
 $('take').onclick=takeControl;$('audio').onclick=()=>audio.switch();
 $('rate').onclick=()=>{const order=[1,2,4,.5];rate=order[(order.indexOf(rate)+1)%order.length];put('rate',rate+'×')};
 $('hints').onclick=()=>{drawPath=!drawPath;invalidate();sync()};$('ghost').onclick=()=>{showGhost=!showGhost;sync()};
 $('clean').onclick=()=>hideUI(true);$('unclean').onclick=()=>hideUI(false);
 $('center').onclick=()=>viewpoint(view.mode);
 $('scrub').onpointerdown=()=>{stop();sync()};$('scrub').oninput=e=>seek(+e.target.value);$('scrub').onpointerup=e=>e.target.blur();
 $('fullscreen').hidden=!document.fullscreenEnabled;
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{msg('当前窗口不支持全屏')}};
 document.addEventListener('fullscreenchange',()=>{$('fullscreen').innerHTML=icon(document.fullscreenElement?'small':'full');title('fullscreen',document.fullscreenElement?'退出全屏':'全屏');fit()});
 for(const item of document.querySelectorAll('[data-cam]'))item.onclick=()=>viewpoint(+item.dataset.cam);
 for(const item of document.querySelectorAll('[data-mode]'))item.onclick=()=>setMode(+item.dataset.mode);
 for(const btn of document.querySelectorAll('[data-bit]')){
   btn.addEventListener('pointerdown',e=>{e.preventDefault();if(s.end)return;btn.setPointerCapture(e.pointerId);touches.set(e.pointerId,+btn.dataset.bit);keysChanged();pressMovement()});
   for(const type of ['pointerup','lostpointercapture','pointercancel'])btn.addEventListener(type,e=>{touches.delete(e.pointerId);keysChanged()});
   btn.oncontextmenu=e=>e.preventDefault();
 }
 const can=$('space'),drag=new Map();
 const pinch=()=>{const [a,b]=drag.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 const zoom=x=>{if(onWheels()){rover.zoom=clamp(x,.61,2.6);dirty=true;return}if(tour){tour.zoom=clamp(x,.64,1.65);toggle('tourHome',true);dirty=true;return}view.zoom=clamp(x,view.mode===2?.5:.64,view.mode===1?1.48:2.66);toggle('center',true);dirty=true};
 can.addEventListener('wheel',e=>{e.preventDefault();zoom((onWheels()?rover:tour||view).zoom*Math.exp(clamp(e.deltaY*.001,-.34,.34)))},{passive:false});
 can.onpointerdown=e=>{if(e.button!==0)return;can.setPointerCapture(e.pointerId);drag.set(e.pointerId,{x:e.clientX,y:e.clientY})};
 can.onpointermove=e=>{
   if(!drag.has(e.pointerId))return;
   const p=drag.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y,old=drag.size===2?pinch():0;
   drag.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(old)zoom((onWheels()?rover:tour||view).zoom*old/pinch());else if(onWheels()){rover.look-=dx*.005;rover.pitch+=dy*.004;rover.pitch=clamp(rover.pitch,.06,1.41);dirty=true}else if(tour){tour.look-=dx*.005;tour.pitch=clamp(tour.pitch+dy*.0045,-1.42,1.42);toggle('tourHome',true);dirty=true}else if(view.mode!==2){view.yaw-=dx*.006;view.pitch=clamp(view.pitch+dy*.0045,-1.2,1.55);toggle('center',true);dirty=true}
 };
 for(const name of ['pointercancel','lostpointercapture','pointerup'])can.addEventListener(name,e=>drag.delete(e.pointerId));
 can.ondblclick=()=>onWheels()?roverView(false):tour?tourView(tour.mode):viewpoint(view.mode);
 document.addEventListener('keydown',e=>{
   if(!ready||loadingTour||e.ctrlKey||e.metaKey||e.altKey||opened())return;if(front){frontKey(e);return}if(onWheels()){roverKey(e);return}if(tour){tourKey(e);return}const key=e.code;
   if(key==='Escape'){if(pure)hideUI(false);else if(isLive)startStop();else if(playingReport){playingReport=false;sync()}else viewpoint(view.mode);return}
   if(e.target===$('scrub')&&(key==='ArrowLeft'||key==='ArrowRight'))return;
   if(movement[key]){e.preventDefault();if(!s.end&&!e.repeat){down.add(key);keysChanged();pressMovement()}return}
   const actions={Space:startStop,KeyT:enterTour,KeyM:()=>setMode(drill?(mode===1?2:1):(mode+1)%3),KeyZ:rewind,KeyF:trip,KeyR:retryFlight,KeyH:()=>$('hints').click(),KeyB:records,KeyP:()=>hideUI(!pure),KeyC:()=>viewpoint((view.mode+1)%3),Digit1:()=>viewpoint(0),Digit2:()=>viewpoint(1),Digit3:()=>viewpoint(2),Slash:()=>modal('guide')};
   if(actions[key]){e.preventDefault();if(!e.repeat)actions[key]()}
 });
 document.addEventListener('keyup',e=>{wheelInput.delete(e.code);if(travelKeys.delete(e.code))held();if(down.delete(e.code))keysChanged()});
 const suspend=()=>{drag.clear();if(onWheels()){parkRover();return}if(front){if(front==="school")pauseSchool();if(front==="film")homeMenu();return}if(tour){playTour(false);return}stop();sync()};window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else dirty=true});
 new ResizeObserver(()=>{fit();if($('lab').open)renderSpectrum();if($('recorder').open)drawChart()}).observe($('glass'));
 can.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;suspend();if(log.commands.length)saveLog();fail('图形设备连接中断。重新加载后可在飞行记录中查看最近保存的航程。')});
}
function fail(text){for(const id of ['reel','school','titleScreen'])toggle(id,false);toggle('loading',false);put('faultInfo',text);opened()?.close();$('fallback').showModal()}
async function boot(){
 $('fallback').oncancel=e=>e.preventDefault();$('fallbackClassic').onclick=()=>classics(false);
 $('legacy').onclose=()=>{$('original').removeAttribute('srcdoc');if(!ready||dead)$('fallback').showModal();else{fit();dirty=true}};
 window.addEventListener('message',e=>{if(e.source===$('original').contentWindow&&e.data==='moonfall:exit')$('legacy').close()});
 const images=await Promise.all(['relief','stars','earth'].map(async id=>{const el=$(id);await el.decode();return el}));
 renderer=new Renderer($('space'),images);fit();reset(0);controls();ready=true;
 if(location.hash==='#deck'){$('orbit').inert=false;render(performance.now())}
 else{homeMenu();paintFront(0,performance.now())}
 toggle('loading',false);requestAnimationFrame(animate);
}
boot().catch(e=>{console.error(e);ready=false;fail('请使用启用 WebGL 2 的浏览器打开，或直接体验二维版和「一米之差」。')});
