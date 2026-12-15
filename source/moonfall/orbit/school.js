// Independent, interruptible lesson. Never assign to the flight log or change a score.
// Its first two segments use the same real commands as the first accuracy trial.
let school=null;
function beginSchool(){
 opened()?.close();
 if(pure)hideUI(false);
 switchFront('school');
 const course=lessonAt(0);
 const start=course.n+course.d.steps[0][1];
 const track=B.split(course.demo,start);
 const phases=course.d.steps.slice(1);
 school={track,phases,stage:0,elapsed:0,carry:0,held:false,lastPrediction:-1,wasRunning:false};
 $('coachGo').focus({preventScroll:true});paintSchool();
}
function endSchool(){school=null;backToDeck()}
function holdSchool(key,isDown){
 const h=school;if(!h||front!=='school')return;
 const desired=['KeyW','KeyD','Space'][h.stage];
 if(!desired)return;
 if(!isDown){
   if(h.key===key&&h.stage<2){h.held=false;h.key=null;h.carry=0;dirty=true;audio.update()}
   return;
 }
 if(h.held)return;
 if(key!==desired&&key!=='button'){
   h.wrong=true;dirty=true;return;
 }
 h.wrong=false;h.key=key;h.held=true;h.carry=0;lastRaf=performance.now();dirty=true;
 audio.tone(390,.12);audio.update();
}
function schoolKey(e){
 if(e.code==='KeyR'){e.preventDefault();if(!e.repeat)beginSchool();return}
 if((e.code==='Enter'||e.code==='Space')&&e.target.closest('button')&&e.target!==$('coachGo'))return;
 if(!['KeyW','KeyA','KeyD','KeyS','ArrowUp','ArrowRight','ArrowLeft','ArrowDown','Space','Enter'].includes(e.code))return;
 e.preventDefault();if(e.repeat)return;
 if(school.stage===3){if(e.code==='Space'||e.code==='Enter')endSchool();return}
 holdSchool(e.code==='Enter'?'button':e.code,true);
}
function pauseSchool(){
 if(!school)return;
 school.held=false;school.key=null;school.carry=0;dirty=true;audio.update();
}
function bindSchool(){
 const b=$('coachGo');
 $('quitSchool').onclick=endSchool;$('schoolReset').onclick=beginSchool;
 $('nextFlight').onclick=()=>{endSchool();launchTrial(0)};
 b.onpointerdown=e=>{
   if(e.button||school.stage===3)return;
   e.preventDefault();b.setPointerCapture(e.pointerId);holdSchool('button',true);
 };
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>holdSchool('button',false));
 b.oncontextmenu=e=>e.preventDefault();
 b.onclick=e=>{
   if(school.stage===3)endSchool();
   else if(!e.detail&&!school.held)holdSchool('button',true);
 };
 document.addEventListener('keyup',e=>{if(front==='school')holdSchool(e.code==='Enter'?'button':e.code,false)});
}
function schoolFrame(dt){
 const h=school;
 if(h.held){
   const final=h.stage===2;
   h.carry+=dt*HZ*(final?2.6:.54);
   const [key,limit]=final?[0,O.DEADLINE]:h.phases[h.stage];
   while(h.carry>=1){
     const state=B.append(h.track,getWorld(0),128|key);
     h.carry--;h.elapsed++;
     if(h.elapsed>=limit||state.end){
       h.stage=state.end?3:h.stage+1;h.elapsed=0;h.key=null;h.held=false;h.carry=0;
       audio.tone(554,.23);audio.tone(830,.37,.12);
       if(state.end)audio.tone(1108,.82,.27);
       break;
     }
   }
   dirty=true;
 }
 if(dirty)paintSchool();
}
function paintSchool(){
 const h=school,w0=getWorld(0),a=h.track.frames.at(-1),stage=h.stage;
 const camMode=stage<2||stage===2&&!h.held&&!h.elapsed?2:0;
 const view={mode:camMode,yaw:0,pitch:0,zoom:camMode===2?.87:1};
 if(camMode===0){
   const k=O.smooth(1,13,a.y);
   view.shot={fov:.45,d:22+k*5,yaw:-.44-.37*k,pitch:.155+.94*k,x:.12,y:.025};
 }
 const cam=renderer.render(a,view,a.n/HZ);
 if(h.lastPrediction<0||a.n-h.lastPrediction>6||!h.held||a.end){
   h.pred=a.end?a:O.predict(w0,a,128,150).s;h.lastPrediction=a.n;
 }
 const err=Math.hypot(h.pred.x,h.pred.z);
 const panel=panelCanvas($('markers'));
 if(panel&&camMode===2){
   const {c}=panel,center=cam.project([0,.12,0]),edge=cam.project([4,.12,0]);
   const q=cam.project([h.pred.x,.18,h.pred.z]),r=Math.abs(center.x-edge.x);
   circ(c,center.x,center.y,r,'#52ffd529',true);circ(c,center.x,center.y,r,'#67ffd7',false,2);
   target(c,center.x,center.y,r+5,'#d9fff475');
   const colour=err<1?'#92ffe1':'#ffb366';
   stroke(c,[[q.x,q.y],[center.x,center.y]],'#0b1720a0',4);
   c.setLineDash([4,5]);stroke(c,[[q.x,q.y],[center.x,center.y]],colour,2);c.setLineDash([]);
   circ(c,q.x,q.y,10,'#091328',true);circ(c,q.x,q.y,8,colour,false,2);circ(c,q.x,q.y,3,colour,true);
   if(panel.width>640)pill(c,q.x-62,q.y,'松手落点',colour,12);
 }
 put('stageTag',['01　向前平移','02　向右修正','03　松手缓降','完成'][stage]);
 put('schoolAlt',fmt(a.gap)+' m');put('schoolErr',fmt(err,2)+' m');
 const ok=a.end==='land';
 const commands=['按住 W，向北飞','按住 D，向右飞',h.held?'不用再按，观察飞船刹停':'松开方向键，按空格着陆',ok?'第一次软着陆成功':'再试一次'];
 const why=['让橙点往绿圈移动。松手会暂停，按久也不会飞过头。','橙点是现在松手的落点。向右修正，让它靠近圆心。','辅助驾驶会刹停横移，再缓慢下降。正式飞行中松手不会暂停。',ok?'四脚入台，中心偏差 '+fmt(err,2)+' 米。练习不计入挑战成绩。':'点击重试，从第一步开始。'];
 const button=['↑　按住向北','→　按住向右',h.held?'正在着陆…':'开始缓降','返回座舱'][stage];
 put('commandText',commands[stage]);put('teachReason',h.wrong?'方向不对也没关系。按下右侧或下方的橙色按钮就能继续。':why[stage]);
 put('coachGo',button);$('coachGo').classList.toggle('holding',h.held);
 toggle('nextFlight',stage===3&&ok);
 const progress=stage===3?1:(stage+(stage<2?h.elapsed/h.phases[stage][1]:1-clamp(a.y/16.22)))/3;
 $('learnProgress').style.transform='scaleX('+progress+')';
 if(h.wasRunning!==h.held){h.wasRunning=h.held;audio.update()}
 dirty=false;
}
// Counterfactual "release now" guidance, independent of the held-command forecast.
let coachPrediction=null;
function predictRelease(){
 if(drill||mode!==O.AID||isReplay||s.end||s.cut||!drawPath){coachPrediction=null;return}
 if(!coachPrediction||coachPrediction.w!==w||coachPrediction.log!==log||s.n<coachPrediction.n||s.n-coachPrediction.n>=16||coachPrediction.bits!==bits){
   const a=!bits&&forecast?.s.end?forecast.s:O.predict(w,s,128,150).s;
   coachPrediction={w,log,bits,n:s.n,a,ready:a.end==='land'};
 }
}
function hintFor(a,ok){
 if(ok)return '松开方向键，保持缓降';
 if(a.end==='miss'&&s.gap<6&&s.vy< -2)return '按 ↑ 减缓下降，或按 Z 回退';
 if(a.end==='out')return '按 3 俯视，向平台靠近';
 const x=Math.abs(a.x),z=Math.abs(a.z),v=[];
 if(z>=.45*x)v.push(a.z>=0?'W':'S');
 if(x>=.45*z)v.push(a.x>=0?'A':'D');
 if(Math.max(x,z)<1)return '松开方向键，先稳住姿态';
 return '点按 '+v.join(' + ')+' 修正　·　松手预计偏离 '+fmt(Math.hypot(x,z))+' m';
}
function drawRelease(c,cam,W,H){
 if(!coachPrediction)return;
 const {a,ready}=coachPrediction;
 const p=cam.project([a.x,a.y+.17,a.z]);
 if(p.z<1||p.x<10||p.x>W-10||p.y<10||p.y>H*(W<760?.74:.88))return;
 const col=ready?mint:'#ffc18b';
 circ(c,p.x,p.y,8,'#060e1c',true);circ(c,p.x,p.y,7,col,false,2);circ(c,p.x,p.y,2,col,true);
 if(W>770&&p.x<W*.77&&p.y<H*.8)pill(c,p.x+56,p.y,'松手落点',col,11);
}
