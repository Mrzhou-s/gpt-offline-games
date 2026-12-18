// Every facility is reached from a physical mooring. At sea, the same
// inventory becomes a read-only manifest with a few portable actions.
function portAction(){
  const id=portHere();
  if(id<0){notice('靠近港口浮标后才能整备');return false;}
  return true;
}
function seaMenu(){
  const id=portHere();
  const here=id>=0;
  const dock=here?tradingPorts[id].name:seaRegion(p.sea);
  const track=p.sea.target;
  const site=seaSites()[track];
  const options=here?show('port','靠港 · '+dock,'confirm'):command('nearPort',0,'领航至最近港口','confirm');
  panel('归潮航记',moneyBar(dock+'　·　'+localTime())+
    '<div class="cabinLog">'+
    row('compass',site.name,'水闸 '+lockCount()+' / 4　·　回响 '+echoCount()+' / 3',show('seaMap','海图'))+
    row('pack','活水舱 '+p.sea.hold.length+' / '+holdSize(),'船体耐久 '+Math.ceil(p.sea.hull)+'%　·　'+baits[p.bait].name,show('hold','随船物资'))+
    row('duet','归潮合奏','在'+tunePlaces.join('、')+'奏响对应乐章。',command('intro',7,'选曲'))+
    parcelRow(-1)+runRow()+'</div>'+
    actions(options,show('seaBook','航海日志'),show('guide','鱼谱'),show('tasks','手记'))+
    actions(show('studio','航海画境'),show('letters',letterCaption()),show('seaHelp','玩法指南'),show('settings','偏好与存档'),command('recover',0,'呼叫引航船')));
}
function portScreen(){
  const id=portHere();
  if(id<0)return seaMenu();
  const harbor=tradingPorts[id],s=p.sea;
  const home=id===0;
  const dockName=home?'红帆港 · 归潮岛':harbor.name;
  const feasting=festivalPort()===id;
  const launched=s.entered===localDay()+1;
  const stage=feasting?row('cup','今日海钓祭典',launched?'今日已参赛':'90 秒达到 550 分可收藏本港庆典旗。满舱鱼获放流，照常计分。',command('joinCup',id,launched?'已参赛':'报名 '+cash(entryCost),'confirm small',launched||p.coins<entryCost)):'';
  const destination=home?
    actions(command('intro',5,'建设归潮岛'),show('aquarium','浮光水族馆')):
    actions(command('course',4,'返回母港航线'),show('seaMap','群岛海图'));
  const challenge=id===1?row('wind','季风峡湾','实航竞速 · 39 秒穿越 10 道风门，船速达到 12 米/秒后对准门心可额外蓄风'+(s.galeBest?' · 最快 '+(s.galeBest/100).toFixed(2)+' 秒':''),command('gale',0,s.cargo?'先交货':'参加','ghost small',!!s.cargo)):
    home&&!p.run?row('whale','追鲸远征','打捞海图残片 '+bits(s.fragments)+' / 8',s.fragments===255||p.run?show('run',p.run?'继续':'启程','confirm small'):show('seaBook','查看日志','ghost small')):'';
  const landing=home||id===2?command('quay',id,(shoreNight()?'夜钓':'岸钓')+' · 栈桥','ghost'):'';
  const lighting=runes(s.buoys,id)?'港灯长明':'港灯未点亮';
  panel(dockName,moneyBar('第 '+(localDay()+1)+' 日　'+localTime()+'　'+lighting)+
    '<div class="portView">'+cardScenery(id)+'<div class="portWord">'+dailyWord(id)+'</div></div>'+
    actions(show('hold','活水舱 '+s.hold.length+'/'+holdSize(),'confirm'),show('market','交易所'),show('seaStore','船坞'),show('kitchen','酒馆'))+
    actions(landing,show('workshop','渔具铺'),command('intro',7,'合奏'),show('inn','休息'))+
    destination+runRow()+portInbox(id)+parcelRow(id)+stage+challenge+(id===1?raceChallenge(true):'')+waterRequest(id)+actions(command('close',0,'离港','confirm'),show('seaBook','航海日志'),show('settings','设置'))+feedback);
}
function cardScenery(id){
  return '<img src="'+cardImage('map'+[0,1,3,2][id])+'" alt="">';
}
function innScreen(){
  if(!portAction())return;
  panel('港口小憩',desc('第 '+(localDay()+1)+' 日　'+localTime()+'　·　'+Lantern.night(p.day).name)+
    (moonQuay()?desc('月轮浑仪映着长夜，白昼抵达也可在栈桥夜钓。'):'')+
    desc('休息会推进时间。活鱼鲜度、料理和快运时限也会变化。')+
    actions(command('rest',7,'清晨 07:00'),command('rest',16,'傍晚 16:00'),command('rest',20,'夜晚 20:00'))+
    actions(show('calendar','萤川灯历'),command('close',0,'返回','confirm')));
}
function holdScreen(){
  const s=p.sea,id=portHere(),dock=id>=0;
  const tasks=dock&&s.orders[id]!==localDay()+1;
  const header=moneyBar('活水舱 '+s.hold.length+' / '+holdSize()+'　·　'+localTime());
  const cap=tasks?desc('今日急单 · '+orderName(id)+'，鲜度至少 45%。'):dock?'':desc('靠港后可卖鱼、交急单、做料理。红帆港可送展。');
  const fish=s.hold.map((it,i)=>{
    const f=species[it.id],quality=round(freshness(it)*100);
    const quote=dock?fishValue(it,id):0,bonus=dock?orderBonus(it,id):0;
    const options=[command('releaseFish',i,'放流','ghost small')];
    if(dock){
      options.push(command('sellFish',i,'卖出 '+cash(quote),'ghost small'));
      if(bonus)options.push(command('order',i,'急单 '+cash(quote+bonus),'confirm small'));
      options.push(command('cookSelect',i,'料理','ghost small'));
      if(id===0)options.push(command('showFish',i,s.exhibits[it.id]?'已展出':'送展','confirm small',!!s.exhibits[it.id]));
    }
    return '<div class="liveRow"><div class="fishInfo"><img alt="" src="'+portraitURL(it.id)+'"><div><b>'+f.name+(it.glint?' ★':'')+'</b><span>'+it.len.toFixed(1)+' cm　·　鲜度 '+quality+'%</span></div></div>'+actions(...options)+'</div>';
  }).join('');
  const stores=provisions.map(([title,key,price,description],i)=>{
    const amount=[s.meal,s.timber,s.chum][i];
    const btn=i===0?'':command(i===1?'patchHull':'chum',0,i===1?'修补':s.baited?'收起':'打窝','ghost small',!amount||(i===1&&s.hull>=100));
    return row(key,title+' × '+amount,description,btn);
  }).join('');
  const effects=recipes.map(([name],i)=>hasMeal(i)?name+' '+Math.ceil(s.buffs[i]-s.clock)+' 秒':'').filter(Boolean).join(' · ');
  const links=dock?actions(show('market','港口行情'),show('seaStore','船坞'),show('kitchen','酒馆'),id===0?show('aquarium','水族馆'):show('port','港区')):actions(command('nearPort',0,'标记最近港口','confirm'));
  panel('随船物资',header+cap+(!dock?freightSlip(-1):'')+(fish||desc('抛竿钓到的鱼会在这里等你。'))+
    links+'<h3 class="partsHead">耐久 '+Math.ceil(s.hull)+'%　·　'+baits[p.bait].name+'</h3>'+
    (effects?desc(effects):'')+actions(show('bait','鱼饵与钓具'),command('close',0,'继续','confirm'))+stores+feedback);
}
function kitchenScreen(){
  if(!portAction())return;
  const s=p.sea,selected=s.hold[menu.view]?menu.view:0;
  const options=s.hold.map((it,i)=>command('recipeFish',i,species[it.id].name+' '+it.len+' cm',i===selected?'confirm small':'ghost small')).join('');
  const body=recipes.map(([name,key,description,cost],i)=>{
    const buff=hasMeal(i)?' · 还剩 '+Math.ceil(s.buffs[i]-s.clock)+' 秒':'';
    const locked=i>1&&!townHas(9);
    return row(key,name,description+buff,command('cook',i,locked?'建酒馆解锁':'烹饪 '+cash(cost),'confirm small',locked||!s.hold[selected]||p.coins<cost));
  }).join('');
  menu.view=selected;
  panel('港口酒馆',moneyBar('一尾鱼做一份料理')+desc('选择食材。每份料理持续 3 分钟，稀有食材可额外延长。')+(options?actions(options):desc('还没有食材，先去钓一条鱼吧。'))+body+feedback);
}
function repairBill(){
  // Wear accrues continuously, but quote only whole missing points shown by both gauges.
  const hullLoss=100-Math.ceil(p.sea.hull),sailLoss=100-Math.ceil(p.sea.sailHealth);
  return Math.ceil((118*hullLoss+53*sailLoss)/100);
}
function shipReadout(i,lv){
  const text=[(13.2+2.16*lv).toFixed(1)+' 米/秒','减伤 '+15*lv+'% · 载货 '+maxCrates()+' 箱',
    holdSize()+' 尾 · 保鲜 '+freshSpan()+' 秒','视野 +'+lv*8+' 米 · 咬钩 +'+12*lv+' 毫秒',
    '收线 +'+(lv*5.2).toFixed(1)+'% · 缓冲 +'+lv*24+' 毫秒'][i];
  return '<span class="shipGauge" aria-label="等级 '+lv+'">'+arrayOf(4,k=>k<lv?'<b></b>':'<i></i>').join('')+'</span> '+text;
}
function seaStore(){
  const id=portHere(),s=p.sea;
  if(id<0)return holdScreen();
  const price=repairBill();
  const repair=row('heart','船体 '+Math.ceil(s.hull)+'%　帆 '+Math.ceil(s.sailHealth)+'%','空载撞礁也会受损。帆布磨损会减慢航速，母港建风车可以减缓磨损。',
    command('repair',0,price?'修复 '+cash(price):'状态良好','confirm small',price<=0||p.coins<price));
  const fittings=hullParts.map(([name,key,description,prices],i)=>{
    const lv=upgrade(i),ask=prices[lv],need=lv<4?max(0,lv-1):0;
    return row(key,name+'　'+lv+' / 4',description+'<br>'+shipReadout(i,lv)+(need?' · 船图 ×'+need:''),command('refit',i,ask?cash(ask):'满级','confirm small',!ask||p.coins<ask||need>s.blueprints));
  }).join('');
  const mast=row('stars','星灯桅','夜间点亮船顶，海图标出全部沉点。',s.lamp?'已装配':command('installLight',0,cash(mastCost),'confirm small',p.coins<mastCost));
  const light=row('lantern',tradingPorts[id].name+' · 港灯','解锁靠港传送并标出附近两处沉宝。',runes(s.buoys,id)?'长明':command('lightPort',id,cash(lightCost),'confirm small',p.coins<lightCost));
  const supply=provisions.map(([name,key,amt,info],i)=>{
    const count=[s.meal,s.timber,s.chum][i];
    return row(key,name+'　× '+count,info,command('supply',i,cash(amt),'ghost small',count>=(i===0?9:12)||p.coins<amt));
  }).join('');
  panel('船坞',moneyBar(tradingPorts[id].name+'　·　船图残片 '+s.blueprints)+repair+light+mast+ribbonOptions()+
    '<h3 class="partsHead">随船补给</h3>'+supply+
    '<h3 class="partsHead">船体改装</h3>'+fittings+chartShop()+feedback+actions(show('port','港区'),command('close',0,'离港','confirm')));
}
function receipt(text,screen){
  save();
  audio.play('buy');
  if(screen)screen();
  updateHud();
  if($('feedback')&&sheet.open)$('feedback').textContent=text;
  else notice(text);
}
function portButton(name,id){
  const s=p.sea,here=portHere();
  if(name==='releaseFish'){
    const msg=releaseCatch(id);
    if(msg)receipt(msg,holdScreen);
    return;
  }
  if(name==='patchHull'&&s.timber&&s.hull<100){
    s.hull=min(100,s.hull+22);s.timber--;
    receipt('船板已装好 · 耐久 '+Math.ceil(s.hull)+'%',holdScreen);return;
  }
  if(name==='chum'&&s.chum){
    s.baited=!s.baited;
    receipt(s.baited?'下一次抛竿会消耗一份窝料':'已收回窝料',holdScreen);return;
  }
  if(!portAction())return;
  const item=s.hold[id];
  if(name==='rest')return restAt(id);
  if(name==='cookSelect'||name==='recipeFish'){
    if(name==='cookSelect')navigate('kitchen');
    menu.view=id;kitchenScreen();return;
  }
  if(name==='cook'&&recipes[id]&&s.hold[menu.view]){
    const [title,key,info,amt]=recipes[id];
    if(p.coins<amt||id>1&&!townHas(9))return;
    const fish=s.hold.splice(menu.view,1)[0];
    p.coins-=amt;s.buffs[id]=min(s.clock+480,max(s.clock,s.buffs[id])+180+species[fish.id].tier*45);
    receipt(title+'出锅 · '+info,kitchenScreen);return;
  }
  if(name==='collect'&&here===0&&s.tickets){
    const amount=s.tickets;
    p.coins+=amount;s.tickets=0;
    receipt('门票收入 +'+amount,aquariumScreen);return;
  }
  if(name==='showFish'&&here===0&&item&&!s.exhibits[item.id]){
    s.hold.splice(id,1);s.exhibits[item.id]=selectedTank()+1;
    navigate('aquarium');receipt(species[item.id].name+'已入住水族馆');return;
  }
  if((name==='sellFish'||name==='order')&&item){
    const bonus=name==='order'?orderBonus(item,here):0;
    if(name==='order'&&!bonus)return;
    if(bonus)s.orders[here]=localDay()+1;
    const value=fishValue(item,here)+bonus;
    p.coins+=value;
    s.hold.splice(id,1);
    receipt((bonus?'交付急单':'卖出'+species[item.id].name)+' · +'+value+' 金币',holdScreen);return;
  }
  if(name==='joinCup'&&here===festivalPort()&&s.entered!==localDay()+1&&p.coins>=entryCost){
    p.coins-=entryCost;s.entered=localDay()+1;save();quay(true);startCup();return;
  }
  if(name==='loadShip'||name==='dump'||name==='unload')return tradeButton(name,id);
  function purchase(amt,change,caption){
    if(amt<=0||amt>p.coins)return;
    p.coins-=amt;s.suppliesSpent+=amt;
    change();receipt(caption,seaStore);
  }
  if(name==='refit'&&hullParts[id]&&upgrade(id)<4){
    const needed=max(0,upgrade(id)-1);
    if(s.blueprints<needed)return;
    purchase(hullParts[id][3][upgrade(id)],()=>{s.blueprints-=needed;s.levels[id]++;},'已改装'+hullParts[id][0]);
  }else if(name==='installLight'&&!s.lamp){
    purchase(mastCost,()=>s.lamp=true,'星灯亮了 · 发现全部沉点');
  }else if(name==='repair'){
    purchase(repairBill(),()=>{s.hull=s.sailHealth=100;},'已完成整修');
  }else if(name==='supply'&&provisions[id]){
    const prop=['meal','timber','chum'][id];
    if(s[prop]<(id===0?9:12))purchase(provisions[id][2],()=>s[prop]++,provisions[id][0]+'已入舱');
  }else if(name==='lightPort'&&id===here&&!runes(s.buoys,id)){
    purchase(lightCost,()=>{s.buoys|=1<<id;surveyAround(s);},'港灯长明 · 海图已更新');
  }
}
function seaHelp(){
  panel('领航手册',desc('海峡的灯一盏盏熄灭，幼鲸和鲸群被困在了两边。修通四座水闸，在北边的鲸歌湾用回响把它们引回家。')+
    row('sail','掌舵','按住水面向前，手指移到两侧转向，松开减速。键盘用 W / S 前后，A / D 转向。空格乘风，C 切换俯瞰，滚轮调远近。','')+
    row('compass','读海图','点左下角或按 M 选目标。跟随罗盘金针和海面标记。E 与附近的水闸、港口和沉宝互动。按 Esc 暂停或退出当前操作。','')+
    row('puzzle','引灯归川','旋转水管连接金圈花灯即可通船。完美修复整张水路再得 75 金币，永久解锁该闸的借潮传送。东、西两线任选先后。','')+
    row('wind','风道与旋涡','风箭指去向。顺风鼓帆，顶风斜航抢风，穿过青色双箭头可加速。修好水闸，闸前的水会转向北流。撞礁会损货，空船也会受损。按 B 用松木板应急，靠港修船。卷入红色旋涡时乘风脱离。','')+
    row('hook','船头垂钓','按 F 船钓。瞄准鱼影前方，按住蓄力、金区松手。夜间先配对灯色。等浮漂猛沉再扬竿。深潜时松手泄力，跃水时下拖或按 S 压竿，横冲时反向扳竿。','')+
    row('fish','活水舱','鱼获有鲜度，靠港后可以卖鱼、交急单、做料理，或送到红帆港展出。放流可留下当地印记。想去栈桥垂钓，就在红帆港或月下町停船。','')+
    row('coin','海运与港建','比较四港行情，点选买家后装货。越快送到指定港越值钱，途中可在别港改卖。投资港灯可快速靠港并发现沉宝，运货时要靠自己航行。','')+
    row('letter','海上邂逅','追海鸟钓洄游鱼，捡起木排和绿瓶。猫商船捎来急信，靠港才能交付。每天换一批。沉船中的湿信笺要寄到两岸，再捎回明信片。','')+
    row('pearl','认准金环','看水面残骸和气泡，靠近后下潜。声呐能减缓急流、震晕水母。优先带回金环信箱，才能拿到海图残片。越贪心，返航越慢、耗氧越快。','')+
    row('stars','循星听潮','满月、季风浪或合奏后，在开阔海面追灵。收齐 14 颗星就有星路，22 颗可延长。驶近鲸蛟松帆听潮，再去钓稀有鱼，或借回声下潜。','')+
    row('camera','双境留影','点左上角的船徽或按 V。切换「霞帆」和「月纱」画境，保存此刻的海报。船的位置、时间和装备都不会改变。','')+
    row('whale','归航之歌','开启四座闸门。在指定海域奏成一首对应乐曲。取得至少三枚印记，需包含沉宝和放流两类。三重回响齐鸣，鲸群便会回家。','')+
    actions(command('close',0,'继续航行','confirm')));
}
function seaBook(){
  const sea=p.sea;
  const pages=tabs(['水道','渔获','沉宝','听潮'],menu.page,'section');
  let contents='';
  if(menu.page===0){
    contents=stagesOfWater.map((plan,i)=>{
      const open=runes(sea.open,i),done=runes(sea.perfect,i);
      const tip=done?'水路已全通 · 传送开放':open?'已通船 · 还能修复漏口':tideLocks[i].land+' · 引灯可开';
      return row(done?'lantern':open?'sun':'lock',plan.name,tip+(open?'<br>'+plan.story:''),command('course',i,'领航','ghost small'));
    }).join('');
    contents+=row('whale','小鲸的回响　'+echoCount()+' / 3',
      [echoState()[0]?'水路已通':'打开四道水闸',echoState()[1]?'乐章已唤醒':'在指定海域合奏',echoState()[2]?'潮印齐备':'放流和打捞各至少一次，共三印'].join(' · ')+
      '。三种回响集齐后，可在北境敲响归航钟。',command('course',22,'鲸歌湾','ghost small'));
    contents+=desc('完成海运 '+sea.post+' 次　·　洄游 '+sea.returns+' 次'+(sea.courseBest?'　·　逐鲸最佳 '+(sea.courseBest/100).toFixed(2)+' 秒':''));
  }else if(menu.page===1){
    contents=desc('船钓记录 '+sea.catchCount+' 尾，放流 '+sea.release+' 尾。各处鱼群随日光和灯影变换。')+
      grounds.map((q,i)=>row(q.night?'moon':'sun',q.name,
      q.ids.map((id,n)=>runes(sea.catchBook[i],n)?'<b>'+species[id].name+'</b>':species[id].name).join('　'),
      command('course',8+i,'找鱼','ghost small'))).join('')+
      actions(show('guide','全部图鉴'),command('course',4,'水族馆航线'));
  }else if(menu.page===3){
    contents=soundsBook();
  }else{
    contents=desc('点亮各港的浮标，或装上星灯桅，即可在海图定位沉宝。')+
      caches.map((q,i)=>{
        const found=runes(sea.finds,i),known=knownCache(i);
        return row(found?'pearl':'shell',known?q.name:'未测水域',found?'最多 '+sea.hauls[i]+'/3 箱　'+q.story:seaRegion(q)+'附近'+(known?' · 第 '+(mailBox(i)+1)+' 箱有信':''),
          known&&!found?command('course',14+i,'追踪','ghost small'):found?command('brine',i,runes(sea.replyDone,i)?'回信':'湿信','ghost small'):'');
      }).join('');
  }
  panel('航海日志',pages+runRow()+actions(show('letters',letterCaption()))+parcelRow(portHere())+contents);
}
function seaMap(){
  const sea=p.sea;
  const selection=menu.view>=0&&menu.view<seaSites().length&&!driftSpent(seaSites()[menu.view])?menu.view:sea.target;
  const site=seaSites()[selection];
  const locked=routeBlock(site);
  const gate=site.type==='lock',port=site.type==='port';
  const canJump=gate?runes(sea.perfect,site.id):port&&runes(sea.buoys,site.id);
  const mission=runStop();
  const prompt=selection===mission?'追鲸 · '+destinations[p.run.mark][1]+'，抵达后按 E 互动。':site.type==='song'?'松帆听潮，找到鲸蛟指引的海底宝藏':site.kind!=null?site.info:gate?(runes(sea.perfect,site.id)?'全通 · 可借潮抵达':runes(sea.open,site.id)?'已开启 · 修好漏口可传送':'花灯通水后开闸'):
    site.type==='shoal'?(site.night?'夜渔 · 观灯判口':'海钓 · 观察鱼影'):
    port?forecastPrice(site.id):
    site.type==='treasure'?(runes(sea.finds,site.id)?'沉宝已打捞':'靠近后打捞'):'集齐水脉、乐章、潮印三重回响';
  const jumps=sea.cargo?'正在运货':gate?'借潮直达':'港灯直达';
  const target=needSeal();
  panel('群岛海图',`<div class="chartGrid"><div class="coastPaper"><canvas id="oceanAtlas" width="936" height="1012" aria-label="海图，点击航标选定目的地"></canvas></div>
    <div class="chartSide">
      <div class="chartDetail"><span>${seaRegion(site)} · ${round(seaDist(sea,site))} 米 · ${skyNames[skyAt(site)]}</span>
      <h3>${site.name}</h3><p>${prompt}</p>
      ${locked>=0?'<p class="stopAt">先到 '+tideLocks[locked].name+' 开闸</p>':''}</div>
      ${actions(command('course',selection,'标记航线','confirm'),canJump?command('jump',selection,jumps,'ghost',!!sea.cargo):'')}
      <div class="quickPicks">${mission>=0?command('chartChoose',mission,'追鲸 · '+seaSites()[mission].name):''}${sea.errand?command('chartChoose',4+sea.errand.to,'送信 · '+tradingPorts[sea.errand.to].name):''}${command('chartChoose',target,'主线 · '+seaSites()[target].name)}
        ${sea.cargo?command('chartChoose',4+sea.cargo.to,'运货 · '+tradingPorts[sea.cargo.to].name):''}
        ${[1,2].filter(i=>i!==target).map(i=>command('chartChoose',i,tideLocks[i].name)).join('')}
        ${command('chartChoose',4,'红帆港')+command('chartChoose',8,'橘海浅滩')}</div>
      <p class="chartKey">已测 ${chartedPercent()}% · ${tideWord()}　风向${compassWord(weatherSample(sea).yaw)}<br>点航标选地点　青箭借风　<span>红涡减速</span></p>
      ${actions(show('forecast','风候簿','ghost small'),show('rates','四港行情','ghost small'))}
    </div></div>`,'wide');
  const el=$('oceanAtlas'),c=el.getContext('2d');
  c.scale(2,2);
  const aim=locked<0?site:seaSites()[locked];
  const path=expedition.plot(aim);
  const stamps=drawNautical(c,468,506,{path,time:0,target:selection});
  el.onclick=e=>{
    const r=el.getBoundingClientRect(),x=468*(e.clientX-r.left)/r.width,y=506*(e.clientY-r.top)/r.height;
    const choices=stamps.map(q=>({...q,d:Math.hypot(q.x-x,q.y-y)})).sort((a,b)=>a.d-b.d);
    if(choices[0].d<=26){menu.view=choices[0].i;seaMap();}
  };
}


