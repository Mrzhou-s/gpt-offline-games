// Scoring is only enabled by a fresh challenge start. The pilot can review, retry or
// fly the example, but neither a replay nor an imported flight can set a best.
let drill=null;
const lessons=new Map(),personal=new Map(),scoreKey=i=>'moonfall:orbit:accuracy:2:'+i;
function lessonAt(i){if(!lessons.has(i))lessons.set(i,Trials.generate(getWorld(i)));return lessons.get(i)}
function readBest(i){
 if(personal.has(i))return personal.get(i);
 let best=null;
 try{
   const raw=localStorage.getItem(scoreKey(i));
   if(raw&&raw.length<B.MAX_FILE){const trace=B.unpack(getWorld(i),JSON.parse(raw));const score=Trials.judge(lessonAt(i),trace);if(score?.success)best={score,trace}}
 }catch{}
 personal.set(i,best);return best;
}
function recordResult(){
 if(!drill||drill.demo||drill.practice||isReplay||!s.end)return;
 const score=Trials.judge(drill,log);if(!score?.success)return;
 const old=readBest(w.site)?.score;
 if(old&&(score.err>old.err||score.err===old.err&&score.elapsed>=old.elapsed))return;
 personal.set(w.site,{score,trace:log});drill.recordTick=s.n;
 try{localStorage.setItem(scoreKey(w.site),JSON.stringify(B.pack(log)))}catch{}
}
function showSet(challenges){
 pressed($('ordinary'),!challenges);pressed($('setTrials'),challenges);
 toggle('siteList',!challenges);toggle('lessonList',challenges);toggle('trialNotes',challenges);
 if(!challenges)return;
 const list=$('lessonList');list.replaceChildren();
 Trials.definitions.forEach((d,i)=>{
   const best=readBest(i)?.score,m=O.missions[i];
   const row=document.createElement('section');row.className='trialRow';
   row.innerHTML='<div><div class="trialName"><strong>'+m.code+'　'+d.name+'</strong><span>'+m.name+'</span></div><p>'+d.brief+'</p><div class="badgeLine"><b>中心偏差 ≤ '+d.target+' m</b><span>'+(best?'最佳 '+fmt(best.err,2)+' m · '+dec(best.elapsed)+' s · '+fmt(best.fuel)+'%':'暂无个人成绩')+'</span></div></div>';
   const act=document.createElement('div');act.className='trialActions';
   for(const [id,caption,glyph] of [['demo','示范','play'],['live','接管','joy']]){
     const button=document.createElement('button');button.dataset[id]=i;button.title=d.name+' · '+caption;button.innerHTML=icon(glyph)+caption;
     button.onclick=()=>launchTrial(i,id==='demo');act.appendChild(button);
   }
   row.appendChild(act);list.appendChild(row);
 });
}
function launchTrial(i,demo=false){
 opened()?.close();const t=lessonAt(i);
 restore(demo?t.demo:B.split(t.start,t.n),t.n,false);
 drill={...t,demoTrack:t.demo,demo,practice:false,recordTick:-1};
 isReplay=demo;mode=O.AID;rate=1;put('rate','1×');viewpoint(2);drawPath=true;
 timeline();invalidate();sync();if(demo)play(true);
}
function retryFlight(){if(drill)launchTrial(drill.site,false);else reset()}
function timeFloor(){return drill?.n??0}
function syncCourse(){
 const active=!!drill;
 $('orbit').classList.toggle('trial',active);toggle('leaveCourse',active);toggle('trip',!active);
 put('mission',active?drill.d.name:w.m.name);$('scrub').min=timeFloor();
 if(!active)return;
 $('back').disabled=s.n<=drill.n;
 const autoButton=document.querySelector('[data-mode="0"]');autoButton.disabled=true;
 $('scrub').disabled=log.commands.length===drill.n;
}
function courseReport(){
 const grade=Trials.judge(drill,log),demo=drill.demo||isReplay;
 const won=!!grade?.success,err=grade?.err??Math.hypot(s.x,s.z);
 const status=demo?'示范':drill.practice?'练习':drill.recordTick===s.n?'个人最佳':'接管挑战';
 put('flightTag',status+' · '+drill.d.name+'  /  '+dec((s.n-drill.n)/HZ)+' s');
 put('outcome',demo?'示范完成':won?'挑战成功':s.end==='land'?'落点超出目标':resultTitle(s));
 $('outcome').classList.toggle('bad',!won);
 const note=won?'中心偏差 '+fmt(err,2)+' m，剩余燃料 '+fmt(s.fuel)+'%。':s.end==='out'?'超出任务范围。':(s.end==='land'?'':O.issues(s).map(k=>labels[k]).join('、')+'。')+'中心偏差 '+fmt(err,2)+' m，目标 ≤ '+drill.d.target+' m。';
 put('why',note);
 $('continue').innerHTML=demo||!won?icon('back')+(demo?'亲自接管':'再试一次'):icon('skip')+(drill.site===2?'查看成绩':'下一挑战');
}
function courseNext(){
 if(drill.demo||!Trials.judge(drill,log)?.success)retryFlight();
 else if(drill.site===2)missionMenu(true);else launchTrial(drill.site+1);
}
function courseMessage(){
 const cmd=log.commands[Math.max(drill.n,s.n-1)]||128;
 if(drill.demo&&isReplay){
   const labels={4:'向北',8:'向南',1:'向西',2:'向东'};
   return '示范 · '+(labels[cmd&15]||'松手缓降')+' · '+dec((s.n-drill.n)/HZ,1)+' s';
 }
 const dist=Math.hypot(s.x,s.z);
 if(!isLive&&s.n===drill.n)return '接管挑战 · 中心偏差 ≤ '+drill.d.target+' m';
 if(mode===O.DIRECT||!drill.guide)return '中心偏差 '+fmt(dist)+' m · 目标 ≤ '+drill.d.target+' m';
 const p=drill.guide,err=Math.hypot(p.x,p.z);
 if(p.end==='out')return '预计超出任务范围';
 if(err<=drill.d.target&&p.end==='land')return '松手后预计达标 · '+fmt(err,2)+' m';
 const dir=['西','西北','北','东北','东','东南','南','西南'];
 const heading=dir[(Math.round(Math.atan2(p.z,p.x)*4/Math.PI)+8)%8];
 const input={'西':'A','西北':'W + A','北':'W','东北':'W + D','东':'D','东南':'S + D','南':'S','西南':'S + A'};
 return '松手后预计偏差 '+fmt(err)+' m · 向'+heading+'修正（'+input[heading]+'）';
}
function updateCourse(){
 if(!drill||isReplay||s.end||mode!==O.AID)return;
 if(!drill.guide||s.n<drill.at||s.n-drill.at>=14||drill.bits!==bits){
   drill.guide=O.predict(w,s,O.AID<<7,150).s;drill.at=s.n;drill.bits=bits;
 }
}
function courseTarget(c,cam){
 if(!drill||view.mode!==2||s.end)return;
 const center=cam.project([0,.15,0]),side=cam.project([drill.d.target,.15,0]);
 if(center.z<1)return;
 const r=Math.max(3,Math.abs(center.x-side.x));
 circ(c,center.x,center.y,r,'#8affcb33',true);circ(c,center.x,center.y,r,'#82ffcf',false,1.8);
 if(drill.guide&&!isReplay&&mode===O.AID){const g=drill.guide,q=cam.project([g.x,g.y+.16,g.z]);if(q.z>1){
   const col=g.end==='land'&&Math.hypot(g.x,g.z)<=drill.d.target?mint:coral;
   circ(c,q.x,q.y,5,'#040711ca',true);circ(c,q.x,q.y,4.4,col,false,2);
 }}
}
function bindCourse(){
 $('ordinary').onclick=()=>showSet(false);$('setTrials').onclick=()=>showSet(true);
 $('leaveCourse').onclick=()=>missionMenu(true);$('quickTrials').onclick=()=>missionMenu(true);
}
