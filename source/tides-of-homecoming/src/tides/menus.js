const sheet=$('sheet'), paper=$('paper');
const menu={name:'',history:[],page:0,view:0,importData:null};
const command=(act,id,caption,css='ghost',disabled=false)=>`<button class="${css}" data-act="${act}" data-id="${id}" ${disabled?'disabled':''}>${caption}</button>`;
const show=(target,caption,css='ghost')=>`<button class="${css}" data-show="${target}">${caption}</button>`;
const row=(key,title,desc,controls,css='')=>`<div class="row ${css}">${icon(key,'mark')}<div class="grow"><b>${title}</b><p>${desc}</p></div>${controls}</div>`;
const tabs=(list,current,action)=>`<div class="tabs">${list.map((name,i)=>command(action,i,name,i===current?'chosen':'')).join('')}</div>`;
const moneyBar=text=>`<div class="balance"><span>${text}</span>${cash(p.coins)}</div>`;
const actions=(...list)=>`<div class="buttons">${list.join('')}</div>`;
const desc=text=>`<p class="text">${text}</p>`;
const feedback='<p id="feedback" role="status"></p>';
function panel(title,content,size='') {
  if(demoVoice)cancelDemo();
  const scroll=sheet.open&&sheet.dataset.prev===menu.name ? paper.scrollTop:0;
  clearNotice();
  resetKeys();
  $('sheetTitle').textContent=title;
  $('dismiss').innerHTML=icon('close');
  $('panelBack').hidden=menu.history.length===0;
  $('panelBack').innerHTML=icon('back');
  sheet.className=size;
  paper.innerHTML=content;
  sheet.dataset.prev=menu.name;
  if(!sheet.open){
    game.paused=true;
    sheet.showModal();
  }
  paper.scrollTop=scroll;
}
function closeSheet() {
  cancelDemo();
  cancelMusicRead();
  if(sheet.open)sheet.close();
  if(['impression','wildprint','wildbook'].includes(menu.name))paper.replaceChildren();
  menu.name='';menu.history=[];
  menu.importData=null;
  game.paused=false;
  lastPaint=lastFrame=performance.now();
  resetKeys();audio.adjust(document.hidden);updateHud();
  if(document.activeElement?.matches('button'))document.activeElement.blur();
}
function back() {
  cancelMusicRead();
  if(menu.history.length) {
    const entry=menu.history.pop();
    menu.page=entry.page;menu.view=entry.view;
    showMenu(entry.name);
    paper.scrollTop=entry.scroll;
    return;
  }
  if(menu.name==='finish')return returnHome();
  closeSheet();
}
function navigate(name) {
  if(name==='map')return mapScreen();
  if(name==='port'&&portHere()<0)return;
  if(name==='seaMap'&&game.mode!=='passage')return mapScreen();
  if(name==='settings'&&(!resting()||game.cup||leg))return pausePanel();
  if(sheet.open && menu.name!==name)menu.history.push({name:menu.name,page:menu.page,view:menu.view,scroll:paper.scrollTop});
  menu.page=0;menu.view=0;
  if(name==='seaMap')menu.view=p.sea.target;
  if(name==='market'){menu.tradeTarget={};menu.tradeQty=1;}
  if(name==='guide'){
    const recent=zoneOf(lastDiscovery)===currentZone()&&p.records[lastDiscovery]?.n;
    const id=p.focus?p.focus-1:recent?lastDiscovery:p.night?12:p.zone*4;
    menu.view=id;menu.page=id>=12?1:0;
  }
  const section={bait:0,store:1,gear:2}[name];
  if(section!==undefined){menu.page=section;name='workshop';}
  showMenu(name);
}
function showMenu(name) {
  menu.name=name;
  const render={letters:letterChest,wetPage:()=>wetPage(menu.view),catTalk:()=>speakToCat(menu.view),guide:guideScreen,workshop:workshop,tasks:journal,
    studio:studioScreen,settings:optionsScreen,help:instructions,calendar:moonBook,
    port:portScreen,hold:holdScreen,market:marketScreen,kitchen:kitchenScreen,inn:innScreen,
    aquarium:aquariumScreen,whaleBay:()=>expedition.whaleCall(),
    rates:marketBoard,forecast:forecastPanel,seaBook:seaBook,seaStore:seaStore,seaMap:seaMap,seaMenu:seaMenu,seaHelp:seaHelp,
    credits:creditScreen,import:confirmImport,pause:pausePanel,
    intro:activityIntro,finish:resultScreen,wildbook:safariBook,run:runPanel,reunion:reunionLetter};
  render[name]();
}
function mapScreen(){
  if(game.mode!=='passage')sailHome();
  navigate('seaMap');
}
function trackFish(id){
  const i=grounds.findIndex(q=>q.ids.includes(id));
  if(i<0)return;
  p.focus=id+1;p.aimMiss=0;
  if(game.mode!=='passage')sailHome();
  expedition.select(8+i);
  notice('已标记'+grounds[i].name+' · '+species[id].name);
}
function guideScreen() {
  const night=menu.page===1;
  const start=night?12:0;
  if(menu.view<start||menu.view>=start+12)menu.view=start;
  const f=species[menu.view], r=p.records[f.id];
  const location=ports[zoneOf(f.id)];
  const forbidden=false,focus=p.focus===f.id+1;
  const needsMove=focus&&game.mode==='passage';
  const bait=f.tier>=2?'发光鱼群，星光饵更佳':f.tier===1?'鲜虾饵更佳':'小蚯蚓常见';
  const habit=habits[f.id];
  const hint=(sealedFish(f.id)?'先修通'+tideLocks[requiredSeal(f.id)].name+'<br>':'')+(night?f.hint:`${location.name} · ${bait}<br>${habit.name} · ${habit.hint}`)+'<br>船钓习性 · '+fishTactics(f.id);
  const state=r.n?`${r.n} 条 · 最长 ${r.best.toFixed(1)} cm${r.glint?' · 闪光':''}`:'未发现 · '+levels[f.tier];
  const detail=`<div class="specimen"><img alt="" class="${r.n?'':'dim'}" src="${portraitURL(f.id)}">
    <div class="grow"><b style="color:${colors[f.tier]}">${f.name}</b><p>${state}</p>
    <p class="muted">${r.n?f.note+'<br>':''}${hint}</p></div>
    <div class="specimenButtons">
      ${r.n?command('post',f.id,icon('letter')+' 读信','ghost small'):''}
      ${needsMove?command('track',f.id,'重新定位','confirm small'):''}
      ${command(focus?'untrack':'track',f.id,forbidden?'还需 '+(location.unlock-p.total)+' 条':focus?'取消追踪':'追踪前往',needsMove?'ghost small':'confirm small',forbidden)}
    </div></div>`;
  const cards=species.slice(start,start+12).map(fish=>{
    const entry=p.records[fish.id];
    const mark=entry.glint?'★':p.focus===fish.id+1?'◎':'';
    return command('view',fish.id,`<img alt="${fish.name}" src="${portraitURL(fish.id)}">
      <small style="--tone:${colors[fish.tier]}">${entry.n?fish.name:'？'}</small><em>${mark}</em>`,
      `entry ${entry.n?'':'unknown'} ${fish.id===f.id?'active':''}`);
  }).join('');
  panel('鱼类图鉴',tabs([`鲸落群岛 ${caught(0,12)}/12`,`萤川夜泊 ${caught(12)}/12`],menu.page,'section')+
    detail+`<div class="label">${night?'夜行鱼':'群岛鱼'}<span>标记鱼群航线，追踪偏好的鱼种</span></div><div class="grid">${cards}</div>`+
    actions(show('hold','活水舱','ghost small'),show('map','群岛海图','ghost small')),'wide');
}
function workshop() {
  let content;
  const tab=menu.page;
  const docked=portHere()>=0;
  if(tab===3&&docked)content=rigCabinet();
  else if(tab===2&&docked) {
    content=moneyBar('两境通用 · 每件可升级 3 次')+toolshed.map((item,i)=>{
      const price=gearPrice(i),level=p.gear[i];
      return row(item.icon,item.name+` <span class="accent">${'◆'.repeat(level)}${'◇'.repeat(3-level)}</span>`,item.desc,
        command('upgrade',i,level===3?'已满级':cash(price),'confirm',level===3||price>p.coins));
    }).join('');
  }else{
    content=moneyBar(tab===0?'船钓和岸钓 · 每竿耗一份':'购买后自动装配');
    content+=baits.map((item,i)=>{
      if(tab===1&&i===0)return '';
      const stock=i?p.stock[i]:'∞';
      const equipped=p.bait===i;
      const btn=tab===1?command('buy',i,cash(item.price),'confirm',item.price>p.coins):
        i&&!p.stock[i]?command('section',1,docked?'购买':'靠港补给','ghost',!docked):command('use',i,equipped?'使用中':'装配',equipped?'ghost':'confirm',equipped);
      return row(item.icon,item.name+' × '+stock,item.desc,btn,equipped&&!tab?'selected':'');
    }).join('');
    if(tab===0)content+=desc(rigLabel()+'。'+(docked?'选择「配装」切换部件。':'需靠港调整。'));
    if(tab===1)content+=`<p class="muted" style="margin-top:1em">靠港卖鱼、贸易和交付委托都能获得金币。</p>`;
  }
  panel(docked?'渔具铺':'随船鱼饵',(docked?tabs(['鱼饵','商店','升级','配装'],tab,'section'):'')+content+feedback);
}
function journal() {
  let page='';
  if(menu.page===0) {
    page=moneyBar(`达成 ${p.badges.length}/${milestones.length} · 点击领取奖励`);
    const rank=i=>canClaim(i)?0:p.badges.includes(i)?2:1;
    const list=milestones.map((_,i)=>i).sort((a,b)=>rank(a)-rank(b));
    for(const id of list) {
      const [title,desc,mark,stat,count,coins]=milestones[id];
      const claimed=p.badges.includes(id);
      page+=row(mark,title,desc+' · '+min(count,stat())+'/'+count,
        command('claim',id,claimed?'已领':canClaim(id)?'领取 '+cash(coins):cash(coins),canClaim(id)?'confirm':'ghost',!canClaim(id)),canClaim(id)?'selected':'');
    }
  }else if(menu.page===1){
    page=`<div class="balance">深海遗物 · ${relicCount()} / 6 ${show('seaBook','沉宝日志','confirm small')}</div>`;
    page+=relics.map(([name,key,note],i)=>row(key,name,p.relics[i]?note:'潜入深海，打开海床上的宝箱。',`<b class="accent">×${p.relics[i]}</b>`)).join('');
  }else{
    const records=[
      ['hook','总钓获',p.total+' 条','其中夜钓 '+nightSum()+' 条'],
      ['camera','鱼拓藏册',printCount()+' / 24','三星鱼拓 '+masterPrints()+' 张 · 水族馆可追拍和保存'],
      ['stars','闪光收藏',fishScore()+' / 24','完美垂钓提高闪光率，每 8 次完美必得一条闪光鱼。'],
      ['bell','精准击拍',p.perfectSong+' 曲','总命中 '+p.beats+' 拍 · 完美垂钓 '+p.perfect+' 次'],
      ['reel','最长连钓',p.bestChain+' 次','发光鱼群命中 '+p.schools+' 次'],
      ['wind','乘浪收线',p.waves+' 次','单竿最多乘浪 '+p.bestWaves+' 次 · 每次额外获得 4 枚金币'],
      ['cup','潮汐杯',p.raceBest+' 分','参赛 '+p.cups+' 次'],
      ['whale','追鲸远征',p.bestRun+' 分','完成 '+p.crossings+' 次 · 共出发 '+p.runs+' 次'],
      ...spiritNames.map((name,i)=>['wind','御风逐灵 · '+name,p.flightBest[i]+' 分','完成 '+p.flightWins[i]+' 次 · 共出发 '+p.flights[i]+' 次']),
      ['camera','海兽摄影',p.safaris+' 次',p.safariBest?'三张合计最高 '+p.safariBest+' 分':'在鲸海邮路寻找三只海兽'],
      ['compass','鲸海邮路',p.deliveries+' 次','急件 '+p.express+' 份 · '+(p.deliveryBest?'竞速最佳 '+routeTime(p.deliveryBest):'竞速待挑战')],
      ['duet','归潮合奏',p.concerts+' 次',setlist.map(({title},i)=>title+' '+(bestScore(i)/100).toFixed(1)+'%').join(' · ')],
      ['puzzle','引灯归川',p.river+' 关','独立破解 '+p.flawless+' 关 · 金灯 '+p.gold+' 盏'],
      ...ports.slice(0,3).map((port,i)=>[port.icon,port.name,p.voyages[i]+' 分','逐浪远航 · 最高分'])
    ];
    const photos=p.portfolio?command('wildbook',0,icon('camera')+' 翻阅海兽影集','confirm small'):'';
    page=photos+records.map(([key,name,value,text])=>row(key,name,text,`<b class="accent">${value}</b>`)).join('');
  }
  panel('航行手记',tabs(['委托','珍藏','纪录'],menu.page,'section')+page+feedback);
}

function toggleLamp() {
  if(!p.night||!resting())return;
  p.lit=!p.lit;
  audio.night(p.lit?'lampOn':'lampOff');
  game.pulse=1;save();updateHud();
  notice(p.lit?'灯火亮起 · 鱼群向光而来':'灯火已熄 · 暗水中的鱼群靠近');
}
function moonBook() {
  const now=shoreAlmanac();
  const options=arrayOf(8,i=>{
    const night=shoreAlmanac(i,moonDate(i)*dayAtSea+20*hourAtSea);
    return command('phase',i,`<img alt="" src="${moonPicture(night.phase)}"><b>${night.name}</b><small>${night.sky}</small>`,'phase '+(p.day===i?'chosen':''));
  }).join('');
  const list=lit=>{
    const available=nightWeights(p.day,lit).filter(e=>e.value>0).sort((a,b)=>b.value-a.value);
    if(p.aimMiss>=3&&available.some(e=>e.id===p.focus-1))return '本竿必遇 '+species[p.focus-1].name;
    return available.map(({id})=>species[id].name+(id===p.focus-1?'◎':'')).join('、');
  };
  panel('萤川灯历',`<div class="balance"><span>选日休息至晚八点</span><span class="accent">千灯祠 ${caught(12)}/12</span></div>
    <div class="bloom">${options}</div>
    <div class="label"><b>${now.name} · ${now.sky}</b><span>按出现概率从高到低</span></div>`+
    [true,false].map(lit=>row(lit?'lantern':'moon',lit?'点灯':'熄灯',list(lit),command('lighting',+lit,p.lit===lit?'当前':'切换',p.lit===lit?'ghost':'confirm',p.lit===lit),p.lit===lit?'selected':'')).join('')+
    actions(command('close',0,'在这一夜垂钓','confirm')));
}
function optionsScreen() {
  const flag=(id,key,title,desc,mark)=>row(mark,title,desc,command('flip',id,p[key]?'已开启':'已关闭',p[key]?'confirm':'ghost'));
  panel('设置',`<div class="label">画面精度<span>自动模式会根据帧率调整</span></div>`+
    tabs(['自动','精细','流畅'],['auto','fine','lite'].indexOf(p.quality),'quality')+
    flag(0,'sound','游戏声音','总音量开关，含音效与原声。','sound')+
    flag(1,'music','环境与音乐','海浪、弦乐和萤川的五声音阶。','bell')+
    flag(2,'relax','轻松垂钓','白天提竿即收鱼，夜间音符减速。远征和潮汐杯使用标准难度。','hook')+
    flag(3,'motion','减少动态','减慢背景动画，收敛水花和闪光。','wind')+
    (p.crossings?flag(4,'aurora','极光星尘','追鲸远征纪念 · 两境飘落彩色星光。','stars'):'')+
    (p.flightWins[1]?flag(5,'dragon','沉月蛟','御风逐灵纪念 · 满月或合奏时萤川可见青蛟。','moon'):'')+
    actions(show(game.mode==='passage'?'seaHelp':'help','玩法说明'),game.mode==='passage'?show('studio','航海画境'):command('photo',0,'观景拍照'),command('fullscreen',0,document.fullscreenElement?'退出全屏':'进入全屏'),show('credits','创作手记'))+
    `<div class="line"></div><p class="muted centered">${stored?'进度自动保存在本浏览器。移动文件前，可先导出存档。':'浏览器存储不可用，请导出存档。'}</p>`+
    actions(command('export',0,'导出存档'),command('import',0,'导入存档'))+feedback);
}
function instructions(){
  panel('栈桥岸钓',desc('点水面或按空格抛竿。浮漂下沉时提竿。白天按住收线、松手放线，在金区松手乘浪。夜晚跟随灯音，在音符到达金环时击拍。')+
    desc('渔获进入活水舱。返回港区交急单、烹饪或出售。想让鱼留在水族馆，带它回红帆港送展。')+
    desc('在客栈休息或查灯历推进时间。出航后在海图选择下一个目的地。'));
}
function creditScreen() {
  panel('创作手记',`<img class="review" alt="" src="${cardImage('map0')}">`+
    desc('<b>鲸落群岛 · Codex</b>　从一条游过夕阳的星空鲸出发。云层用噪声场和自遮蔽塑形，海面按深度折射，港口的灯塔、风车和观星台用逐层绘制的线条搭成。在归潮群岛，我把岛上的街巷、桥梁、灯塔和船只做成立体模型，在水面上实时绘出倒影和波光。')+
    desc('<b>萤川夜泊 · Claude</b>　桥洞与倒影相接，猫在灯火下等一段旋律。Claude 设计夜景与灯语，谱写十二种鱼的节奏，合成夜色音效，并设计引灯归川的水路棋盘。')+
    desc('<b>归潮航记</b>　航海、船钓与合奏由 Codex 重新设计。Claude 设计了水闸、月轮浑仪、萤川夜缸、云灯邮局、月兔灯市、月纱与沉月蛟，写下双猫的湿信，谱写了《渡口来信》。Codex 负责乐队编配、其余四曲与五段双猫返场，纸燕动画由 Claude 创作。管弦乐采样来自 Versilian Studios 的 VSCO 2 Community Edition（CC0）。')+
    desc('<b>双境合流</b>　Codex 完成画面精修、手绘鱼谱、原声编排、冒险玩法、进度系统与整合。界面采用思源黑体（Noto Sans SC），标题采用马善政毛笔楷书，均按 SIL OFL 1.1 授权。'));
}
function pausePanel(automatic=false) {
  if(automatic){
    menu.name='pause';
    panel('暂歇片刻',actions(command('close',0,'继续','confirm')),'narrow');
    audio.adjust(true);return;
  }
  if(leg?.result)return endLeg();
  if(expedition?.settle?.())return;
  if(game.mode==='passage'&&expedition?.goBack?.())return;
  menu.name='pause';
  const fishing=game.mode==='fish';
  if(game.mode==='passage'){
    panel('航行暂停',desc('WASD 掌舵 · 空格乘风 · E 互动 · M 海图 · F 船钓')+
      actions(command('close',0,'继续航行','confirm'),show('seaHelp','航行指南')),'narrow');
    audio.adjust(true);return;
  }
  const label=leg?'放弃此站 −1 ♥':fishing?(game.cup?'结束挑战':'收起鱼竿'):returnToSea?'回到船上':'返回钓场';
  const body=fishing?game.cup?'本局 '+game.cup.score+' 分 · 还剩 '+Math.ceil(game.cup.left)+' 秒':
    p.night?'音符进入金环时点击，金环左侧为过去的节拍。':'按住收线，在金区松手乘浪。指针靠近红区就松开，等它退到青区左端再按。':activityHelp();
  panel('稍作休息',desc(body)+actions(command('close',0,'继续','confirm'),command('abort',0,label)),'narrow');
  audio.adjust(true);
}
function saveLocalFile(name,url) {
  const anchor=document.createElement('a');
  anchor.download=name;anchor.href=url;anchor.click();
}
function exportSave() {
  const data=JSON.stringify({game:'SunsetPier',version:3,progress:p});
  const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  saveLocalFile('归潮航记-'+new Date().toISOString().slice(0,10)+'.json',url);
  setTimeout(()=>URL.revokeObjectURL(url),2500);
}
async function readSaveFile(e) {
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    if(file.size>1000000)throw new Error();
    const data=JSON.parse(await file.text());
    const progress=data.game==='SunsetPier'&&[2,3].includes(data.version)?data.progress:data;
    if(!validRecords(progress))throw new Error();
    if(!sheet.open||menu.name!=='settings')return;
    menu.importData=restoreProfile(progress);navigate('import');
  }catch{notice('无法读取这份存档，请选择游戏导出的 JSON 文件。');}
}
function confirmImport() {
  const data=menu.importData;
  if(!data)return back();
  panel('导入存档',desc(`这份存档中有 ${data.total} 次收获、${data.coins} 枚金币。导入将覆盖当前进度。`)+
    actions(command('back',0,'取消'),command('applySave',0,'导入并替换','confirm')),'narrow');
}
let cameraTimer;
function wakeCamera() {
  $('camera').classList.remove('fade');
  clearTimeout(cameraTimer);
  cameraTimer=setTimeout(()=>$('camera').classList.add('fade'),2800);
}
function photo(on) {
  if(!resting()||game.cup||leg)return;
  game.photo=on;
  resetFishing();closeSheet();
  if(on)wakeCamera();
}
function takePhoto(location=ports[currentZone()].name) {
  saveImage(canvas,location);
}
function optionFlip(id) {
  const prop=['sound','music','relax','motion','aurora','dragon'][id];
  p[prop]=!p[prop];
  if(prop==='dragon'&&p.night)rebuildScene();
  if(p.sound)audio.unlock();
  else audio.adjust(true);
  save();optionsScreen();updateHud();
}

function interact(name,id) {
  switch(name) {
    case 'sailHome':if(resting())sailHome();break;
    case 'setInk':setInk(id);break;
    case 'snapScene':snapScene();break;
    case 'ribbon':raceRibbon(id);break;
    case 'course':case 'nearPort':case 'gale':case 'chaseWake':case 'pump':
      if(game.mode!=='passage')sailHome();
      expedition?.button(name,id);break;
    case 'quay':quay();break;
    case 'lamp':toggleLamp();break;
    case 'bait':navigate('bait');break;
    case 'landMail':landErrand();break;
    case 'hireShip':case 'takeFreight':case 'charterRun':tenderButton(name,id);break;
    case 'pickBuyer':case 'setCrates':tradeButton(name,id);break;
    case 'survey':markSurvey(id);break;
    case 'fitRig':installRig(id);break;
    case 'rest':case 'supply':case 'repair':case 'refit':case 'lightPort':case 'releaseFish':
    case 'cookSelect':case 'recipeFish':case 'cook':case 'collect':case 'showFish':case 'chum':
    case 'sellFish':case 'order':case 'loadShip':case 'dump':case 'unload':case 'patchHull':
    case 'installLight':case 'joinCup':portButton(name,id);break;
    case 'galleryHome':if(game.mode==='tank'){returnHome();navigate('aquarium');}break;
    case 'curator':case 'assignRoom':case 'selectRoom':case 'scape':case 'buyRoom':arrangeRoom(name,id);break;
    case 'view':menu.view=id;guideScreen();paper.scrollTop=0;break;
    case 'letter':
      if(game.cup||leg||game.stage!=='win')break;
      menu.page=Number(id>=12);menu.view=id;menu.name='guide';
      readPost(id);break;
    case 'post':readPost(id);break;
    case 'brine':if(id<0)navigate('letters');else wetPage(id);break;
    case 'askCat':speakToCat(id);break;
    case 'passPaper':passPaper(id);break;
    case 'printMail':printMail(id);break;
    case 'track':trackFish(id);break;
    case 'untrack':
      p.focus=0;p.aimMiss=0;save();updateHud();guideScreen();break;
    case 'section':
      menu.page=id;paper.scrollTop=0;showMenu(menu.name);break;
    case 'phase':
      restAt(20,moonDate(id));break;
    case 'lighting':
      if(!!id!==p.lit)toggleLamp();
      moonBook();paint(0);break;
    case 'use':
      if(id&&!p.stock[id])return;
      p.bait=id;save();closeSheet();notice('已装配 '+baits[id].name);break;
    case 'buy':{
      if(!portAction())return;
      const item=baits[id];
      if(!item||p.coins<item.price||id===0)return;
      p.coins-=item.price;p.stock[id]++;p.bait=id;
      save();workshop();audio.play('buy');updateHud();notice(item.name+' +1 · 已装配到群岛钓竿');break;
    }
    case 'upgrade':{
      if(!portAction())return;
      const price=gearPrice(id);
      if(!price||price>p.coins)return;
      p.coins-=price;p.gear[id]++;save();workshop();audio.play('buy');updateHud();
      notice(toolshed[id].name+' 已升至 '+p.gear[id]+' 级');break;
    }
    case 'claim':
      claimGift(id);audio.play('buy');updateHud();journal();break;
    case 'flip':optionFlip(id);break;
    case 'quality':
      p.quality=['auto','fine','lite'][id];viewScale=1;
      save();fit();optionsScreen();break;
    case 'close':closeSheet();break;
    case 'back':back();break;
    case 'wildbook':if(p.portfolio)navigate('wildbook');break;
    case 'downloadBook':{
      const poster=$('wildAlbum')?.querySelector('canvas');
      if(poster&&menu.name==='wildbook')saveImage(poster,menu.page?sightings[menu.page-1].name:'鲸海留影');
      break;
    }
    case 'pause':pausePanel();break;
    case 'abort':
      if(leg){endLeg(false,0,'本次航段已中断。');break;}
      if(game.cup){closeSheet();endCup();break;}
      if(game.mode==='fish'){p.chain=0;save();resetFishing();closeSheet();break;}
      returnHome();break;
    case 'photo':photo(true);break;
    case 'leavePhoto':photo(false);break;
    case 'takePhoto':takePhoto();break;
    case 'fullscreen':
      if(document.fullscreenElement)document.exitFullscreen().then(optionsScreen);
      else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(optionsScreen).catch(()=>notice('浏览器限制了全屏显示'));
      else notice('此浏览器使用系统全屏');
      break;
    case 'export':exportSave();break;
    case 'import':$('importSave').click();break;
    case 'applySave':
      if(menu.importData) {
        p=menu.importData;viewScale=1;lastDiscovery=-1;save();resetFishing();
        closeSheet();sailHome();fit();
        notice('进度已恢复');
      }
      break;
    case 'resume':case 'charm':case 'leg':case 'enterLeg':case 'newRun':case 'giveUp':case 'forfeit':
      runInteract(name,id);break;
    default:activityButton(name,id);
  }
}
