/* The persistent checkpoint is a charted stop, a route decision or a charm choice.
   A play session keeps its current leg separately, so restarting never pays
   the reward for the same stop twice. */
function restoreRun(input) {
  if(!input||!Number.isSafeInteger(input.seed)||input.seed<1)return null;
  const {route,charms}=input;
  if(!Array.isArray(route)||!Array.isArray(charms)||route.length>4)return null;
  if(charms.length>route.length||route.length-charms.length>1)return null;
  if(route.some(i=>!Number.isInteger(i)||i<0||i>4))return null;
  if(charms.some(i=>!Number.isInteger(i)||i<0||i>7)||new Set(charms).size!==charms.length)return null;
  const hull=int(input.hull,4);
  if(!hull)return null;
  const run={
    mark:-1,seed:int(input.seed),hull,route,charms,score:int(input.score),
    failed:int(input.failed),zone:int(input.zone,2),night:input.night===true,
    stars:charms.length===4?int(input.stars,2):0
  };
  if(route.length===charms.length&&runOptions(run).includes(input.mark))run.mark=input.mark;
  return run;
}
let leg=null;
const charmDeck=[
  ['reel','顺潮轮','收线速度额外提高 35%。'],
  ['bell','听雨铃','夜钓判定加宽，星图慢一拍。'],
  ['bubble','鲸息','额外 14 秒氧气；季风赛延长 6 秒。'],
  ['compass','引路针','风门增宽，水路多 6 步预算。'],
  ['heart','松脂','立即恢复 1 颗远征心，最多 4 颗。'],
  ['stars','极光石','星图可多看一次，每轮少记一星。'],
  ['coin','金潮','每个后续航段及终点多得 85 分。'],
  ['moon','夜明珠','夜钓容许多漏一拍，潜水只需 1 个宝箱。']
];
const destinations=[
  ['hook','霞湾试竿','抛竿后见感叹号按住，红区前松手，钓到一条鱼。'],
  ['lantern','萤川问月','鱼漂猛沉时扬竿，等音符进入金环再击拍。'],
  ['sail','穿浪信使','绕行季风峡湾，45 秒内穿过十道风门。'],
  ['bubble','潜入遗迹','拖动潜艇寻钥开箱，带回至少 2 件遗物。空格释放声呐。'],
  ['puzzle','解开水脉','在步数预算内独立接通水路。'],
  ['whale','鲸歌回响','照亮起的顺序点星星，或按数字键 1 到 6，奏响三段鲸歌。']
];
const hasCharm=id=>!!leg&&!!p.run?.charms.includes(id);
function runOptions(run) {
  const index=run.route.length;
  if(index===4)return [5];
  const rng=seedRandom(run.seed*771+index*7459);
  const pool=[0,1,2,3,4].filter(i=>i!==run.route.at(-1));
  const pick=from=>from.splice(floor(rng()*from.length),1)[0];
  const fresh=pool.filter(id=>!run.route.includes(id));
  const a=pick(fresh.length?fresh:pool.slice());
  const other=pool.filter(id=>id!==a);
  return [a,pick(other)];
}
function charmChoices(run) {
  const rng=seedRandom(run.seed*6681+run.route.length*331);
  const choices=arrayOf(charmDeck.length,i=>i).filter(i=>!run.charms.includes(i)&&(i!==4||run.hull<4));
  return arrayOf(3,()=>choices.splice(floor(rng()*choices.length),1)[0]);
}
function routeDesc(id) {
  if(id===2&&p.run?.charms.includes(2))return '季风峡湾 · 鲸息延长 6 秒，51 秒内穿过十道风门。';
  if(id===3&&p.run?.charms.includes(7))return '拖动潜艇开箱，带回至少 1 件遗物。空格释放声呐。';
  if(id===4)return '点格子旋转水路，右键逆转，点亮全盘。预算为参考步数 + '+(p.run?.charms.includes(3)?15:9)+' 步。';
  return destinations[id][2];
}
function hearts(hull) {return '♥'.repeat(hull)+'♡'.repeat(max(0,3-hull));}
function runPanel() {
  const run=p.run;
  menu.name='run';
  if(!run&&(p.sea.fragments!==255||portHere()!==0))return seaBook();
  if(!run){
    const title=p.crossings?'再次出发':'开启远征';
    panel('追鲸远征',`<img class="review" src="${cardImage('run')}" alt="">`+
      desc('在群岛海图上选定四处航点，亲自掌舵赴约。每站成功后从三件信物中带走一件，再航向鲸歌湾。')+
      desc('起航时有 <b>3 颗远征心</b>，和船坞耐久分开。挑战失败损失 1 颗，耗尽则结算。途中可以靠岸，路线和信物自动保存。')+
      desc('完成远征，解锁两境通用的<b>极光星尘</b>特效。')+
      actions(command('newRun',0,title,'confirm')),'narrow');
    return;
  }
  const n=run.route.length,picking=run.charms.length<n;
  const status=`<div class="runTop"><span>远征 ${p.runs} · 航点 ${n}/4</span><b class="heart">${hearts(run.hull)}</b><b class="accent">${run.score} 分</b></div>`;
  const charms=run.charms.map(i=>`<span class="keepsake">${icon(charmDeck[i][0])}${charmDeck[i][1]}</span>`).join('');
  const trail=`<div class="chartMap"><img class="view" src="${cardImage('run')}" alt=""><div class="stages">${
    arrayOf(5,i=>`<span class="step ${i===n?'current':i<n?'passed':''}">${icon(i<n?destinations[run.route[i]][0]:i===4?'whale':'compass')}</span>`).join('')
  }</div></div>`;
  const stop=runStop(),landed=atRunStop(),sites=seaSites();
  const current=stop<0?'':row('compass',sites[stop].name+' · '+destinations[run.mark][1],
    (landed?'已抵达':round(seaDist(sites[stop],p.sea))+' 米')+'　'+routeDesc(run.mark),
    landed?'':command('course',stop,'领航','confirm small'))+(landed?resumeLandfall():'');
  const prompt=stop>=0?'另选航线不扣远征心':picking?'选一件信物带上船':n<4?'下一站，往哪儿走？':'终点 · 聆听鲸歌';
  const options=(picking?charmChoices(run):runOptions(run).filter(id=>id!==run.mark)).map(id=>{
    const [key,title,hint]=picking?charmDeck[id]:destinations[id];
    return command(picking?'charm':'leg',id,icon(key,'mark')+`<span class="grow"><b>${picking?title:sites[runStop(id)].name+' · '+title}</b><span class="muted">${picking?hint:routeDesc(id)}</span></span>${icon('next')}`,'row optionRow');
  }).join('');
  const footer=run.charms.length?`<div class="charms">${charms}</div>`:'';
  panel('追鲸远征',status+trail+current+(options?`<div class="label">${prompt}</div>`:'')+options+footer+
    actions(command('close',0,'回到船上','ghost small'),command('giveUp',0,'结束本次远征','ghost small')));
}
function newRun() {
  if(p.run)return runPanel();
  if(p.sea.fragments!==255||portHere()!==0)return;
  p.runs++;
  p.run={mark:-1,seed:floor(rand(1,99999999)),score:0,hull:3,route:[],charms:[],failed:0,night:p.night,zone:p.zone,stars:0};
  save();runPanel();
}
function takeCharm(id) {
  const run=p.run;
  if(!run||run.charms.length>=run.route.length||!charmChoices(run).includes(id))return;
  run.charms.push(id);
  if(id===4)run.hull=min(4,run.hull+1);
  save();audio.play('pearl',587);runPanel();
}
// A route card is a bearing, not a portal. The target survives changes of
// course, paid voyages, ordinary interactions and a reload in mid-passage.
function runStop(id=p.run?.mark){
  if(!p.run||id==null||id<0)return -1;
  return [4,6,5,18+(p.run.seed+p.run.route.length)%3,3,22][id]??-1;
}
function atRunStop(){
  const i=runStop();
  if(i<0||leg||game.mode!=='passage')return false;
  const s=p.sea;
  if(i===3)return runes(s.open,3)&&abs(s.x-tideLocks[3].x)<=12&&seaDist(s,tideLocks[3])<24;
  if(i===22)return seaDist(s,animalHome)<23;
  if(i<8)return portHere()===i-4;
  return seaDist(s,caches[i-14])<12;
}
function runRow(){
  if(!p.run||leg)return '';
  const stop=runStop(),here=atRunStop();
  const name=stop<0?'追鲸远征':destinations[p.run.mark][1];
  const status=stop<0?(p.run.route.length>p.run.charms.length?'新信物待选':'下一程由你掌舵'):
    (here?'已抵达 · ':'前往 · ')+seaSites()[stop].name;
  return row('whale',name+'　'+p.run.route.length+'/4',status,show('run',here?'挑战':'航程',here?'confirm small':'ghost small'));
}
function markLeg(id) {
  const run=p.run;
  if(!run||leg||game.mode!=='passage'||run.route.length!==run.charms.length||!runOptions(run).includes(id))return;
  run.mark=id;
  const index=runStop(),name=seaSites()[index].name;
  expedition.select(index);
  if(atRunStop())return runPanel();
  notice('追鲸 · 前往'+name+'，靠近后互动',2.5);
}
function resumeLandfall(){
  const id=p.run.mark,night=id===0&&shoreNight(),freight=id===2&&!!p.sea.cargo;
  const advice=night?'红帆港已入夜。可在客栈小睡，天亮后再试钓。':
    freight?'船上有货，先完成交货，才能参加季风赛。':
    id<2&&isFull()?'活水舱已满，本次鱼获将放流并计入挑战。':'挑战失败或中途放弃，损失一颗远征心。';
  return desc(advice)+actions(night?show('inn','去客栈','confirm'):freight?show('market','交易所','confirm'):
    command('enterLeg',id,'开始 · '+destinations[id][1],'confirm'));
}
function startLeg(id) {
  const run=p.run;
  if(!run||run.mark!==id||!atRunStop()||run.route.length!==run.charms.length||!runOptions(run).includes(id))return;
  if(id===0&&shoreNight()||id===2&&p.sea.cargo)return runPanel();
  run.zone=p.zone;run.night=p.night;
  save();
  leg={id,settle:0,result:null};
  if(id===2){expedition.button('gale',0);return;}
  enterWater();
  expedition?.stop?.();expedition=null;game.mode='fish';returnToSea=true;
  $('special').innerHTML='';$('activityHead').innerHTML='';
  if(id<2) {
    closeSheet();clearNotice();setShoreTime();
    notice(destinations[id][1]+' · 抛竿开始',1.92);
  }else if(id<5)startTrip(id-2);
  else{
    closeSheet();clearNotice();resetFishing();game.mode='stars';
    expedition=makeConstellations(run);
    updateHud();resizeActivity();paint(0);
    audio.night('ritual');
  }
}
// Commit rewards before a victory animation, even if the player reloads mid-scene.
function scoreLeg(success,grade,why='') {
  if(leg.result)return;
  const {id}=leg,run=p.run,previous=runStop();
  const name=destinations[id][1];
  const gain=success?(id===5?440:210)+round(grade*121)+(hasCharm(6)?85:0):0;
  run.score+=gain;
  if(success && id!==5)run.route.push(id);
  if(!success){run.hull--;run.failed++;}
  const done=success&&id===5,failed=run.hull<1;
  const payout=done?185+floor(run.score/6):failed?floor(run.score/12):0;
  if(done) {
    p.crossings++;
    p.bestRun=max(p.bestRun,run.score);
    p.aurora=true;
  }
  p.coins+=payout;
  if(success||failed){
    if(p.sea.target===previous)p.sea.target=needSeal();
    run.mark=-1;
  }
  if(done||failed)p.run=null;
  leg.result={run,name,success,why,gain,done,failed,payout};
  save();
}
function endLeg(won,grade,reason) {
  if(!leg)return;
  scoreLeg(won,grade,reason);
  const {run,name,success,why,gain,done,failed,payout}=leg.result;
  expedition?.stop?.();
  leg=null;
  game.mode='fish';expedition=null;menu.history=[];menu.name='passage';
  p.night=run.night;p.zone=run.zone;
  $('special').innerHTML='';$('activityHead').innerHTML='';
  sailHome();menu.name='passage';
  const title=done?'云海鲸歌':failed?'远征结束':success?'航点抵达':'暂避风浪';
  const text=done?'极光星尘已点亮':failed?'远征心已用尽，船只仍停留在这里。':success?name+' · +'+gain+' 分':'远征心 −1 · 可重试或改道';
  const extra=payout?`<p class="text">远征结算 ${cash(payout)}</p>`:'';
  const picture=done?`<img class="review" alt="" src="${cardImage('run')}">`:'';
  const action=done||failed?(portHere()===0?command('newRun',0,'重新出发','confirm'):command('course',4,'领航回母港','confirm')):command('resume',0,success?'选择信物':'重新选路','confirm');
  panel(title,picture+`<div class="centered"><div class="bigNum">${run.score} 分</div>
    <p class="text">${text}</p><p class="muted">${why}</p>${extra}</div>`+actions(command('close',0,'回到船上'),action),'narrow');
  audio.play(done?'rare':success?'win':'lost',294);
}
function runInteract(name,id) {
  if(name==='newRun')newRun();
  if(name==='resume'){menu.history=[];runPanel();}
  if(name==='charm')takeCharm(id);
  if(name==='leg')markLeg(id);
  if(name==='enterLeg')startLeg(id);
  if(name==='giveUp') {
    menu.name='giveUp';menu.history=[{name:'run',page:0,view:0,scroll:0}];
    panel('结束远征',desc('将失去本次路线与信物，船只留在原处。离开菜单不会丢失进度。')+
      actions(command('back',0,'取消'),command('forfeit',0,'结束远征','confirm')),'narrow');
  }
  if(name==='forfeit'){if(p.sea.target===runStop())p.sea.target=needSeal();p.run=null;save();closeSheet();expedition?.select?.(p.sea.target);}
}

function makeConstellations(run) {
  let phase,step,pattern,shown,at,answer,wait,clock=0;
  let errors=0,replay=hasCharm(5)?2:1,highlight=-1,lit=-1,flare=0;
  let paths,sky,whale,radius;
  const tones=[262,330,392,494,588,784];
  const pace=hasCharm(1)?.94:.76;
  const stars=[[.106,.62],[.262,.453],[.404,.634],[.592,.432],[.746,.623],[.9,.46]];
  const notes=['宫','商','角','徵','羽','高宫'];
  panelBar(`${icon('whale')}<b id="echoRound"></b><span id="echoCount"></span>`);
  $('special').innerHTML=`<div class="echoUI"><span id="echoPrompt"></span>${command('replay',0,'','glass small')}</div>`;
  function message(label) {
    $('echoRound').textContent='鲸歌 '+(run.stars+1)+' / 3';
    $('echoPrompt').textContent=label;
    $('echoCount').textContent='容错 '+max(0,2-errors);
    const btn=$('special').querySelector('[data-act=replay]');
    btn.disabled=phase!=='answer'||!replay;
    btn.hidden=phase==='encore';
    btn.innerHTML=icon('reset')+' 再听 ×'+replay;
  }
  function beginPattern(){
    const rnd=seedRandom(run.seed*49+run.stars*33+run.failed*2309);
    pattern=[];
    const n=4+run.stars-(hasCharm(5)?1:0);
    for(let i=0;i<n;i++) {
      const j=floor(rnd()*6);
      pattern.push(j===pattern[i-1]?mod(j+1+i%4,6):j);
    }
    phase='show';step=0;at=clock+.85;answer=[];shown=-1;
    message('记住星光亮起的顺序');
  }
  function sound(i) {
    lit=i;flare=1;
    audio.night('perfect',tones[i]);
  }
  function choose(i) {
    if(phase==='encore'){endLeg();return;}
    if(phase!=='answer'||i<0||i>5)return;
    if(i!==pattern[answer.length]) {
      errors++;
      audio.play('danger');flare=1;lit=i;
      phase=errors>2?'lose':'repeat';wait=clock+1.36;
      message(errors>2?'鲸歌渐远':'听错了，再听一次');
      return;
    }
    answer.push(i);sound(i);highlight=i;
    if(answer.length===pattern.length) {
      phase='complete';wait=clock+1.26;
      if(run.stars===2)scoreLeg(true,(3-errors)/3,'鲸群将跟随你，穿越两片海。');
      message('共鸣成功！');
    }else message(`回应鲸歌 · ${answer.length} / ${pattern.length}`);
  }
  function resize() {
    radius=min(W*.059,H*.073);
    paths=stars.map(([x,y])=>[x*W,y*H]);
    if(W/H<.96) {
      paths=stars.map((_,i)=>[(.181+(i%3)*.319)*W,(i<3?.46:.632)*H]);
      radius=min(W*.091,H*.062);
    }
    sky=surface(W,H);
    const g=sky.getContext('2d');
    g.drawImage(pictures.sky2,0,0,W,H*.82);
    g.drawImage(pictures.sea2,0,H*.82-1,W,H*.19);
    g.fillStyle=linear(g,0,0,0,H,'#120f3d11','#111038ad','#05122be0');g.fillRect(0,0,W,H);
    const rng=seedRandom(828);
    for(let j=0;j<500;j++){
      const r=rng()**4*min(W,H)*.003;
      oval(g,rng()*W,rng()*H,max(.67,r),max(.65,r),'#fff6d491');
    }
    whale=makeWhale(W,H,2);
  }
  function tick(dt) {
    clock+=dt;flare=max(0,flare-dt*2.41);
    if(phase==='show'&&clock>=at) {
      if(step<pattern.length) {
        shown=step;
        sound(pattern[step++]);at=clock+pace;
      }else {
        phase='answer';highlight=-1;lit=-1;
        message('照顺序点星星，或按数字键');
      }
    }else if(phase==='complete'&&clock>=wait) {
      if(run.stars===2) {
        if(p.motion){endLeg();return;}
        phase='encore';wait=clock+3.5;
        message('点击或按空格继续');
        audio.play('rare',220);
        audio.night('ritual',196,.32);
      }else {run.stars++;save();beginPattern();}
    }else if(phase==='encore'&&clock>=wait) {
      endLeg();
    }else if(phase==='repeat'&&clock>=wait)beginPattern();
    else if(phase==='lose'&&clock>=wait)endLeg(false,0,'记住先后次序，再和鲸群合奏。');
  }
  function paint(c) {
    c.save();
    c.drawImage(sky,0,0);
    whale(c,anim);
    if(phase==='encore') {
      whaleEncore(c,clock-wait+3.5);
      c.restore();
      return;
    }
    const active=phase==='show'?pattern.slice(0,shown+1):answer;
    for(let j=1;j<active.length;j++){
      const pts=[...paths[active[j-1]],...paths[active[j]]];
      curve(c,pts,'#7ee8ff55',radius*.145);
      curve(c,pts,'#ffee9ac9',radius*.035);
    }
    paths.forEach(([x,y],i)=>{
      const glowLevel=lit===i?flare:0;
      const r=radius*(1+.16*glowLevel);
      const color=(phase==='repeat'||phase==='lose')&&i===lit?'#ff514f':'#fedc7d';
      glow(c,x,y,r*2.64,color,.28+glowLevel*.7);
      oval(c,x,y,r,r,glowLevel>.15?color:'#102449d6',highlight===i?'#fff9dc':'#e9d090',radius*.058);
      sparkle(c,x,y,r*.79,glowLevel>.15?'#fff9ed':color,.14+anim*.12);
      oval(c,x,y,r*.96,r*.96,null,'#eefaff7a',1);
      c.fillStyle='#fff3bf';c.textAlign='center';
      c.font=`600 ${max(12*pixels,r*.355)}px Harbor`;
      c.shadowColor='#05142f';c.shadowBlur=6;
      c.fillText((i+1)+' · '+notes[i],x,y+r*1.58);
      c.shadowBlur=0;
    });
    const unit=radius*.54;
    for(let i=0;i<pattern.length;i++){
      const x=W*.5+(i-(pattern.length-1)*.5)*unit,y=H*.783;
      oval(c,x,y,unit*.213,unit*.213,i<active.length?'#ffe38d':'#2f4c69','#a8d5fc',1);
    }
    c.restore();
  }
  beginPattern();
  return {
    tick,resize,paint,
    press(pos){
      if(phase==='encore'){endLeg();return;}
      if(!pos)return;
      const index=paths.findIndex(([x,y])=>Math.hypot(pos[0]*W-x,pos[1]*H-y)<radius*1.29);
      choose(index);
    },
    key(e){if(!e.repeat&&/^[1-6]$/.test(e.key))choose(Number(e.key)-1);},
    button(name){if(name==='replay'&&replay&&phase==='answer'){replay--;beginPattern();}}
  };
}
