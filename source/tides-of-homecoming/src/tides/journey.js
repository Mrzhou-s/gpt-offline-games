const activities=[
  {code:'sail',title:'逐浪远航',icon:'sail',teaser:'掌舵穿越风门',
    help:'左右拖动海面或用 ← →、A / D 掌舵。让下方黄点进入青色区，正中风门加分。连过三门自动加速并开启护盾。避开礁石抵达灯塔。'},
  {code:'dive',title:'深海寻宝',icon:'bubble',teaser:'驾驶潜艇寻宝',
    help:'拖动或用方向键、WASD 驾驶。第一箱可直接取，另两箱先沿光线寻找同色钥匙。按空格或点声呐，震晕水母并显露珍珠与暗礁。碰气泡补氧，上浮带回宝物，载重越高越耗氧。'},
  {code:'river',title:'引灯归川',icon:'puzzle',teaser:'转水路，点莲灯',
    help:'点格子旋转，底部按钮可切换方向。也可以右键逆转，方向键选格，空格旋转。让中央泉眼的金色水流通往所有格子，封好每个开口。提示会标示一处线索。'},
  {code:'tank',title:'浮光水族馆',icon:'fish',teaser:'投喂鱼群，追拍鱼拓',
    help:'点击鱼看纪录，拖动水面投喂。点「追拍」或按 F，按住游鱼跟随金圈 1.5 秒，越稳星级越高。也可按住空格，用方向键跟拍。按 B 打开鱼拓藏册，选鱼或保存鱼拓。'},
  {code:'cup',title:'潮汐杯',icon:'cup',teaser:'90 秒内挑战最高分',
    help:'在当前钓场限时垂钓，连续收获、精准操作与大鱼都能加分。满舱时鱼获会放流，照常计分。比赛使用标准难度，消耗当前装配的鱼饵。'},
  {code:'island',title:'归潮岛',icon:'island',teaser:'建造海上家园',
    help:'小屋已建好。选「布置」查看图纸，解锁建筑后用金币建造，点地块确认。选择已建房屋可以随时免费搬迁或交换。建筑常驻加成也会带回船上。邻里组合能获得金币，休息可推进海上的时间。'},
  {code:'flight',title:'御风逐灵',icon:'wind',teaser:'乘风追鲸，月下寻蛟',
    help:'按住画面、空格或 ↑ 上升，松开下降。沿虚线追逐星光，收集至少 14 颗星并避开雷云。连收 5 颗获得一次星盾。收满 14 星可循星路找到鲸蛟，22 星可让星路多亮一分钟。'},
  {code:'duet',title:'归潮合奏',icon:'duet',teaser:'按下两岸的音符',help:'四轨从左至右按 D F J K，或点对应的音轨。音符抵达横线时按下，长条持续按住，金线相连的音符同时按。双人各守两轨，准确率达到 70% 即可过关。'},
  {code:'cruise',title:'鲸海邮路',icon:'compass',teaser:'送信、竞速、海兽摄影',
    help:'按住海面前进，往左或右拖动转舵。也可用 WASD 或方向键，空格乘风，C 切换视角，M 海图，F 拍照。对准金环，靠近就能投信。'}
];
const viewURL={};
function cardImage(key) {
  if(key==='duet')return viewURL.duet||=festivalCard();
  if(key==='island')return viewURL.island||=harborPreview();
  if(key==='flight'||key==='chase')return viewURL[key]||=flightCard(key==='flight');
  if(!viewURL[key]) {
    const cover=pictures['view_'+key];
    if(cover)viewURL[key]=cover.src;
    else {
      const pic=surface(484,258),c=pic.getContext('2d');
      if(['sail','cup','map0','map1','map2','run'].includes(key)) {
        const im=key.startsWith('map')?Number(key.at(-1)):key==='run'?2:0;
        makeSea(484,258,im)(c,1.3,key!=='sail');
        if(key==='sail')c.drawImage(pictures.cutter,161,85,149,171);
      }else if(key==='map3'||key==='river') {
        makeNightLandscape(484,322,{count:8,weather:'tide',phase:4})(c,2,{beat:0});
      }else{
        c.drawImage(pictures.abyss,0,0,484,258);
        c.drawImage(pictures.reef,0,96,484,162);
        if(key==='dive')c.drawImage(pictures.sub,167,34,160,108);
        else [3,4,6,10].forEach((id,i)=>swim(c,id,57+i*108,i%2?112:82,100,0,i%2?1:-1));
      }
      viewURL[key]=pic.toDataURL('image/webp',.91);
    }
  }
  return viewURL[key];
}
let expedition=null,selectedTrip=0,finale=null;
function tripStatus(i) {
  return [
    `${ports[p.zone].name} · 最佳 ${p.voyages[p.zone]} 分`,
    `已收集 ${relicCount()} / 6 件遗物`,
    `第 ${p.river+1} 关 · 独解 ${p.flawless} 关`,
    `住客 ${exhibitCount()}/24 · 鱼拓 ${printCount()}/24`,
    `${ports[currentZone()].name} · 最佳 ${p.raceBest} 分`,
    `已建 ${builtCount()}/10 · 邻里 ${p.bonds.length}/6`,
    `${spiritNames[flightChoice]} · 最佳 ${p.flightBest[flightChoice]} 分`,
    albumReady()?'最后一封信已送达':'单人 / 双人同屏',
    '3D · 自由探索'
  ][i];
}
let diveSite=-1;
function tripAllowed(i){
  if(leg)return true;
  if(i===1)return caches[diveSite]&&seaDist(p.sea,caches[diveSite])<12;
  if(i===3)return portHere()===0&&residentsOf(selectedTank())>0;
  if(i===5)return portHere()===0;
  if(i===6)return spiritReady();
  return i===7;
}
function activityIntro() {
  const i=selectedTrip,a=activities[i];
  if(i===7)return duetIntro();
  if(i===1&&!leg)return diveIntro();
  const previewKey=i===6&&!flightChoice?'chase':a.code;
  const preview=`<img class="review" alt="" src="${cardImage(previewKey)}">`;
  let options='';
  if(i===6)options=desc(flightChoice?'夜航 · 沉月蛟':'暮潮 · 星海鲸');
  if(i===0){
    options=`<div class="tabs">${ports.slice(0,3).map((h,j)=>command('route',j,
      (p.total<h.unlock?icon('lock'):'')+h.name,p.zone===j?'chosen':'',p.total<h.unlock)).join('')}</div>`;
  }
  const extra=i===1?' · 氧气 '+diveCapacity()+' 秒':i===0?' · '+['微风','侧风','强风'][p.zone]:'';
  const info=i===3&&!exhibitCount()?desc('<b>第一位住客</b>　在红帆港把活水舱的鱼送来展出。'):'';
  panel(a.title,preview+options+`<b class="accent">${tripStatus(i)+extra}</b>`+desc(a.help)+info+
    actions(command('start',i,icon(a.icon)+' '+['扬帆出发','潜入海底','开始解谜','进入水族馆','开始挑战','回到岛上','前往云海'][i],'confirm',i===3&&!exhibitCount())),'narrow');
}
function activityHelp() {
  if(leg){
    if(leg.id===4)return routeDesc(4)+' 也可用方向键选格，空格旋转。所有开口都要接上水路。';
    if(leg.id===5)return routeDesc(5);
    return routeDesc(leg.id)+' '+activities[leg.id-2].help;
  }
  if(game.mode==='cruise'&&postalMode===2)return safariHelp;
  if(game.mode==='reunion')return '在码头拍一张合影，或让两只猫一起演奏。';
  return activities.find(a=>a.code===game.mode).help;
}
function chooseTrip(id) {
  if(!tripAllowed(id))return;
  if(id===7)hallChoice=p.sea.backdrop;
  if(id===6)flightChoice=Number(isEvening()||p.sea.x>74);
  selectedTrip=id;
  navigate('intro');
}
function startTrip(id) {
  if(!tripAllowed(id))return;
  if(!leg)returnToSea=true;
  if(id===7&&(trackChoice===setlist.length?(!localSong||musicReader):!ownsFolio(trackChoice)))return;
  if(game.mode==='passage')enterWater();
  expedition?.stop?.();
  selectedTrip=id;
  closeSheet();clearNotice();resetFishing();
  game.mode=activities[id].code;
  game.flash=0;
  ripples.length=0;
  $('special').innerHTML='';$('activityHead').innerHTML='';
  const builders=[makeVoyage,makeDive,makeRiverGame,makeTank,null,makeTown,makeFlight,makeConcert,makePostRoute];
  expedition=builders[id]();
  game.paused=false;
  updateHud();
  resizeActivity();
  paint(0);
  audio.play('bell',330);
}
function returnHome() {
  if(!leg){game.cup=null;sailHome();return;}
  expedition?.stop?.();
  game.mode='fish';game.cup=null;
  expedition=null;finale=null;
  resetFishing();closeSheet();clearNotice();
  $('special').innerHTML='';$('activityHead').innerHTML='';
  rebuildScene();paint(0);
}
function finishActivity(code,title,score,detail,reward,extra='') {
  finale={code,title,score,detail,reward,extra};
  menu.name='finish';menu.history=[];
  resultScreen();
}
function resultScreen() {
  const {code,title,score,detail,reward,extra}=finale;
  const a=activities.find(a=>a.code===code);
  const msg=`<div class="centered">${icon(a.icon,'boardIcon')}
    <div class="bigNum">${score}</div>
    <p class="text">${detail}</p>
    ${extra?`<p class="accent">${extra}</p>`:''}
    ${reward?`<p class="text">收获 ${cash(reward)}</p>`:''}</div>`;
  const change=code==='flight'&&extra&&starBank()?command('course',39+starBank().id,'循星听潮','confirm'):
    code==='duet'?command('intro',7,'选曲'):
    code==='cruise'&&postalMode===2&&p.portfolio?command('wildbook',0,'翻阅影集'):'';
  panel(title,msg+actions(command('home',0,returnToSea?'回到船上':'返回钓场'),change,tripAllowed(activities.indexOf(a))?command('start',activities.indexOf(a),'再来一次','confirm'):''),'narrow');
}
function activityButton(name,id) {
  switch(name) {
    case 'intro':chooseTrip(id);break;
    case 'postMode':postalMode=id;postalIntro();break;
    case 'listen':previewScore(id);break;
    case 'rollSpeed':p.sea.rollSpeed=clamp(p.sea.rollSpeed+id,0,4);save();duetIntro();break;
    case 'buyFolio':purchaseMusic(false,id);break;
    case 'buyHall':purchaseMusic(true,id);break;
    case 'stagePick':if(id>=0&&id<hallNames.length){hallChoice=id;if(runes(p.sea.halls,id)){p.sea.backdrop=id;save();}duetIntro();}break;
    case 'photoDuet':showDuetPlate(id);break;
    case 'saveDuet':saveDuetPlate(id);break;
    case 'playReply':paperDuet(id);break;
    case 'catchReply':snapReply(id);break;
    case 'timing':p.sea.songOffset=clamp(p.sea.songOffset+id,-180,180);save();duetIntro();break;
    case 'players':together=!!id;duetIntro();break;
    case 'trackSong':
      cancelMusicRead();musicError='';trackChoice=id;duetIntro();break;
    case 'density':songDensity=id;duetIntro();break;
    case 'chooseSong':$('importSong').click();break;
    case 'reunite':navigate('reunion');break;
    case 'meet':startReunion();break;
    case 'chase':flightChoice=id;activityIntro();break;
    case 'route':
      if(p.total<ports[id]?.unlock){
        notice('钓获更多鱼以开放航线');break;
      }
      p.zone=id;save();
      if(!p.night&&game.mode==='fish'){resetFishing();rebuildScene();paint(0);}
      activityIntro();break;
    case 'start':startTrip(id);break;
    case 'home':returnHome();break;
    default:expedition?.button?.(name,id);
  }
}
function resizeActivity(){expedition?.resize();}
function tickActivity(dt){expedition?.tick(dt);}
function paintActivity(c,dt){expedition?.paint(c,dt);}
function pressActivity(pos,dir){expedition?.press?.(pos,dir);}
function moveActivity(pos){expedition?.move?.(pos);}
function upActivity(){expedition?.release?.();}
function activityKey(e){expedition?.key?.(e);}
function panelBar(content,exit='pause') {
  $('activityHead').innerHTML=`<div class="glass readout">${content}</div>`+
    command(exit,0,icon(exit==='pause'?'pause':'close'),'glass round');
  $('activityHead').querySelector('button').setAttribute('aria-label',exit==='pause'?'暂停':exit==='galleryHome'?'展馆管理':'回到船上');
}
function steerAxis(negative,positive) {
  return Number(positive.some(k=>keys.has(k)))-Number(negative.some(k=>keys.has(k)));
}
const horizontal=()=>steerAxis(['KeyA','ArrowLeft'],['KeyD','ArrowRight']);
const vertical=()=>steerAxis(['KeyW','ArrowUp'],['KeyS','ArrowDown']);

function makeRiverGame() {
  const board=makeRiver(leg?mod(p.run.seed,991)+1:p.river);
  const budget=board.par+(hasCharm(3)?15:9);
  const focus={col:floor(board.size/2),row:floor(board.size/2)};
  let hintCount=0,keyboard=false,last=0,draw,area,glowStamp=-1;
  let reverse=false;
  const clues=`<div class="river-tools">
    <span class="rule" id="riverState"></span>
    ${command('rotateWay',0,'顺时针','glass small')}
    ${leg?'':command('resetRiver',0,icon('reset')+' 重置','glass small')+command('hint',0,'推理提示','confirm small')}</div>`;
  const chapter=leg?'远征水脉':'第 '+(p.river+1)+' 关';
  panelBar(`${icon('lantern')} ${chapter} · <b id="flow"></b>`);
  $('special').innerHTML=clues;
  function update() {
    $('flow').textContent=`${board.lit}/${board.size**2} 已亮`;
    $('riverState').textContent=leg?`余 ${budget-board.moves} 步 · ${board.leaks} 个漏口`:`${board.moves} 步 · ${board.leaks} 个漏口`;
    const direction=$('special').querySelector('[data-act=rotateWay]');
    direction.textContent=reverse?'逆时针':'顺时针';
    direction.setAttribute('aria-pressed',String(reverse));
  }
  function turn(col,row,dir,hint=false) {
    if(board.won || (hint&&leg))return;
    const prev=board.lit;
    if(hint) {
      const tile=board.hint();
      if(tile){keyboard=true;Object.assign(focus,tile);notice(tile.text,3.2);}
      hintCount++;
      p.hints++;
    }else board.turn(col,row,dir);
    if(prev<board.lit){
      glowStamp=game.time;audio.night('perfect',247+board.lit*24);
    }else audio.night('hit',264+board.lit*14);
    update();
    if(leg) {
      if(board.won)endLeg(true,min(1,board.par/board.moves),'水脉已通 · '+board.moves+' 步');
      else if(board.moves>=budget)endLeg(false,0,'步数用尽，尝试反向旋转。');
      return;
    }
    if(board.won) {
      const ideal=!hintCount&&board.moves<=board.par+board.size;
      p.river++;
      if(!hintCount)p.flawless++;
      if(ideal)p.gold++;
      const reward=(ideal?58:hintCount?8:32)+board.size*4;
      p.coins+=reward;save();
      audio.night('ritual');
      last=game.time+.73;
    }
  }
  update();
  return {
    resize() {
      const s={...sceneryState(),lit:true,count:min(12,3+p.river)};
      draw=makeNightLandscape(W,H,s);
      const margin=$('activityHead').getBoundingClientRect().bottom*pixels+13*pixels;
      const bottom=$('special').querySelector('.river-tools').getBoundingClientRect().top*pixels-13*pixels;
      const side=round(min(W*.94,bottom-margin,648*pixels));
      area={side,x:round((W-side)/2),y:round((bottom+margin-side)/2)};
    },
    tick() {
      if(last && game.time>=last) {
        last=0;
        const ideal=!hintCount&&board.moves<=board.par+board.size;
        const detail=`${board.moves} 步 · 引灯 ${hintCount} 次 · 参考 ${board.par} 步`;
        finishActivity('river','引灯归川',ideal?'金灯通明':'百川归海',detail,(ideal?58:hintCount?8:32)+board.size*4,`已点亮第 ${p.river} 关`);
      }
    },
    paint(c) {
      c.save();
      const clock=anim;
      draw(c,clock,sceneryState());
      c.fillStyle='#020d21aa';c.fillRect(0,0,W,H);
      const {side,x,y}=area;
      const pulse=clamp(1-(game.time-glowStamp)*2.8);
      glow(c,W/2,H/2,side*.88,'#4edac7',.15+.29*pulse);
      c.fillStyle='#031528e6';c.beginPath();c.roundRect(x-4,y-4,side+8,side+8,14);c.fill();
      board.draw(c,game.time,x,y,side,keyboard?focus:null);
      c.restore();
    },
    press(position,dir) {
      if(reverse)dir=-1;
      if(!position){keyboard=true;turn(focus.col,focus.row,dir);return;}
      const u=(position[0]*W-area.x)/area.side,v=(position[1]*H-area.y)/area.side;
      if(u<0||u>=1||v<0||v>=1)return;
      keyboard=false;focus.col=floor(u*board.size);focus.row=floor(v*board.size);
      turn(focus.col,focus.row,dir);
    },
    key(e) {
      if(e.repeat)return;
      if(e.code==='KeyH')turn(0,0,1,true);
      if(!horizontal()&&!vertical())return;
      keyboard=true;
      focus.col=mod(focus.col+horizontal(),board.size);
      focus.row=mod(focus.row+vertical(),board.size);
    },
    button(name) {
      if(board.won)return;
      if(name==='hint')turn(0,0,1,true);
      if(name==='rotateWay'){reverse=!reverse;update();}
      if(!leg&&name==='resetRiver')startTrip(2);
    }
  };
}
