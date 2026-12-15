// One GPU context, two viewports, one simulation clock. The shorter track holds at contact.
let twinSession=null;
function twinRange(t,n){
 t.max=Math.max(t.a.commands.length,t.b.commands.length);
 t.n=clamp(n,t.first,t.max);t.changed=true;
 const seek=$('twinSeek');seek.min=t.first;seek.max=t.max;
 const span=t.max-t.first;
 for(const [id,from,to] of [['twinLocked',t.fault,t.begin],['twinPulse',t.begin,t.begin+t.duration]]){
   const el=$(id);el.style.left=100*(from-t.first)/span+'%';el.style.width=100*Math.max(0,Math.min(to,t.max)-from)/span+'%';
 }
 const slider=$('pulseLen');range(slider,t.duration/6,t.policy.second?200:60);
 const at=t.policy.first;
 $('twinPulse').style.background=t.policy.second&&t.duration>at?'linear-gradient(90deg,var(--green) '+(100*at/t.duration)+'%,var(--blue) 0)':'';
 $('twinAction').title=Stages.description(t.policy,t.duration);
 put('pulseValue',dec(t.duration/HZ)+' s');slider.setAttribute('aria-valuetext',dec(t.duration/HZ)+' 秒');
 $('optimum').disabled=t.duration===t.policy.len;
}
function refreshTwin(t,step){
 const atEnd=t.n>=t.max;
 t.duration=step*6;
 t.b=t.duration===0?t.a:t.duration===t.policy.len?t.policy.fixed:Stages.replay(w,t.a,t.policy,t.duration);
 twinRange(t,atEnd?Infinity:t.n);
}
function openTwin(){
 if(!answer?.fixed)return;
 const fault=Number($('when').value)*30,begin=answer.begin;
 const t=twinSession={a:answer.original,b:answer.fixed,policy:answer,first:Math.max(0,fault-HZ),fault,begin,duration:answer.len,rate:0,playing:!reduced,flyby:0,changed:true,carry:0};
 put('twinSite',w.m.name+' · '+dec(fault/HZ)+' s 断推');
 put('twinAction',t.policy.second?'B · 两段总时长':'B · '+B.describe(t.policy.cmd));
 $('twinMode').innerHTML=icon('map')+'<span>俯视</span>';
 $('twinSpace').prepend($('space'));$('twin').showModal();$('twin').scrollTop=0;
 twinRange(t,reduced?begin:t.first);lastRaf=performance.now();fit();paintTwin(0);
}
function exitTwin(take=false){
 const t=twinSession;if(!t)return;
 twinSession=null;$('glass').prepend($('space'));fit();dirty=true;
 if($('twin').open)$('twin').close();
 if(take){
   $('lab').close();restore(B.split(t.a,t.begin),t.begin,false,t.b);
   rate=.5;put('rate','0.5×');setMode(t.duration?t.policy.cmd>>7:0);msg('引擎已恢复 · '+Stages.description(t.policy,t.duration),5000);
 }else if($('lab').open)$('twinOpen').focus({preventScroll:true});
}
function twinSeekTo(n){const t=twinSession;t.playing=false;t.carry=0;t.n=clamp(n,t.first,t.max);t.changed=true}
function twinToggle(){
 const t=twinSession;if(!t)return;
 if(t.n===t.max){t.n=t.first;t.carry=0}
 t.playing=!t.playing;t.changed=true;lastRaf=performance.now();
}
function sideData(prefix,state,pulse){
 const done=!!state.end,success=state.end==='land',reason=done?O.issues(state).map(k=>labels[k]).join('、'):'';
 const label=done?(success?'软着陆成功':state.end==='out'?'超出任务范围':reason):state.cut?'引擎断推':pulse?'正在干预':'自动驾驶';
 put(prefix+'Mode',label);$(prefix+'Mode').className='sideStatus'+(done?success?' good':' bad':state.cut?' warm':pulse?' good':'');
 const values=[['净空',fmt(state.gap),'m'],['垂直',fmt(state.vy,2),'m/s',Math.abs(state.vy)>2],['水平',fmt(O.planar(state),2),'m/s',O.planar(state)>1.25],done?['触地',dec(state.n/HZ),'s']:['推力',Math.round(state.throttle*100),'%']];
 const el=$(prefix+'Data');
 if(!el.childElementCount)el.innerHTML='<div><span></span><b></b><small></small></div>'.repeat(4);
 values.forEach(([name,val,unit,warning],idx)=>{
   const row=el.children[idx];[name,val,unit].forEach((v,i)=>{if(row.children[i].textContent!==String(v))row.children[i].textContent=v});
   row.children[1].className=done&&idx!==3?(warning?'bad':idx===0?'':'good'):'';
 });
}
function paintTwin(dt){
 const t=twinSession;if(!t)return;
 const slow=t.n>=t.begin-30&&t.n<t.begin+Math.min(144,t.duration+42);
 const speed=t.rate||(slow?.2:1);
 if(t.playing){
   t.carry+=dt*HZ*speed;const advance=Math.floor(t.carry);t.carry-=advance;
   if(advance){t.n=Math.min(t.max,t.n+advance);t.changed=true}
   if(t.n>=t.max)t.playing=false;
 }
 if(!dirty&&!t.changed)return;
 const a=t.a.frames[Math.min(t.n,t.a.commands.length)],b=t.b.frames[Math.min(t.n,t.b.commands.length)];
 const canvas=$('space'),W=canvas.clientWidth*.5,H=canvas.clientHeight;
 if(!W||!H)return;
 // Fit both paths in the same frame, even when a trial greatly changes the route.
 const center={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,z:(a.z+b.z)*.5};
 const sep=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),extent=Math.max(.1,Math.min(1,W/H));
 const v={mode:t.flyby,zoom:Math.max(.94,(5+.6*sep)/(9*extent)),yaw:-.44,pitch:-.025,paired:true};
 if(v.mode===2)v.zoom=Math.max(1,(sep*.64+9)/(Math.hypot(center.x,center.z)*.66+15));
 const cam=cameraFor(v,w,center,W,H);
 renderer.render(a,v,a.n/HZ,0,cam);renderer.render(b,v,b.n/HZ,1,cam);
 const active=t.n>=t.begin&&t.n<t.begin+t.duration&&!b.end;
 const action=t.policy.second&&t.n>=t.begin+t.policy.first?t.policy.second:t.policy.cmd;
 sideData('a',a,false);sideData('b',b,active);
 const both=!!(a.end&&b.end),trigger=!!(a.cut&&b.cut);
 let label=t.duration===0?'无干预 · 同一航线':both?(b.end==='land'?'B 软着陆成功':'B 未达标'):trigger?'两侧断推中':t.n<t.begin?'相同进近条件':active?B.describe(action):'已交回自动驾驶';
 if(!both&&t.duration&&t.n>=t.begin&&t.n<t.begin+t.duration&&t.n===t.begin)label='引擎重启 · 开始干预';
 put('twinSummary',label);$('twinSummary').className=both?(b.end==='land'?'good':'bad'):trigger?'warm':'';
 const diff=O.planar(b)-O.planar(a);
 put('twinDelta',(both?'触地':'当前')+'水平速度差 B − A  '+(diff>0?'+':'')+dec(diff)+' m/s');
 const glyph=t.playing?'pause':t.n===t.max?'back':'play';
 if($('twinPlay').dataset.glyph!==glyph){$('twinPlay').innerHTML=icon(glyph);$('twinPlay').dataset.glyph=glyph;title('twinPlay',t.playing?'暂停':t.n===t.max?'重新对照':'继续播放')}
 const seek=$('twinSeek');seek.value=t.n;seek.style.setProperty('--pct',100*(t.n-t.first)/(t.max-t.first)+'%');seek.setAttribute('aria-valuetext',dec(t.n/HZ,3)+' 秒');
 put('twinClock',dec(t.n/HZ,3)+' s');put('twinSpeed',t.rate?speed+'×':slow?'慢放 0.2×':'自动慢放');
 $('twinPrev').disabled=t.n===t.first;$('twinNext').disabled=t.n===t.max;
 t.changed=false;dirty=false;
}
function bindTwin(){
 $('twinOpen').onclick=openTwin;$('twin').addEventListener('close',()=>exitTwin());
 $('twinPlay').onclick=twinToggle;$('twinSeek').oninput=e=>twinSeekTo(+e.target.value);
 $('twinPrev').onclick=()=>twinSeekTo(twinSession.n-1);$('twinNext').onclick=()=>twinSeekTo(twinSession.n+1);
 $('twinSpeed').onclick=()=>{const t=twinSession,list=[0,.25,1,2,4];t.rate=list[(list.indexOf(t.rate)+1)%list.length];t.changed=true};
 $('jumpRestart').onclick=()=>twinSeekTo(twinSession.begin);$('jumpFinish').onclick=()=>twinSeekTo(twinSession.max);
 $('pulseLen').oninput=e=>refreshTwin(twinSession,+e.target.value);$('optimum').onclick=()=>refreshTwin(twinSession,twinSession.policy.len/6);
 $('twinMode').onclick=()=>{const t=twinSession;t.flyby=t.flyby?0:2;t.changed=true;$('twinMode').innerHTML=t.flyby?icon('cam')+'<span>跟飞</span>':icon('map')+'<span>俯视</span>'};
 $('restartPilot').onclick=()=>exitTwin(true);
 $('twin').addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&twinSession){e.preventDefault();twinToggle()}});
 new ResizeObserver(()=>{if(twinSession)fit()}).observe($('twinSpace'));
 document.addEventListener('visibilitychange',()=>{if(twinSession&&document.hidden)twinSeekTo(twinSession.n)});
}
