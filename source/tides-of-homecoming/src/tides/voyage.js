let returnToSea=false;
function quay(festival=false){
  if(!festival&&![0,2].includes(portHere())){notice('栈桥在红帆港和月下町');return;}
  if(!portAction()||!resting()||leg||game.cup)return;
  returnToSea=true;
  enterWater();
  expedition?.stop?.();expedition=null;finale=null;
  $('special').innerHTML='';$('activityHead').innerHTML='';
  game.mode='fish';closeSheet();clearNotice();setShoreTime();save();
}
function sailHome(){
  if(leg||game.cup)return;
  returnToSea=false;
  if(game.mode!=='passage')enterWater(false);
  expedition?.stop?.();
  expedition=null;finale=null;
  clearNotice();closeSheet();
  game.mode='passage';game.flash=0;game.photo=false;
  resetFishing();
  $('activityHead').innerHTML='';
  expedition=makePassage();
  updateHud();resizeActivity();paint(0);
  lastPaint=lastFrame=performance.now();
}
function seaDarkness(q){
  const hour=localHour();
  const dark=hour<12?1-smooth(clamp((hour-4.5)/2.5)):smooth(clamp((hour-17.2)/2.5));
  const east=smooth(clamp((q.x-27)/116))*smooth(clamp((q.z-42)/79))*smooth(clamp((432-q.z)/87));
  return max(dark,east*.91,smooth(clamp((q.z-433)/120))*.93);
}
function nearbySite(view){
  const options=[];
  for(const [i,point] of seaSites().entries()){
    const q=point.type==='lock'?tideLocks[i]:point;
    if(point.type==='song'||driftSpent(point))continue;
    const r={lock:24,port:15,shoal:17,treasure:12,bay:23,junk:18,wood:13,bottle:13,birds:13}[point.type];
    const d=seaDist(view,q);
    if(d>=r)continue;
    if(point.type==='lock'&&abs(view.x-q.x)>12)continue;
    if(point.type==='lock'&&runes(p.sea.perfect,i)&&p.sea.target!==i&&runStop()!==i)continue;
    options.push({...point,index:i,rank:i===runStop()&&atRunStop()?-2:i===p.sea.target?-1:d/r+(point.kind!=null?1:0)});
  }
  return options.sort((a,b)=>a.rank-b.rank)[0];
}
function waterMotion(view,delta){
  let x=clamp(view.x+delta.x,-342,342),z=clamp(view.z+delta.z,-138,658);
  let hit=0;
  // Project the hull onto rock normals and retain the tangential component.
  for(let pass=0;pass<3;pass++){
    let contact=false;
    for(const q of waterEdge){
      const dx=x-q.x,dz=z-q.z,r=q.r+1.78;
      if(abs(dx)>r||abs(dz)>r)continue;
      const length=Math.hypot(dx,dz);
      if(length>=r)continue;
      const nx=length?dx/length:1,nz=length?dz/length:0;
      x=q.x+nx*(r+.002);z=q.z+nz*(r+.002);
      hit=max(hit,-delta.x*nx-delta.z*nz);
      contact=true;
    }
    if(!contact)break;
  }
  for(const [id,g] of tideLocks.entries()){
    if(abs(g.x-x)>14||view.gates[id]>.89)continue;
    const side=view.z<g.z?-1:1;
    if((z-g.z)*side<4.15)z=g.z+4.15*side;
  }
  // The trader's padded fenders deflect our bow without counting as a reef.
  for(const q of encounters())if(q.kind===0){
    const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz);
    if(d<7.2){
      x=q.x+7.2*(d?dx/d:1);z=q.z+7.2*(d?dz/d:0);
    }
  }
  view.x=clamp(x,-342,342);view.z=clamp(z,-138,658);
  return hit;
}
function makePassage(){
  const sea=p.sea,controls=$('special');
  const waters={islands:shoreFeatures,rocks:[...spires,...tideBars],coast:waterEdge,reach:1024,effects:voyageEffects};
  const view={
    x:sea.x,z:sea.z,yaw:sea.yaw,distance:15,high:0,finale:0,time:0,lean:0,speed:0,
    flow:0,mist:0,dusk:seaDarkness(sea),gates:tideLocks.map((_,i)=>Number(runes(sea.open,i))),
    waters,festival:0,path:[],wind:1,boost:0,turn:0,hit:0
  };
  sailDate();updateBreeze(view,0);surveyAround(view);
  const renderer=makeBayRenderer(waters);
  const findPath=routeGuide(),band=passageBand();
  const plot=target=>findPath({x:view.x,z:view.z},target);
  let sub=null,boatTouch=null,raised=false,lastSave=0,lastGuide=-1,lastRadar=-1,lastTip='';
  let nextBreeze=-1,lastBreeze=-1,chooseSide=false,showIntro=!sea.open;
  let crossing=null,trail=null;
  const radar=surface(280,280);
  function copyPosition(){
    sea.x=view.x;sea.z=view.z;sea.yaw=wrapSea(view.yaw);
  }
  function checkpoint(){
    if(p.sea!==sea)return;
    copyPosition();save();lastSave=view.time;
  }
  function updateCourse(){
    const points=seaSites();
    if(driftSpent(points[sea.target]))sea.target=needSeal();
    const q=points[sea.target]||points[0];
    const block=routeBlock(q);
    view.sight=block<0?q:points[block];
    if(view.sight.type==='song'&&seaDist(view,view.sight)<62){
      const moving=singerAt(view.sight,sea.clock);
      view.sight={...view.sight,x:moving.x,z:moving.z};
    }
    if(trail)view.sight=trail.points[trail.index];
    view.path=plot(view.sight);
    view.range=view.path.slice(1).reduce((sum,p,i)=>sum+seaDist(p,view.path[i]),0);
    lastGuide=view.time;
  }
  function select(id){
    if(!seaSites()[id]||driftSpent(seaSites()[id]))return;
    chooseSide=false;
    if(id===1||id===2)sea.choice=id-1;
    sea.target=id;
    if(sheet.open)closeSheet();
    updateCourse();checkpoint();refresh();
  }
  function cancelMotion(){
    boatTouch=null;view.speed=view.boost=view.lean=view.turn=0;
  }
  function relocate(x,z,yaw){
    cancelMotion();
    if(sea.errand)sea.errand.by=0;
    view.x=x;view.z=z;view.yaw=yaw;view.pathLock=undefined;view.calling=null;
    view.dusk=seaDarkness(view);updateBreeze(view,0);view.hit=0;surveyAround(view);
    copyPosition();updateCourse();checkpoint();
    if(sheet.open)closeSheet();
    game.flash=.7;audio.play('sonar');refresh();
  }
  function jump(id){
    if(sea.cargo||trail)return;
    const point=seaSites()[id];
    if(point.type==='lock'&&runes(sea.perfect,id)){
      const gate=tideLocks[id],north=sea.z<gate.z;
      relocate(gate.x,gate.z+(north?23:-23),north?0:PI);
    }else if(point.type==='port'&&runes(sea.buoys,point.id)){
      relocate(point.x,point.z,0);
    }
    if(id===sea.target&&id!==runStop())select(needSeal());
  }
  function resetDeck(){
    sub=null;view.lens=null;
    controls.removeAttribute('data-busy');
    controls.dataset.play='voyage';
    controls.innerHTML=`<div class="seaTitle">
      <div class="helmTitle">
        <button id="helmSwitch" class="chapterIcon" data-show="studio" aria-label="航海画境，切换画风或拍照"></button>
        <button class="courseLog" data-show="seaBook" title="航海日志"><span><strong id="landName"></strong><small id="sealCount"></small></span></button>
      </div>
      <button id="freight" class="glass" data-show="hold" hidden></button>
    </div>
    <button class="windRose" data-show="seaMap" title="打开海图 (M)">
      <canvas id="headingTape" width="592" height="78"></canvas>
      <span id="courseHint"></span>
    </button>
    <button id="catSignal" data-act="brine" hidden></button>
    <div class="shipTools">
      <button id="racePause" class="glass round" data-act="racePause" aria-label="暂停比赛" hidden>${icon('pause')}</button>
      <button id="gearbox" class="glass" data-show="hold" title="随船物资 (B)">${icon('coin')}<b id="purseValue"></b><span>物资</span></button>
      <button class="glass round" id="speakerSea" data-act="audioSea" aria-label="声音"></button>
      <button class="glass round" data-show="seaMenu" aria-label="船舱菜单" title="船舱与设置 (Tab)">${icon('pack')}</button>
    </div>
    <div class="navCorner">
      <button id="windPin" data-show="forecast" aria-label="风候与航程增益" title="风吹去的方向 · 风候与增益"><i></i><span></span></button>
      <button id="smallMap" data-show="seaMap" title="航海图 (M)" aria-label="海图"></button>
      <span class="speedRead"><b id="knots"></b> m/s</span>
      <span id="hullRead"></span>
    </div>
    <div class="seaPrompt">
      <div id="fork" hidden>${command('course',1,'西 · 风谷梯田','glass small')}${command('course',2,'东 · 萤川夜泊','glass small')}</div>
      <button id="spirit" hidden class="glass small" data-act="intro" data-id="6">御风逐灵</button>
      <span id="raceSplit" hidden></span><div id="skipper" hidden></div>
      <button id="docking" data-act="doHere" class="confirm" hidden></button>
    </div>
    <div class="seaActions">
      <button data-act="overlook" class="glass round" title="切换视角 (C)" aria-label="切换视角">${icon('eye')}</button>
      <button data-act="fishHere" class="glass round" title="船钓 (F)" aria-label="船钓">${icon('hook')}<span>船钓</span></button>
      <button data-act="dash" id="tailWind" aria-label="乘风" title="乘风 (空格)">${icon('wind')}<b>乘风</b></button>
    </div>`;
    radar.id='radar';
    artButton();$('smallMap').appendChild(radar);
    $('speakerSea').innerHTML=icon(p.sound?'sound':'mute');
    $('speakerSea').title=p.sound?'关闭声音':'打开声音';
    lastTip='';lastRadar=-1;
    updateCourse();refresh();
  }
  function write(id,content){
    const el=$(id);
    if(el&&el.textContent!==content)el.textContent=content;
  }
  function heading(){
    const tile=$('headingTape'),c=tile.getContext('2d'),mid=tile.width/2;
    c.clearRect(0,0,tile.width,tile.height);
    const degrees=view.yaw*180/PI;
    c.fillStyle='#fff9e4';c.textAlign='center';c.font='bold 22px Harbor';
    c.shadowColor='#041227';c.shadowBlur=5;c.shadowOffsetY=2;
    c.beginPath();
    for(let i=Math.round(degrees/5)-16;i<Math.round(degrees/5)+17;i++){
      const x=mid+(i*5-degrees)*3.9;
      if(i%9===0){
        c.fillText(['N','NE','E','SE','S','SW','W','NW'][mod(i/9,8)],x,34);
      }else{
        c.moveTo(x,29);c.lineTo(x,i%3===0?9:20);
      }
    }
    c.lineWidth=2;c.strokeStyle='#fff7e5cd';c.stroke();
    c.shadowBlur=3;
    const a=clamp(wrapSea(bearingOf(view,view.path[1]||view.sight)-view.yaw)*180/PI,-64,64);
    const x=mid+a*3.9;
    c.beginPath();c.moveTo(x,39);c.lineTo(x+10,50);c.lineTo(x,61);c.lineTo(x-10,50);c.closePath();
    c.fillStyle='#ffdc71';c.fill();c.stroke();
    c.fillStyle='#fff7e0';c.beginPath();c.moveTo(mid,42);c.lineTo(mid+8,53);c.lineTo(mid-8,53);c.fill();
    if(abs(a)>=63.99)c.fillText(a<0?'‹':'›',x+Math.sign(a)*22,56);
  }
  function refresh(){
    if(sub||!$('landName'))return;
    const busy=!!(crossing||trail);
    if(controls.hasAttribute('data-busy')!==busy){
      controls.toggleAttribute('data-busy',busy);
      // During a timed run these gauges are read-only, including via keyboard.
      for(const b of controls.querySelectorAll('button:not(#tailWind):not(#racePause)'))b.disabled=busy;
    }
    controls.toggleAttribute('data-trial',!!trail);
    $('racePause').hidden=!trail;
    const split=$('raceSplit');split.hidden=!trail||trail.time>trail.badgeTime||!trail.split;
    if(!split.hidden)write('raceSplit',trail.split);
    view.inReach=nearbySite(view);
    // At low speed ease round the stern to frame small objects beside
    // the sail. Steering, camera and compass always agree while under way.
    const item=view.inReach;
    const focus=item&&(item.kind!=null||item.type==='treasure');
    let orbit=0;
    if(focus&&!p.motion&&!crossing&&!trail){
      const angle=wrapSea(bearingOf(view,item)-view.yaw);
      orbit=clamp(.57+angle,-.66,.66)*smooth(clamp((8-abs(view.speed))/6))*smooth(clamp((1.32-abs(angle))/.37));
    }
    view.orbit=view.orbit==null?orbit:lerp(view.orbit,orbit,.13);
    const q=view.inReach,at=seaRegion(view);
    write('landName',at);
    const air=view.weather;
    write('sealCount',localTime()+'　'+skyNames[air.sky]+'　闸 '+lockCount()+'/4');
    const pin=$('windPin');
    pin.style.setProperty('--to',air.yaw+'rad');
    const note=sailAdvice(view.yaw,air);
    if(pin.lastChild.textContent!==note)pin.lastChild.textContent=note;
    pin.classList.toggle('tack',note.startsWith('逆'));
    write('purseValue',money(p.coins));
    write('hullRead','船 '+Math.ceil(sea.hull)+'　帆 '+Math.ceil(sea.sailHealth));
    $('hullRead').classList.toggle('worn',sea.hull<35);
    write('knots',abs(view.speed).toFixed(1));
    const cargo=sea.cargo;
    $('freight').hidden=!cargo;
    if(cargo){
      const goods=goodsBook[cargo.item][0];
      const left=shippingTime(cargo)-cargo.time;
      write('freight',goods+' → '+tradingPorts[cargo.to].name+'　'+(left>0?Math.ceil(left)+'s':'常规')+'　'+saleValue(cargo)+' 金');
    }
    const wind=$('tailWind');
    wind.style.setProperty('--charge',Math.round(view.wind*360)+'deg');
    wind.classList.toggle('charged',view.wind>.48||sea.meal>0);
    const point=view.sight;
    const off=wrapSea(bearingOf(view,view.path[1]||point)-view.yaw);
    const ahead=abs(off)<.34?'':off>0?' →':' ←';
    write('courseHint',point.name+'  ·  '+round(view.range)+' m'+ahead);
    $('spirit').hidden=!spiritReady()||!!q||!!crossing||!!trail||chooseSide||!!guidingStar();
    $('fork').hidden=!chooseSide||!!q||!!crossing;
    $('docking').hidden=!q||!!crossing||!!trail;
    if(q&&!$('docking').hidden){
      const label=q.index===runStop()&&atRunStop()?'追鲸':q.verb||{lock:runes(sea.open,q.id)?'修复水路':'引灯开闸',shoal:'抛竿',port:'靠港',treasure:'下潜',bay:'聆听鲸歌'}[q.type];
      if($('docking').dataset.point!==q.index+':'+label){
        $('docking').dataset.point=q.index+':'+label;
        $('docking').innerHTML=`<kbd>E</kbd>${label} · ${q.name}`;
      }
    }
    const compact=W<H;
    let hint='';
    if(crossing)hint=tideLocks[crossing.id].name+' · 水闸开启　+'+crossing.reward+' 金币';
    else if(trail)hint=raceStats(trail);
    else if(view.vortex>.17)hint='卷入旋涡 · 乘风脱离';
    else if(q&&q.index===runStop()&&atRunStop())hint='远征 · '+destinations[p.run.mark][1]+'　也可照常互动';
    else if(q?.type==='lock'&&!runes(sea.open,q.id))hint='旋转水路，点亮闸门的花灯';
    else if(q?.type==='port'&&cargo&&cargo.to===q.id)hint='靠港交货 · 现值 '+saleValue(cargo)+' 金币';
    else if(q?.type==='bay'&&echoCount()<3)hint='归航钟 · 回响 '+echoCount()+' / 3';
    else if(view.listen&&view.visitor?.id+39===sea.target)hint=songHint(view);
    else if(q?.kind!=null)hint=q.info;
    else if(!q&&view.listen)hint=songHint(view);
    else if(!q&&guidingStar()&&view.range>=26)hint=laneCountdown();
    else if(!q&&sea.target>=39&&view.range<26)hint='靠近蓝色水影后松帆 · '+(compact?'点眼睛俯瞰':'C 俯瞰');
    else if(!q&&chooseSide)hint='选择一条航线，另一侧也可以随时探索';
    else if(!q&&view.time<9&&sea.chants.some(x=>x>sea.clock)){
      const i=sea.chants.findIndex(x=>x>sea.clock);
      hint=chantNames[i]+' · '+Math.ceil(sea.chants[i]-sea.clock)+' 秒　'+chantBenefits[i];
    }
    else if(!q&&sea.songTide>sea.clock&&abs(view.speed)<2.6)hint='听潮 · 稀有鱼汛 '+Math.ceil(sea.songTide-sea.clock)+' 秒　'+(compact?'点船钓':'F 船钓');
    else if(!q&&showIntro){
      const beat=mod(view.time,22);
      hint=beat<7||beat>17?(compact?'按住水面前进，左右滑动转舵':'按住水面前进，左右滑动转舵　·　或用 WASD'):
        beat<12?'正前方是破浪堤，驶近金色航标开闸':compact?'点左上船徽换画境、拍海报':'按 V 切换画境　·　霞帆与月纱';
    }
    else if(!q&&view.time<12&&sea.open===0)hint='驶向前方金色航标，靠近水闸';
    else if(!q&&abs(view.speed)<.5&&!boatTouch&&!vertical()&&view.time>2)hint=compact?'按住水面行船　·　点左下角看海图':'按住水面行船　·　M 海图　·　F 船钓';
    if(hint!==lastTip){
      write('skipper',hint);lastTip=hint;
      $('skipper').hidden=!hint;
    }
    seaVoice(view,!!(crossing||trail||(view.calling&&view.time<view.calling.t+7.4)||view.hit>.18||view.vortex>.17||noticeTime>0));
    if(view.time-lastRadar>.072||lastRadar<0) {
      const c=radar.getContext('2d');
      c.save();c.scale(2,2);
      drawNautical(c,140,140,view,'mini');c.restore();
      heading();lastRadar=view.time;
    }
  }
  function dash(){
    if(crossing||view.festival||sub||view.boost>.36)return;
    if(view.wind<.48){
      if(sea.meal){sea.meal--;checkpoint();}
      else {notice('蓄风中 · 穿过青色风道补充',1.2);return;}
    }else view.wind-=.48;
    view.boost=1.5;audio.play('cast');showIntro=false;
  }
  function sail(dt){
    const steer=horizontal();
    const throttle=-vertical();
    let aim=boatTouch?clamp((boatTouch[0]-.5)*2.8,-1,1):steer;
    if(boatTouch&&abs(aim)<.11)aim=0;
    let drive=boatTouch?1:throttle;
    if(drive||steer)showIntro=false;
    if(view.boost>0&&drive>=0)drive=1;
    const v=abs(view.speed);
    const turnRate=lerp(2.15,1.26,clamp(v/19));
    view.turn=lerp(view.turn,aim,1-Math.exp(-dt*8.8));
    view.yaw=wrapSea(view.yaw+view.turn*dt*turnRate);
    view.lean=lerp(view.lean,-.267*view.turn*clamp(v/9),1-Math.exp(-dt*6.4));
    const stream=streamAt(view);
    const current=stream.id>=0&&runes(sea.open,stream.id)?stream.power:0;
    let swirl=0;
    for(const [i,q] of crossWinds.entries()){
      if(seaDist(view,q)<6.8&&i!==lastBreeze){
        view.wind=clamp(view.wind+.32);view.boost=max(view.boost,1.25);
        lastBreeze=i;nextBreeze=view.time+3.3;
        audio.play('pearl',554);break;
      }
    }
    if(lastBreeze>=0&&view.time>nextBreeze&&seaDist(view,crossWinds[lastBreeze])>8)lastBreeze=-1;
    for(const q of activeWhirls()){
      const d=seaDist(view,q)/q.r;
      if(chanting(4)&&d<.84&&drive>0){
        if(!view.sling){audio.play('pearl');notice('借力涡门 · 顺潮出发',1.8);}
        view.sling=1.6;view.boost=max(view.boost,1.51);
      }else if(d<1&&!chanting(4))swirl=max(swirl,smooth(1-d));
    }
    view.sling=max(0,(view.sling||0)-dt);
    if(view.boost>0)swirl=0;
    if(swirl>0&&drive!==0)view.yaw+=swirl*dt*(shipPart(3)?.44:1.12)*(hasMeal(1)?.5:1);
    view.vortex=swirl;
    view.flow=lerp(view.flow,max(current,view.boost*.65),min(1,dt*6));
    const health=.44+.56*min(1,sea.hull/52);
    const cruising=(13.2+2.16*upgrade(0))*(hasMeal(0)?1.18:1)*health*(sea.streamUntil>sea.clock?1.21:1)*(chanting(3)?1.16:1);
    const maxSpeed=(cruising*trimSail(view.yaw,view.weather,view.boost>0)+(view.boost>0?11.4:0))*(1-abs(view.turn)*.18)*(1-swirl*.59);
    const want=drive>0?maxSpeed:drive<0?-8.4:0;
    view.speed=lerp(view.speed,want,1-Math.exp(-dt*(drive===0?4.6:view.boost>0?5.1:2.63)));
    const prev=view.z;
    const delta=sailingVector(view,drive,dt,stream);
    const fromX=view.x;
    const hit=waterMotion(view,delta);
    sea.miles+=Math.hypot(view.x-fromX,view.z-prev);
    if(hit>dt*7&&view.hit<=0){
      const damage=harmHull(v);
      if(sea.cargo&&upgrade(1)<3&&sea.cargo.hits<3){
        sea.cargo.hits++;
      }
      notice('撞礁 · 耐久 −'+damage+(sea.cargo?'　货损 '+sea.cargo.hits+'/3':''),1.5);
      checkpoint();
      view.hit=.96;view.speed*=.34;view.boost=0;audio.play('danger');
    }
    for(const [i,g] of tideLocks.entries()){
      if(!runes(sea.open,i)&&abs(view.x-g.x)<12&&abs(view.z-g.z)<5&&abs(prev-g.z)>5.6){
        view.speed=0;view.boost=0;
      }
    }
    view.wind=clamp(view.wind+(.072+.019*upgrade(0)+.012*bits(sea.music)+current*.22)*dt);
    view.boost=max(0,view.boost-dt);
    view.hit=max(0,view.hit-dt);
  }
  function setSub(name,build){
    checkpoint();cancelMotion();clearNotice();
    const still=surface(W,H);
    still.getContext('2d').drawImage(canvas,0,0);
    controls.dataset.play=name;
    controls.innerHTML='';
    sub=build();
    if(name==='lock')sub.still=still;
    else if(name==='fishing')enterWater(true,still);
    sub.resize();
  }
  function openGate(id,reward){
    const gate=tideLocks[id];
    copyPosition();
    const closed=view.gates[id]<.95;
    if(closed&&runes(sea.open,id)){
      crossing={id,elapsed:0,reward,x:view.x,z:view.z,angle:view.yaw,side:view.z<=gate.z?1:-1};
      audio.play('drum');view.pathLock=id;view.releaseAt=view.time+1.05;
      view.calling=gateDance(id,view.releaseAt,crossing.side);view.nextCall=view.time+29;
      if(sea.target===id)sea.target=sea.cargo?4+sea.cargo.to:needSeal();
    }else if(reward){
      notice('水路全通 · 借潮直达解锁　+'+reward+' 金币',3.2);
      if(sea.target===id)sea.target=needSeal();
    }
    resetDeck();checkpoint();
  }
  function lift(dt){
    const gate=tideLocks[crossing.id];
    const angle=crossing.side===1?0:PI;
    const t=(crossing.elapsed+=dt)*(p.motion?1.7:1);
    view.gates[crossing.id]=smooth(clamp(t/1.59));
    view.yaw=crossing.angle+wrapSea(angle-crossing.angle)*smooth(clamp(t/1.34));
    view.x=lerp(crossing.x,gate.x,smooth(clamp(t/1.28)));
    const f=smooth(clamp((t-1.17)/2.85));
    view.z=lerp(crossing.z,gate.z+crossing.side*31,f);
    view.speed=17*sin(f*PI);
    view.flow=clamp((t-.54)*1.4);view.wind=1;
    if(t>1.54&&!crossing.sounded){
      crossing.sounded=true;audio.play('whalesong');audio.play('splash');
    }
    if(t>=4.02){
      chooseSide=crossing.id===0&&!sea.cargo;
      const title=stagesOfWater[crossing.id].story;
      crossing=null;view.speed=0;view.yaw=angle;view.flow=0;
      if(!chooseSide)notice(title,3);
      checkpoint();updateCourse();
    }
  }
  function fishing(){
    if(crossing||view.festival||trail||sub||!catchCapacity())return;
    const site=grounds.reduce((q,a)=>seaDist(view,q)<seaDist(view,a)?q:a);
    const at=seaDist(view,site)<22?grounds.indexOf(site):-1;
    setSub('fishing',()=>makeAngler(view,at,()=>{
      enterWater(false);
      resetDeck();checkpoint();updateCourse();
    }));
  }
  function startFestival(){
    if(echoCount()!==3||seaDist(view,animalHome)>=23||view.festival)return;
    closeSheet();clearNotice();cancelMotion();
    view.x=0;view.z=599;view.yaw=0;
    copyPosition();
    view.high=0;raised=false;view.festival=.001;view.dusk=1;view.pathLock=undefined;view.calling=null;
    controls.dataset.play='reunion';
    controls.innerHTML=`<div class="homeSong"><small>鲸 歌 湾</small><h2>${sea.returns?'潮汐再会':'洄游之日'}</h2></div>${command('skipShow',0,'跳过','glass small endShow')}`;
    audio.play('whalesong');
  }
  function finishFestival(){
    const reward=sea.returns?0:380;
    sea.returns++;p.coins+=reward;view.festival=0;view.finale=0;
    resetDeck();checkpoint();audio.play('rare');
    menu.name='landing';
    panel('鲸群归来',catRemark(0,'听见了！还是小时候那一声，后面却跟着整整一片海。')+
      catRemark(1,'我数到最后，多出一个。有只橘猫总把自己的船也算上。')+desc('四段断流汇进同一片海，幼鲸终于追上了鲸群。'+(reward?'四港送来 '+reward+' 金币，北境的逐鲸航道已开放。':'潮水记下了你的航迹。'))+
      desc('回响 '+echoCount()+' / 3　·　沉宝 '+caches.filter((_,i)=>runes(sea.finds,i)).length+' / 8　·　船钓 '+sea.catchCount+' 尾')+
      actions(command('course',4,'回港航线'),command('runWhale',0,'逐鲸计时赛','confirm'),command('close',0,'自由航行')));
  }
  function whaleCall(){
    checkpoint();cancelMotion();menu.name='whaleBay';
    const ready=echoCount()===3;
    panel('鲸歌湾',desc((sea.returns?'鲸尾曾拂过这片海。':'小鲸在水下叫了三声，等你送它回家。')+'　水闸 '+lockCount()+' / 4　·　回响 '+echoCount()+' / 3')+
      desc(sea.open!==15?'修复余下的水闸，才能接通洄游水路。':ready?'沿着重新流动的水脉，从船上敲响铜铃。':'在指定海域完成一首合奏。放流与打捞至少各一次，累计三枚不同印记。')+
      (sea.returns?raceChallenge(false):'')+
      actions(sea.open===15?'':command('course',needSeal(),'前往水闸'),command('fishHere',0,'船钓'),show('seaBook','回响进度'),command('intro',7,'合奏'),
        sea.returns?command('runWhale',0,'逐鲸计时赛'):'',
        command('callWhales',0,'敲响归航钟','confirm',!ready)));
  }
  function startTrail(gale=false,sharp=false){
    if(sharp&&(!(gale?sea.galeBest:sea.courseBest)||leg))return;
    const retry=sheet.open&&menu.name===(gale?'galeReview':'whaleReview');
    if(!retry&&(gale?portHere()!==1:seaDist(view,animalHome)>=23))return;
    if((!gale&&!sea.returns)||sea.cargo){notice('请先交付货物再出赛');return;}
    closeSheet();clearNotice();cancelMotion();
    trail={time:0,index:0,gale,sharp,need:0,limit:50,points:[
      [0,556],[-20,588],[-96,608],[-109,584],[-74,536],[-27,524],
      [17,551],[76,528],[106,548],[79,594],[49,620],[0,602]
    ].map(([x,z],i)=>({x,z,type:'race',name:'鲸环 '+(i+1)}))};
    if(gale){
      trail.gale=true;trail.limit=leg?.id===2?45+(hasCharm(2)?6:0):39;
      trail.points=[[-167,168],[-180,127],[-147,109],[-154,67],[-108,54],[-78,96],
        [-82,128],[-116,152],[-131,184],[-165,201]].map(([x,z],i)=>({x,z,type:'race',name:'风门 '+(i+1)}));
    }
    if(sharp){trail.limit=gale?25:32;trail.need=gale?5:6;}
    view.wind=1;view.race=trail;
    if(gale)relocate(-165,201,PI);
    else relocate(0,526,0);
    startRecorder(trail,view);
    notice(sharp?'船速 12 米/秒以上 · 船头对准门心':trail.old?'青帆是你的最快航迹，追上它！':gale?'季风峡湾 · '+trail.limit+' 秒内穿过 10 道风门':'穿过 12 道鲸环 · 压弯抢时间',2.4);updateCourse();
  }
  function endTrail(success){
    const score=round(100*trail.time);
    const {gale,points,sharp,centers,need}=trail;
    if(leg?.id===2){
      if(success){p.routes++;p.gates+=points.length;}
      const detail='季风峡湾 · 风门 '+trail.index+' / 10 · '+(score/100).toFixed(2)+' 秒';
      const grade=clamp(1.65-trail.time/trail.limit);
      trail=view.race=null;cancelMotion();copyPosition();
      endLeg(success,grade,detail);
      return;
    }
    const best=gale?'galeBest':'courseBest';
    const record=success&&(!sea[best]||score<sea[best]);
    if(record)sea[best]=score;
    if(gale&&success){p.routes++;p.gates+=points.length;}
    const gift=success?storeRace(trail,score,record):'';
    const grant=success?(sharp?190:140)+(record?80:0):0;
    p.coins+=grant;
    const done=trail.index;
    trail=view.race=null;cancelMotion();checkpoint();updateCourse();
    menu.name=gale?'galeReview':'whaleReview';menu.history=[];
    panel(gale?'季风峡湾':success?'逐鲸归航':'鲸群游远了',desc('通过 '+done+' / '+points.length+' 道门　·　用时 '+(score/100).toFixed(2)+' 秒')+
      desc('高速穿心 '+centers+' 次'+(sharp&&!success&&centers<need?'　·　还差 '+(need-centers)+' 次':'')+(gift?'<br>'+gift:''))+
      (grant?desc((record?'新纪录！ ':'')+'获得 '+cash(grant)):'')+raceChallenge(gale)+
      actions(command('close',0,'返回海面'),command('course',gale?5:22,gale?'千穗岛航线':'鲸歌湾航线'),command(gale?'gale':'runWhale',0,sharp?'普通赛':'再试一次','confirm')),'narrow');
  }
  function tickTrail(dt){
    trail.time+=dt;followGhost(trail,view,dt);
    if(trail.time>=trail.limit)return endTrail(false);
    if(seaDist(trail.points[trail.index],view)<trail.radius){
      cutThrough(trail,view);
      audio.play('pearl',392+trail.index*39);view.wind=clamp(view.wind+.29);
      if(++trail.index===trail.points.length)return endTrail(trail.centers>=trail.need);
      updateCourse();
    }
  }
  function doHere(ordinary=false){
    if(sub||crossing||trail||view.festival)return;
    const q=nearbySite(view);
    if(!q){notice('靠近海图上的航标再互动');return;}
    const id=q.id;
    if(!ordinary&&q.type!=='port'&&q.index===runStop()&&atRunStop()){
      cancelMotion();checkpoint();menu.name='landfall';menu.history=[];
      panel(q.name,runRow()+desc(routeDesc(p.run.mark))+
        actions(command('landOrdinary',0,{lock:'查看水闸',bay:'聆听鲸歌',treasure:'普通打捞'}[q.type]),command('close',0,'回到船上')),'narrow');
      return;
    }
    if(q.type==='lock'){
      if(id===3&&(sea.open&7)!==7){
        cancelMotion();menu.name='whaleBay';
        panel('灯塔沉眠中',desc('两条支流都要通水，北边的灯塔才会醒来。')+
          actions(command('close',0,'稍后再来'),command('course',needSeal(),'去'+tideLocks[needSeal()].name,'confirm')),'narrow');
        return;
      }
      setSub('lock',()=>operateLock(id,openGate));
    }else if(q.type==='shoal'||q.type==='birds')fishing();
    else if(q.kind!=null){cancelMotion();seaGift(q);checkpoint();}
    else if(q.type==='port'){cancelMotion();sea.visits|=1<<q.id;
      const lumber=q.id===0&&townHas(0)&&sea.miles>=sea.lastLumber+350&&sea.timber<12;
      if(lumber){sea.lastLumber=sea.miles;sea.timber++;}
      checkpoint();navigate('port');
      if(lumber)$('feedback').textContent='海风小屋的木匠捎来一块修船板 · 松木板 +1';}
    else if(q.type==='bay')whaleCall();
    else if(q.type==='treasure'){
      cancelMotion();checkpoint();diveSite=id;
      chooseTrip(1);
    }
  }
  function recover(){
    if(trail){closeSheet();endTrail(false);return;}
    if(menu.name!=='adrift'){
      menu.name='adrift';menu.history=[];
      panel('呼叫引航船',desc('免费返回红帆港。'+(sea.cargo?'货物将原地卸下，退回一半货款。':''))+
        actions(command('close',0,'留在这里'),command('recover',0,'回港','confirm')),'narrow');
      return;
    }
    if(sea.cargo){
      p.coins+=floor(sea.cargo.paid*.5);sea.cargo=null;
    }
    chooseSide=false;sea.target=needSeal();relocate(-11,-34,0);
  }
  function button(name,id){
    if(sub)return sub.button(name,id);
    if(crossing)return;
    if(view.festival){
      if(name==='skipShow')finishFestival();
      return;
    }
    switch(name){
      case 'doHere':doHere();break;
      case 'landOrdinary':closeSheet();doHere(true);break;
      case 'takeMail':mailBarge(id);break;
      case 'overlook':raised=!raised;break;
      case 'audioSea':toggleSound();$('speakerSea').innerHTML=icon(p.sound?'sound':'mute');
        $('speakerSea').title=p.sound?'关闭声音':'打开声音';break;
      case 'racePause':if(trail)goBack();break;
      case 'chaseWake':startTrail(id===0,true);break;
      case 'quitRace':if(trail){closeSheet();endTrail(false);}break;
      case 'dash':dash();break;
      case 'course':select(id);break;
      case 'chartChoose':menu.view=id;seaMap();break;
      case 'jump':jump(id);break;
      case 'recover':recover();break;
      case 'callWhales':startFestival();break;
      case 'pump':
        if(portHere()!==id||!runes(sea.open,id)||sea.pumpDay[id]===localDay()+1)break;
        closeSheet();
        setSub('lock',()=>operateLock(id,(j,money)=>{
          resetDeck();checkpoint();navigate('port');
          if(money)receipt('双泉已通 · 收入 +'+money+'，顺流持续四分钟');
        },waterContract(id,localDay())));
        break;
      case 'gale':startTrail(true);break;
      case 'runWhale':startTrail();break;
      case 'fishHere':
        if(sheet.open)closeSheet();
        fishing();break;
      case 'nearPort':{
        const sites=seaSites().slice(4,8);
        const best=sites.filter(q=>routeBlock(q)<0).sort((a,b)=>seaDist(a,view)-seaDist(b,view))[0];
        select(4+best.id);break;
      }
      default:break;
    }
    if(game.mode==='passage'&&expedition?.select===select&&!sub&&!view.festival){updateCourse();refresh();}
  }
  function press(pt,dir){
    if(sub){sub.press(pt,dir);return;}
    if(crossing||view.festival)return;
    if(!pt){dash();return;}
    if(dir===1){boatTouch=pt;showIntro=false;}
  }
  function move(pt){
    if(sub){sub.move?.(pt);return;}
    if(boatTouch)boatTouch=pt;
  }
  function release(){
    boatTouch=null;
    sub?.release?.();
  }
  function key(e){
    if(sub){sub.key(e);return;}
    if(crossing||view.festival||e.repeat)return;
    audio.unlock();
    if(e.code==='KeyC')raised=!raised;
    if(trail)return;
    switch(e.code){
      case 'KeyE':doHere();break;
      case 'KeyM':navigate('seaMap');break;
      case 'KeyV':navigate('studio');break;
      case 'KeyB':navigate('hold');break;
      case 'KeyF':fishing();break;
      case 'Tab':e.preventDefault();navigate('seaMenu');break;
      case 'KeyJ':navigate('seaBook');break;
      case 'Digit1':if(chooseSide)select(1);break;
      case 'Digit2':if(chooseSide)select(2);break;
    }
  }
  function goBack(){
    if(sub){sub.back();return true;}
    if(view.festival){finishFestival();return true;}
    if(crossing)return true;
    if(trail){
      menu.name='racePause';
      panel(trail.gale?'暂停季风赛':'暂停逐鲸',desc('还剩 '+(trail.limit-trail.time).toFixed(1)+' 秒')+
        actions(command('quitRace',0,leg?'退出本程 −1 ♥':'结束比赛'),command('close',0,'继续','confirm')),'narrow');
      return true;
    }
    return false;
  }
  function tick(dt){
    view.time+=dt;
    updateBreeze(view,dt);
    if(!sub&&!view.festival&&!trail)meetWhale(view);
    if(!sub&&!crossing)migrationStep(view,dt);else view.visitor=null;
    band.update(trail||view.festival?2:sub||view.dusk>.55?0:1);
    if(sub){sub.tick?.(dt);return;}
    if(view.festival){
      view.festival+=dt;impactStep(view,dt);
      view.finale=.45*sin(clamp(view.festival/10.6)*PI);
      if(view.festival>10.6)finishFestival();
      return;
    }
    view.high=lerp(view.high,+raised,1-Math.exp(-dt*4.25));
    if(!trail)impactStep(view,dt);
    if(crossing)lift(dt);
    else{
      sail(dt);
      if(trail){tickTrail(dt);if(!trail)return;}
    }
    copyPosition();
    view.dusk=lerp(view.dusk,seaDarkness(view),min(1,dt*1.45));
    if(view.time-lastGuide>.24){surveyAround(view);updateCourse();}
    else if(trail)view.range=seaDist(view,view.sight);
    if(view.time-lastSave>2.5)checkpoint();
    refresh();
  }
  function paint(c){
    if(sub?.still)c.drawImage(sub.still,0,0,W,H);
    else if(!renderer.paint(c,view))drawNautical(c,W,H,view,'deck');
    if(sub)sub.paint(c);
    if(!sub&&view.festival)whaleBloom(c,view);
  }
  function resize(){
    renderer.resize();
    sub?.resize();
  }
  function stop(){
    checkpoint();sub?.stop?.();band.stop();renderer.stop();
    delete controls.dataset.play;controls.removeAttribute('data-busy');controls.removeAttribute('data-trial');
  }
  resetDeck();
  return {paint,resize,button,tick,press,key,move,release,goBack,checkpoint,stop,plot,select,
    hover:pt=>sub?.hover?.(pt),
    hush:band.stop,frameAlbum:()=>frameAlbum(renderer,view),
    keyup:e=>sub?.keyup?.(e),
    zoom:step=>{
      if(sub||view.festival||sheet.open)return false;
      view.distance=clamp(view.distance-step*1.5,9.5,24);return true;
    },
    whaleCall,
    theme:()=>view.dusk>.55?'evening':'passage'};
}
