function toolArt(key,title,badge) {
  return `<span class="disc">${icon(key)}</span><span>${title}</span>${badge===undefined?'':`<span class="badge">${badge}</span>`}`;
}
const cash=n=>`<span class="money">${icon('coin')}${n.toLocaleString('zh-CN')}</span>`;
const money=n=>n>=1000000?floor(n/10000)+'万':n.toLocaleString('zh-CN');
let noticeTime=0;
function notice(text,seconds=2.2) {
  if($('sheet').open) {
    const el=$('feedback');
    if(el)el.textContent=text;
    return;
  }
  $('notify').textContent=text;
  $('notify').hidden=false;
  noticeTime=seconds;
}
function clearNotice() {
  noticeTime=0;$('notify').hidden=true;
}
function lastHint() {
  if(leg)return '远征 · '+destinations[leg.id][1]+(isFull()?' · 满舱放流':'');
  if(game.cup)return isFull()?'满舱放流 · 钓获照常计分':'连钓得分 · 点击再抛一竿';
  if(p.focus&&zoneOf(p.focus-1)===currentZone()){
    const possible=weightsForCast(false).some(entry=>entry.id===p.focus-1&&entry.value>0);
    return possible?'追踪 '+species[p.focus-1].name+' · 最多再收获 '+max(1,4-p.aimMiss)+' 次':
      '追踪条件已改变 · 在图鉴重新定位';
  }
  if(p.night)return '先等浮漂猛沉再提竿，再跟着灯火击拍';
  if(p.total<1)return '点击水面，或按下抛竿';
  if(p.total<4)return '瞄准发光鱼群，遇见稀有鱼';
  if(p.total<8)return '天黑后回栈桥观漂，或出海找夜鱼';
  return p.chain>2 ? `连续钓获 ${p.chain} 条 · 鱼获估价提高`:'点击水面选择落点';
}
function castCaption(name,key='hook',urgent=false) {
  const button=$('action');
  const id=name+key;
  if(button.dataset.label!==id) {
    button.dataset.label=id;
    button.innerHTML=icon(key)+`<strong>${name}</strong><kbd>Space</kbd>`;
    button.setAttribute('aria-label',name);
  }
  button.classList.toggle('urgent',urgent);
}
function updateHud() {
  const atSea=game.mode==='fish';
  $('game').classList.toggle('night',p.night);
  $('hud').hidden=game.photo;
  $('camera').hidden=!game.photo;
  $('head').hidden=$('dock').hidden=!atSea;
  $('activityHead').hidden=$('special').hidden=atSea;
  $('hud').classList.toggle('activeCast',!resting());
  $('hud').classList.toggle('competing',!!(game.cup||leg));
  $('cupBar').hidden=!atSea||!(game.cup||leg);
  $('result').hidden=true;
  $('playMeter').hidden=true;
  if(!atSea)return;
  const place=ports[currentZone()],night=shoreAlmanac();
  const dock=tradingPorts[portHere()];
  $('map').innerHTML=icon(place.icon)+'<span>'+(dock?.name||place.name)+'</span>'+icon('down');
  $('switchWorld').innerHTML=icon('pack')+'<span>活水舱 '+p.sea.hold.length+'/'+holdSize()+'</span>';
  $('switchWorld').title='查看活水舱';
  $('switchWorld').setAttribute('aria-label','活水舱');
  $('resumeSea').disabled=!resting()||!!game.cup||!!leg;
  $('purse').innerHTML=icon('coin')+money(p.coins)+icon('plus');
  $('purse').title=`${p.coins} 枚金币 · 打开商店`;
  $('sound').innerHTML=icon(p.sound?'sound':'mute');
  $('sound').title=p.sound?'关闭声音':'开启声音';
  $('sound').setAttribute('aria-label',$('sound').title);
  $('settings').innerHTML=icon(resting()&&!game.cup&&!leg?'settings':'pause');
  $('settings').title=resting()&&!game.cup&&!leg?'设置与玩法':'暂停';
  $('settings').setAttribute('aria-label',$('settings').title);
  $('capture').innerHTML=icon('camera');
  $('calendar').hidden=!p.night;
  shoreSkyLabel(night);
  $('track').hidden=!p.focus;
  if(p.focus)$('track').innerHTML=icon('target')+species[p.focus-1].name;
  $('guide').innerHTML=toolArt('guide','图鉴');
  $('tasks').innerHTML=toolArt('notes','手记',anyGift()?'':undefined);
  $('travel').innerHTML=toolArt('island','港区');
  const equipped=baits[p.bait];
  $('tackle').innerHTML=p.night ? toolArt('lantern',p.lit?'熄灯':'点灯') :
    toolArt(p.bait?equipped.icon:'pack','鱼饵',p.bait?p.stock[p.bait]:undefined);
  $('tackle').title=p.night?'切换灯火，改变聚集的鱼种':'当前使用'+equipped.name;
  $('tackle').dataset.act=p.night?'lamp':'bait';
  $('action').className='cast';
  let tip='';
  switch(game.stage){
    case 'idle':castCaption('抛竿');tip=lastHint();break;
    case 'cast':castCaption('抛竿');tip=game.cast.school?'鱼群命中 · 稀有率提升':'';break;
    case 'wait':castCaption('等待','clock');tip='轻啄别动 · 看到感叹号再提竿';break;
    case 'bite':castCaption('提竿','hook',true);tip=p.night?'快提竿！随后跟着灯火击拍':game.cast.easy?'现在点击提竿':'有鱼上钩！按住收线';break;
    case 'reel':
      castCaption('收线','reel');tip='按住收线 · 红区前松开';
      $('playMeter').hidden=false;
      $('playMeter').innerHTML=`<div class="fight" id="fight"><div class="meterhead"><span id="strain">张力</span><b id="distance"></b></div><div class="pull"><span id="waveZone"></span><i id="needle"></i></div><div class="rail"><i id="progress"></i></div></div>`;
      break;
    case 'song':
      castCaption('击拍','bell');tip='音符进入金环时，点击或按空格';
      $('playMeter').hidden=false;
      $('playMeter').innerHTML=`<div class="song"><div class="meterhead"><span id="rhythm"></span><b id="judgement">跟着灯火击拍</b></div><canvas width="828" height="100" id="notes"></canvas></div>`;
      break;
    case 'win':case 'lost':
      if(leg)castCaption('远征','compass');
      else castCaption('再抛','reset');
      renderCatch();
      break;
  }
  $('tip').textContent=tip;
  alignMeter();
  if(leg)$('cupBar').innerHTML=`<div class="glass">${icon('whale')} 远征 <span class="heart">${hearts((p.run||leg.result.run).hull)}</span></div>`;
  if(game.cup)$('cupBar').innerHTML=`<div class="glass">${icon('cup')}<span id="timer"></span></div><div class="glass"><b id="score">${game.cup.score} 分</b></div>`;
  meterFrame();
}
function shoreSkyLabel(now){
  const calendar=$('calendar'),label=now.name+' · '+now.sky;
  if(calendar.getAttribute('aria-label')===label)return;
  calendar.setAttribute('aria-label',label);
  calendar.innerHTML=icon('moon')+label+icon('down');
  $('map').title='当前海况 · '+now.sky;
}
function renderCatch() {
  const res=game.result;
  $('result').hidden=false;
  if(res.reason){
    $('result').innerHTML=`<div class="catch lost"><strong>${res.reason}</strong><span class="desc">${res.detail||'换个节奏，再试一竿'}</span></div>`;
    return;
  }
  const f=res.f,rarity=levels[f.tier];
  const label=[res.isNew?'新发现':res.best?'长度纪录':'',res.glint?'闪光':'',res.perfect?'完美':''].filter(Boolean).join(' · ');
  let note=res.note?`<span class="ribbon">${res.note}</span>`:'';
  if(res.isNew&&!game.cup&&!leg) {
    const caption=res.note==='图鉴收到新信'?'打开来信':res.note+' · 读信';
    note=command('letter',f.id,icon('letter')+caption+icon('next'),'ribbon');
  }
  $('result').innerHTML=`<div class="catch ${res.glint||f.tier===3?'special':''}" style="--glint:${colors[f.tier]}">
    ${note}
    <div class="art"><img alt="" src="${portraitURL(f.id)}"></div>
    <div><div class="record">${rarity} <strong>${label}</strong></div>
    <h3>${f.name}</h3><div class="numbers">${res.length.toFixed(1)} cm · ${res.kept?'已入舱':'满舱放流'}</div>
    <div class="desc">${res.plus?'挑战 +'+res.plus+' 分 · ':''}${res.detail}</div>${res.released?`<div class="desc">${res.released}</div>`:''}</div></div>`;
}

function setLabel(id,label) {
  const node=$(id);
  if(node.textContent!==label)node.textContent=label;
}
function songFrame(s,t) {
  const {times,notes,tolerance}=s.chart;
  const required=beatsNeeded(s);
  const net=max(0,s.hits-floor(s.extra/3));
  setLabel('rhythm',`命中 ${net} / ${times.length} · 需 ${required} 拍`);
  const message=$('judgement');
  const playable=abs(t-times[s.beat])<=tolerance;
  if(!playable && t-s.lastMark<.43 && s.lastMark) {
    const hit=s.marks.at(-1);
    setLabel('judgement',s.early?(s.extra%3?'抢拍了，稍等':'抢拍 3 次 −1'):['错过','命中','精准！'][hit]);
    message.style.color=s.early?'var(--gold)':['var(--red)','var(--aqua)','var(--gold)'][hit];
  }else{
    setLabel('judgement',s.beat===times.length?'尾声':playable?'现在！':'等音符到金环');
    message.style.color='var(--gold)';
  }
  const sheet=$('notes'),c=sheet.getContext('2d');
  const x=137,y=51,velocity=331;
  c.clearRect(0,0,828,100);
  c.lineCap='round';
  curve(c,[0,y,818,y],'#8bc6d96b',3.7);
  const pulse=game.pulse;
  const inner=37+pulse*6;
  const width=tolerance*velocity;
  c.fillStyle=linear(c,x-width,y,x+width,y,'#b3ffc000','#ffeea34a','#ceffdb00');
  c.fillRect(x-width,4,width*2,95);
  oval(c,x,y,inner,inner,'#5c481c5b','#ffd86b',4.6);
  oval(c,x,y,inner-7,inner-7,null,'#fff4ce8c',1.4);
  glow(c,x,y,69,'#ffb54f',.24+pulse*.47);
  for(let i=0;i<times.length;i++){
    const xx=x+(times[i]-t)*velocity;
    if(xx>862||xx<-22 || s.marks[i]>0)continue;
    const active=i===s.beat;
    const ready=active&&abs(times[i]-t)<=tolerance;
    const color=ready?'#ffe485':active?'#7effeb':'#8cbaff';
    const r=active?24:19;
    c.save();c.globalAlpha=i<s.beat?.25:1;
    glow(c,xx,y,1.7*r,color,.47);
    oval(c,xx,y,r,r,color,'#efffff',2.4);
    sparkle(c,xx,y,r*.81,'#184f6e');
    if(notes[i]>500)oval(c,xx,y-r-6,3,3,color);
    c.restore();
  }
}
function strainText(s,t,warn) {
  if(warn)return '张力过高，松开！';
  if(s.slack>.3)return '线松了，快按住！';
  if(t-s.lastWave<.59)return '乘浪 ×'+s.waves+' · 收线加速';
  if(s.move||s.warning){
    const move=s.move?pulls[s.move]:s.warning;
    const action=move.force>0?'准备松线':'趁势收线';
    return (s.warning?'即将':'正在')+move.name+' · '+action;
  }
  if(s.swift&&t<.48)return '迅速提竿！';
  if(!s.armed&&s.waves<=s.fish.tier)return '放松到青区左端';
  if(waveReady(s)&&game.hold&&inWave(s))return '松手乘浪！';
  return '张力 · 保持在青区';
}
function meterFrame() {
  if(game.cup)setLabel('timer',Math.ceil(game.cup.left)+' s');
  if(resting())return;
  const s=game.cast;
  if(game.stage==='reel'){
    setLabel('distance',`收线 ${round(clamp(s.progress)*100)}%`);
    $('needle').style.left=s.tension*100+'%';
    $('progress').style.width=clamp(s.progress)*100+'%';
    const zone=$('waveZone');
    zone.hidden=s.waves>s.fish.tier;
    zone.style.left=s.gold*100+'%';
    zone.style.width=s.radius*200+'%';
    zone.classList.toggle('charged',s.armed);
    zone.classList.toggle('ready',game.hold&&inWave(s));
    const warn=s.tension>.8;
    $('fight').classList.toggle('hazard',warn);
    $('fight').classList.toggle('surging',game.elapsed-s.lastWave<.59);
    setLabel('strain',strainText(s,game.elapsed,warn));
    setLabel('tip',zone.hidden?'按住收线 · 红区前松开':'按住收线 · 金区松手乘浪');
    castCaption(warn?'松开':'收线','reel');
    $('action').classList.toggle('release',warn);
    $('action').classList.toggle('pressed',game.hold);
  }
  if(game.stage==='song')songFrame(s,game.elapsed);
}
