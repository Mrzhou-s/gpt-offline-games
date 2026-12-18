const game={
  mode:'fish',stage:'idle',elapsed:0,time:0,hold:false,pulse:0,cast:null,
  result:null,paused:false,photo:false,cup:null,flash:0
};
const resting=()=>['idle','win','lost'].includes(game.stage);
function stage(value) {
  game.stage=value;
  game.elapsed=0;
  updateHud();
}
function schoolAt(t) {
  const x=.705+.137*sin(t*.35)+.046*sin(1.14*t);
  const y=.666+.043*sin(t*.597+1.1);
  return [x,y];
}
function onSchool(x,y) {
  const [u,v]=schoolAt(game.time);
  return Math.hypot((x-u)/.076,(y-v)/.058)<1.1;
}
function startCast(position) {
  if(!catchCapacity())return;
  clearNotice();
  game.result=null;
  const school=!p.night&&!!position&&onSchool(...position);
  const location=position||[.68,.699];
  const fish=chooseFish(school);
  const kit=rigState();
  const bait=p.bait,chummed=p.sea.chum>0&&p.sea.baited;
  const chart=p.night?Lantern.chart(fish.id-12,p.day,p.lit):null;
  if(chart) {
    const easy=p.relax&&!game.cup&&!leg;
    chart.tolerance=easy?.213:min(.173,.13+(townHas(3)?.009:0)+p.gear[2]*.004+kit.beat+(hasMeal(3)?.018:0)+(hasCharm(1)?.014:0));
    chart.pure=easy?.097:.065;
    if(easy)chart.times=chart.times.map(t=>t*1.18);
  }
  const habit=p.night||!p.total?null:habits[fish.id];
  const startX=clamp(location[0],.537,.919);
  const startY=clamp(location[1],.608,.767);
  game.cast={
    fish,bait,kit,chummed,school,chart,x:startX,y:startY,initialX:startX,initialY:startY,
    targetPossible:weightsForCast(school).some(e=>e.id===p.focus-1&&e.value>0),
    tension:.22,progress:0,red:0,slack:0,hot:0,precise:0,reelTime:0,
    habit,move:null,moveIndex:0,nextMove:habit?.delay,phase:0,warning:null,
    gold:.58,radius:habit?.095-fish.tier*.009:.102,armed:true,waves:0,lastWave:-1,
    wait:(school?.68:chummed?.82:1)*rand(1.68,3.36),nibbles:0,
    window:(p.night?.655:p.total===0?1.16:.782)-fish.tier*.07+kit.alarm+(p.relax&&!leg&&!game.cup?.53:0),
    angle:rand(0,TAU),lastTick:0,alarm:0,swift:false,
    beat:0,loud:0,lastTap:-1,hits:0,perfect:0,extra:0,marks:[],lastMark:0,early:false,
    easy:p.relax&&!game.cup&&!leg
  };
  if(bait===2&&fish.tier<2){
    spendBait(0);notice('本时段没有稀有鱼，已改用蚯蚓，星光饵已保留');
  }else spendBait();
  p.casts++;
  save();stage('cast');
  if(p.night)audio.night('cast');else audio.play('cast');
}
function activityPress(position=null) {
  if(game.mode!=='fish'||game.paused||game.photo||leg?.settle)return;
  if(resting()) {
    startCast(position);return;
  }
  const s=game.cast;
  if(game.stage==='bite') {
    game.hold=true;game.pulse=1;
    if(p.night){
      s.swift=game.elapsed<.27;audio.night('bite');stage('song');return;
    }
    s.swift=!s.easy&&game.elapsed<.46;
    if(s.swift)s.progress=.055;
    audio.play('splash');
    disturb(s.x,s.y,1.1);
    if(s.easy){ finishCast(true);return; }
    stage('reel');
  }else if(game.stage==='reel') {
    game.hold=true;
  }else if(game.stage==='song')tapBeat();
  else if(game.stage==='wait'&&!s.easy)finishCast(false,'提早惊鱼 · 轻啄别提竿，等浮漂猛沉');
}
function release() {
  game.hold=false;
}
function markBeat(hit,perfect=false) {
  const s=game.cast;
  const hz=s.chart.notes[s.beat];
  s.early=false;
  s.marks.push(perfect?2:hit?1:0);
  if(hit) {
    s.hits++;
    if(perfect)s.perfect++;
    game.pulse=1;
    audio.night(perfect?'perfect':'hit',hz);
    disturb(s.x,s.y,perfect?.78:.42);
  }else audio.night('miss',hz);
  s.beat++;
  s.lastMark=game.elapsed;
}
function tapBeat() {
  const s=game.cast;
  const t=game.elapsed;
  if(t-s.lastTap<.125 || s.beat>=s.chart.times.length)return;
  const delta=t-s.chart.times[s.beat];
  if(abs(delta)<=s.chart.tolerance) {
    markBeat(true,abs(delta)<=s.chart.pure);
  }else if(t>.52) {
    s.early=true;
    s.extra++;
    s.lastMark=t;
    audio.play('tap');
  }
  s.lastTap=t;
}
function beatsNeeded(s) {
  return max(1,Math.ceil(s.chart.times.length*(s.easy?.52:.73+s.fish.tier*.027))-(hasCharm(7)?1:0));
}
function advanceSong(s,t) {
  const {times,notes,tolerance}=s.chart;
  while(s.loud<times.length&&t>=times[s.loud]){
    if(s.loud>=s.beat)audio.play('bell',notes[s.loud]);
    s.loud++;game.pulse=max(.48,game.pulse);
  }
  while(s.beat<times.length && t>times[s.beat]+tolerance)markBeat(false);
  if(s.beat===times.length&&t>times.at(-1)+tolerance+.28) {
    const net=max(0,s.hits-floor(s.extra/3));
    const success=net>=beatsNeeded(s);
    finishCast(success,net<s.hits?'抢拍太多，等音符落入金环再点':'跟着金环的节拍再试一次');
  }
}
// Every fish alternates its own pulls. Positive force strains the line.
// A rising fish eases tension, giving the player a chance to reel in.
const pulls={
  dash:{name:'冲刺',force:.5,duration:.55},
  dive:{name:'下潜',force:.38,duration:1.08},
  leap:{name:'跃水',force:-.38,duration:.76},
  drift:{name:'回游',force:-.27,duration:.87},
  double:{name:'摆尾',force:.58,duration:1.05}
};
const habits=[
  ['追浪','短促冲刺，及时松手',1.5,'dash'],
  ['折返','先冲刺，再顺流回游',1.07,'dash','drift'],
  ['潜伏','持续下潜，提前放线',1.32,'dive'],
  ['翻霞','跃水后连续摆尾',1.08,'leap','double'],
  ['浮游','顺流回游，继续收线',1.23,'drift'],
  ['鼓气','连甩两下，不要急收',1.31,'double'],
  ['滑翔','冲刺后跃起，趁机收线',.92,'dash','leap'],
  ['腾渊','先深潜，再破水腾空',1.12,'dive','leap'],
  ['星跳','喜欢跃水，抓紧收线',1.33,'leap'],
  ['巡月','回游后突然加速',1.04,'drift','dash'],
  ['展翼','缓缓下潜，随后摆尾',1.02,'dive','double'],
  ['潮汐','两次甩尾引出深潜，最后跃起',.91,'double','dive','leap']
].map(([name,hint,delay,...actions])=>({name,hint,delay,actions}));

function updatePull(s,t) {
  if(!s.habit)return 0;
  const {actions}=s.habit;
  const index=s.moveIndex%actions.length;
  const type=actions[index];
  const move=pulls[type];
  const age=t-s.nextMove;
  if(age<0){
    s.warning=age>-.49?move:null;
    return 0;
  }
  if(!s.move){
    s.move=type;s.warning=null;
    audio.play(type==='leap'?'splash':'pop');
    disturb(s.x,s.y,.81);
  }
  s.phase=clamp(age/move.duration);
  if(s.phase>=1) {
    s.move=null;s.moveIndex++;
    s.nextMove+=move.duration+1.06-.14*s.fish.tier;
    disturb(s.x,s.y,type==='leap'?1.34:.5);
    return 0;
  }
  const surge=sin(PI*s.phase*(type==='double'?2:1));
  return move.force*abs(surge);
}
function waveReady(s) {
  return s.armed&&s.waves<s.fish.tier+1;
}
function inWave(s) {
  return waveReady(s)&&abs(s.tension-s.gold)<=s.radius;
}
function letOutLine() {
  if(game.hold&&game.stage==='reel'&&!game.paused) {
    const s=game.cast;
    if(inWave(s)) {
      s.armed=false;s.waves++;
      s.lastWave=game.elapsed;
      s.progress=min(1,s.progress+.103);
      game.pulse=1;
      audio.play('pearl',466*2**((s.waves-1)/4));
      disturb(s.x,s.y,1.27);
    }
  }
  release();
}
function advanceReel(s,t,dt) {
  const tier=s.fish.tier;
  const first=!s.habit;
  const surge=updatePull(s,t);
  const pull=surge+.063*sin(4*t+s.angle)+.049*cos(t*2.72);
  const rate=first?.312:.421+tier*.045;
  const force=(game.hold?rate*s.kit.brake:-.659*s.kit.slip)+pull*s.kit.pull(tier);
  audio.hum(s.tension,game.hold);
  s.tension=clamp(s.tension+dt*force);
  s.gold=first?.58:.577+.062*sin(t*(1.54+.28*tier)+s.angle);
  if(!s.armed&&s.tension<.38&&t-s.lastWave>.2)s.armed=true;
  if(game.hold){
    const sweet=s.tension>.3&&s.tension<.757;
    const pace=(first?.291:.257-tier*.036)*(sweet?1.31:.59)*s.kit.speed*s.kit.reel(tier)*(1+p.gear[0]*.047+(hasCharm(0)?.35:0));
    s.progress+=dt*pace;
    if(sweet)s.precise+=dt;
    s.reelTime+=dt;
    if(t>s.lastTick+.13) {
      s.lastTick=t;
      audio.play('reel',350+s.tension*800);
    }
  }else if(s.progress<1&&t-s.lastWave>.27)s.progress=max(0,s.progress-dt*(surge>0?.036:.01));
  if(s.tension>=.96) {
    s.red+=dt;s.hot+=dt;
    if(t>s.alarm+.36){audio.play('danger');s.alarm=t;}
  }else s.red=max(0,s.red-dt*3);
  s.slack=s.tension<=.028?s.slack+dt:0;
  if(s.progress>=1)finishCast(true);
  else if(s.red>(first?.65:.441)+s.kit.safe)finishCast(false,'张力过高，指针到红区时松开');
  else if(s.slack>1.38)finishCast(false,'鱼线松了，按住收线');
  else if(t>19)finishCast(false,'鱼游远了，在青色区多收线');
}
function tickFishing(dt) {
  game.elapsed+=dt;
  const t=game.elapsed,s=game.cast;
  if(leg?.settle) {
    if(t>=leg.settle)endLeg();
    return;
  }
  if(game.cup) {
    game.cup.left=max(0,game.cup.left-dt);
    if(game.cup.left===0){endCup();return;}
  }
  if(resting()) {
    if(game.stage!=='idle'&&t>(game.cup?1.34:5.5))resetFishing();
    return;
  }
  switch(game.stage) {
    case 'cast':
      if(t>=.54) {
        disturb(s.x,s.y,1);
        audio.play('splash');stage('wait');
      }
      break;
    case 'wait':
      if(s.nibbles<2&&t>=s.wait*(s.nibbles?.737:.346)){
        s.nibbles++;s.nibbleAt=t;disturb(s.x,s.y,.37);audio.play('pop',330);
      }
      if(t>=s.wait) {
        audio.play('bite');game.pulse=1;
        disturb(s.x,s.y,.82);stage('bite');
      }
      break;
    case 'bite':
      if(t>s.window)finishCast(false,'鱼溜走了，看到感叹号马上提竿');
      break;
    case 'reel':
      advanceReel(s,t,dt);
      break;
    case 'song':
      advanceSong(s,t);
      break;
  }
}
function resetFishing() {
  audio.hum(0,false);release();game.cast=null;game.result=null;stage('idle');
}

function finishCast(success,reason='') {
  if(resting())return;
  const s=game.cast,f=s.fish,r=p.records[f.id];
  const song=p.night;
  audio.hum(0,false);
  const dots=song?s.chart.times.length:0;
  const precision=song?s.perfect/dots:s.precise/max(.01,s.reelTime);
  const perfect=song ? s.perfect===dots && !s.extra : !s.easy && precision>=.52 && !s.hot;
  const detail=song?`命中 ${s.hits}/${dots} · 精准 ${s.perfect}${s.extra>=3?' · 抢拍 −'+floor(s.extra/3):''}`:
    s.easy?'轻松垂钓':`青区 ${round(precision*100)}%${s.waves?' · 乘浪 ×'+s.waves:''}${s.school?' · 鱼群':''}`;
  release();
  if(song)p.beats+=s.hits;
  function commitCast(result) {
    if(leg) {
      leg.settle=2.25;
      scoreLeg(success,precision,success?f.name+' · '+detail:reason);
    }else save();
    stage(result);
  }
  game.pulse=1;
  if(!success) {
    p.chain=0;
    game.result={reason,detail:song?detail:''};
    audio.play('lost');commitCast('lost');return;
  }
  const strength=clamp((Math.random()*.82+.18*precision+(perfect?.082:0)+.022*(s.school||0)));
  const length=round(lerp(f.min,f.max,strength)*10)/10;
  const isNew=r.n===0,best=length>r.best&&!isNew;
  const glintChance=.028+(perfect?.094:0)+min(8,p.chain)*.005+homeGlint();
  const glint=Math.random()<glintChance || (perfect && (p.perfect+1)%8===0);
  if(s.waves){
    p.waves+=s.waves;
    p.bestWaves=max(p.bestWaves,s.waves);
  }
  const bonus=s.waves*4+(perfect?12:0)+(s.school?8:0)+(glint?65:0)+min(10,p.chain)*2;
  const reward=[21,38,66,116][f.tier]+round(strength*13)+(isNew?18:0)+bonus;
  r.n++;r.best=max(r.best,length);r.glint||=glint;
  if(isNew)lastDiscovery=f.id;
  p.total++;
  const kept=keepCatch(f,length,reward,perfect,glint);
  const released=kept?'':recordRelease(f.id,catchCoast());
  p.chain++;p.bestChain=max(p.bestChain,p.chain);
  if(perfect) {
    p.perfect++;if(song)p.perfectSong++;
  }
  if(s.school)p.schools++;
  if(s.targetPossible) {
    if(p.focus===f.id+1){p.aimMiss=0;p.focus=0;}
    else p.aimMiss++;
  }
  let plus=0;
  if(game.cup){
    plus=100+f.tier*65+s.waves*20+round(strength*35)+(perfect?60:0)+min(p.chain-1,6)*15;
    game.cup.score+=plus;
    game.cup.n++;
  }
  const allNight=isNew&&song&&caught(12)===12;
  const complete=isNew&&caught()===24;
  const note=complete?'双境图鉴已集齐':allNight?'千灯祠已全部点亮':isNew?'图鉴收到新信':'';
  game.result={f,kept,released,glint,length,best,isNew,perfect,detail,plus,note,allNight,complete};
  if(glint||f.tier===3||allNight||complete)game.flash=1;
  if(song)audio.night(allNight?'ritual':'win',220);
  else audio.play((f.tier>=2||glint)?'rare':'win',262);
  disturb(s.x,s.y,1.36);
  if(song&&isNew)rebuildScene();
  commitCast('win');
}
function startCup() {
  p.chain=0;
  game.cup={left:90,n:0,score:0,id:portHere()};
  resetFishing();
  notice('90 秒挑战 · 连钓和精准操作加分',2.8);
}
function endCup() {
  const {score,n,id}=game.cup;
  game.cup=null;
  const best=score>p.raceBest;
  p.raceBest=max(p.raceBest,score);p.cups++;
  const reward=floor(score/8);
  if(score>=550)p.sea.festivals|=1<<id;
  p.coins+=reward;
  save();resetFishing();
  audio.play(best?'rare':'win',293);
  finishActivity('cup',tradingPorts[id].name+' · 海钓祭典',score+' 分',`成功 ${n} 次 · ${best?'刷新纪录':'最高 '+p.raceBest+' 分'}`,reward,score>=550?'限定奖励 · '+tradingPorts[id].name+'庆典旗':'550 分可获得庆典旗');
}
