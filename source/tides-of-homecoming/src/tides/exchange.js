// Each product has a producing port, a wholesale index at each port,
// a preferred weather shock and a clock phase. To trade we must actually sail.
const goodsBook=[
  ['橘子酒',50,[.72,2.18,1.56,1.79],2],
  ['新磨麦粉',75,[1.62,.72,2.04,1.72],4],
  ['青瓷茶盏',101,[1.95,1.5,.82,2.18],1],
  ['星石原矿',158,[2.21,1.75,1.4,.79],3],
  ['霞绢灯纱',176,[.81,1.4,1.93,1.61],1],
  ['风磨桐油',215,[1.85,.8,1.49,1.97],4],
  ['萤川夜珠',268,[1.49,2.03,.85,1.69],0],
  ['北辰星镜',342,[1.94,1.5,1.77,.87],2]
];
const portShort=['红帆','千穗','月下','星湾'];
const legacyPort=[1,2,0,0],legacyBids=[35,75,90,140];
function restoreTrade(raw){
  const x=raw.cargo,s=raw.tender,valid=x&&Number.isInteger(x.origin)&&tradingPorts[x.origin];
  const cargo=valid?{
    origin:x.origin,
    item:Number.isInteger(x.item)&&goodsBook[x.item]&&x.item%4===x.origin?x.item:x.origin,
    to:Number.isInteger(x.to)&&tradingPorts[x.to]&&x.to!==x.origin?x.to:legacyPort[x.origin],
    paid:int(x.paid,9000)||legacyBids[x.origin],qty:int(x.qty,3)||1,
    time:Number.isFinite(x.time)?clamp(x.time,0,1500):0,hits:int(x.hits,3)
  }:null;
  const clock=Number.isFinite(raw.clock)?clamp(raw.clock,0,1e10):0;
  return {cargo,
    demand:arrayOf(32,i=>Number.isFinite(raw.demand?.[i])?clamp(raw.demand[i],0,clock+480):0),
    manifest:arrayOf(8,i=>int(raw.manifest?.[i])),tradeProfit:Number.isFinite(raw.tradeProfit)?round(clamp(raw.tradeProfit,-1e8,1e8)):0,
    lastSale:raw.lastSale&&Number.isInteger(raw.lastSale.item)&&goodsBook[raw.lastSale.item]?
      {item:raw.lastSale.item,to:int(raw.lastSale.to,3),qty:int(raw.lastSale.qty,3)||1,paid:int(raw.lastSale.paid,9000),received:int(raw.lastSale.received,15000)}:null,
    tender:{owned:!!s?.owned,rest:Number.isFinite(s?.rest)?clamp(s.rest,0,360):0,
      item:int(s?.item,7),to:int(s?.to,3),runs:int(s?.runs,3),bank:int(s?.bank,4500),count:int(s?.count)},
    charter:1|int(raw.charter,7),theme:runes(1|int(raw.charter,7),int(raw.theme,2))?int(raw.theme,2):0};
}
function bid(item,port,t=p.sea.clock){
  const [,base,rates,preferred]=goodsBook[item],day=floor(t/dayAtSea),band=floor(t/60);
  const sky=skyAt(tradingPorts[port],t);
  const weather=preferred===sky?1.21:sky===4?1.09:sky===3?.95:1;
  const fair=port===day%4?(item<2?1.205:1.12):1;
  const change=1+.133*sin(band*1.34+port*2.41+item*.87)+.085*cos(band*.573-port+item*2);
  const excess=clamp((p.sea.demand[port*8+item]-t)/360,0,1);
  return max(6,round(base*rates[port]*change*weather*fair*(1-.34*excess)));
}
function ask(item,port=item%4){
  const seal=runes(p.sea.festivals,port)?.94:1;
  return Math.ceil(bid(item,port)*1.065*seal);
}
function driftPrice(item,port){
  const now=bid(item,port),previous=bid(item,port,p.sea.clock-60);
  const d=now-previous;
  return '<span class="ticker '+(d>0?'up':d<0?'down':'')+'">'+now+'<small>'+(d>0?'▲':d<0?'▼':'—')+'</small></span>';
}
function shippingTime(c){
  return round(22+seaDist(tradingPorts[c.origin],tradingPorts[c.to])*.09+(townHas(7)?14:0));
}
function saleValue(c,port=c.to){
  if(port===c.origin)return floor(c.paid*.5);
  const rush=c.to===port?clamp(1-c.time/shippingTime(c))*.25:0;
  return round(bid(c.item,port)*c.qty*(1+rush)*(1-.128*c.hits));
}
function cheapestRoute(item){
  const ids=[0,1,2,3].filter(k=>k!==item%4);
  ids.sort((a,b)=>bid(item,b)-bid(item,a));
  return ids;
}
const canExport=i=>i<4||runes(p.sea.open,i-4);
const maxCrates=()=>1+floor(upgrade(1)*.5);
function forecastPrice(port){
  const c=p.sea.cargo;
  if(c&&port!==c.origin)return goodsBook[c.item][0]+' · 可卖 '+saleValue(c,port)+' 金';
  const good=canExport(port+4)?port+4:port;
  return '收购 '+goodsBook[good][0]+' '+driftPrice(good,port);
}
function rateSheet(){
  const head=portShort.map((s,i)=>'<b>'+s+(festivalPort()===i?'★':'')+'</b>').join('');
  const body=goodsBook.map(([title],i)=>{
    const values=tradingPorts.map((q,n)=>'<span class="'+(n===i%4?'sourceBid':'')+'">'+driftPrice(i,n)+'</span>').join('');
    return '<span class="tradeName">'+title+(canExport(i)?'':' · 锁')+'</span>'+values;
  }).join('');
  return '<div class="tapeGrid"><b>收购价</b>'+head+body+'</div>'+
    desc('每两小时换牌，箭头与上期比较。★ 为今日祭典，金底是产港。天气、祭典与近期到货量都会改变价格。');
}
function freightSlip(here){
  const s=p.sea,c=s.cargo;
  if(c){
    const left=Math.ceil(shippingTime(c)-c.time),label=left>0?'快运剩 '+left+' 秒':'常规货运';
    const desc0=goodsBook[c.item][0]+' ×'+c.qty+' → '+tradingPorts[c.to].name;
    const at=here>=0&&here!==c.origin;
    const sell=saleValue(c,at?here:c.to);
    return row('pack',desc0,label+' · 成本 '+c.paid+' · 货损 '+c.hits+' / 3<br>目的港当前估值 '+saleValue(c)+' 金币',
      at?command('unload',here,'交货 '+cash(sell),'confirm small'):command('course',4+c.to,'追踪','ghost small'))+
      (here<0?'':actions(command('dump',0,'卸货止损 · 退 '+floor(c.paid*.5)+' 金币','ghost small'),
        at&&here!==c.to?command('course',4+c.to,'继续跑快运','confirm small'):''))+
      (at&&here!==c.to?desc('这是中途港。在这里出售不含快运加价，按此港收购价结算。'):'');
  }
  if(here<0)return '';
  return [here,here+4].map(item=>{
    const title=goodsBook[item][0];
    if(!canExport(item))return row('lock',title,'修通'+tideLocks[here].name+'，恢复这条货线。',command('course',here,'去水闸','ghost small'));
    const routes=cheapestRoute(item),to=menu.tradeTarget?.[item]??routes[0],qty=clamp(menu.tradeQty||1,1,maxCrates());
    const cost=ask(item)*qty,quote=bid(item,to)*qty;
    const run=shippingTime({origin:here,to});
    const destination=routes.map(id=>command('pickBuyer',item*4+id,portShort[id]+' '+driftPrice(item,id),to===id?'confirm small':'ghost small')).join('');
    return '<div class="offer">'+row('pack',title+' ×'+qty,'单价 '+ask(item)+'　·　'+run+' 秒快运<br>预计毛利 '+(quote-cost)+' 金币，快运另计',
      command('loadShip',item,'进货 '+cash(cost),'confirm small',p.coins<cost))+
      '<div class="buyers">'+destination+'</div></div>';
  }).join('')+(maxCrates()>1?actions(...arrayOf(maxCrates(),i=>command('setCrates',i+1,(i+1)+' 箱',menu.tradeQty===i+1?'confirm small':'ghost small'))):'');
}
function saleNote(){
  const q=p.sea.lastSale;
  return !q?'':desc('上批 · '+goodsBook[q.item][0]+' ×'+q.qty+' 送抵'+tradingPorts[q.to].name+'，'+(q.received>=q.paid?'净赚 ':'亏损 ')+abs(q.received-q.paid)+' 金币。');
}
function marketScreen(){
  if(!portAction())return;
  const id=portHere(),s=p.sea,receipt0=moneyBar(tradingPorts[id].name+'　·　'+localTime()+' '+skyNames[skyAt(tradingPorts[id])]);
  const page=menu.page===1?rateSheet()+saleNote():menu.page===2?tenderScreen():
    freightSlip(id)+desc(s.cargo?'航行靠港后交货，碰礁会折价。':'先点选目的港，再进货。价随行程浮动，越早送到指定港，快运加价越高。')+saleNote();
  panel('港口交易所',receipt0+tabs(['装卸','四港行情','副船委托'],menu.page,'section')+page+feedback+
    actions(show('hold','卖鱼与急单'),show('port','港区')));
}
function marketBoard(){
  panel('四港行情',moneyBar(localTime()+' · '+tideWord())+rateSheet()+saleNote()+actions(
    ...tradingPorts.map((q,i)=>command('course',4+i,q.name,'ghost small'))));
}
function tradeButton(name,id){
  const s=p.sea,here=portHere(),c=s.cargo;
  if(here<0||menu.name!=='market')return;
  if(name==='pickBuyer'){
    const item=floor(id/4),to=id%4;
    if(goodsBook[item]&&to!==here&&tradingPorts[to]&&item%4===here){menu.tradeTarget[item]=to;marketScreen();}
    return;
  }
  if(name==='setCrates'){menu.tradeQty=clamp(id,1,maxCrates());marketScreen();return;}
  if(name==='loadShip'&&!c&&goodsBook[id]&&id%4===here&&canExport(id)){
    const qty=clamp(menu.tradeQty||1,1,maxCrates()),to=menu.tradeTarget?.[id]??cheapestRoute(id)[0];
    const paid=ask(id)*qty;
    if(!tradingPorts[to]||to===here||p.coins<paid)return;
    p.coins-=paid;s.cargo={item:id,origin:here,qty,paid,to,hits:0,time:0};
    if(game.mode!=='passage')sailHome();
    expedition.select(4+to);save();
    audio.play('buy');notice(goodsBook[id][0]+'已上船 · 送往'+tradingPorts[to].name);
  }else if(name==='dump'&&c){
    p.coins+=floor(c.paid*.5);s.cargo=null;s.target=needSeal();
    receipt('已回收一半本钱',marketScreen);
  }else if(name==='unload'&&c&&here!==c.origin&&here===id){
    const fee=saleValue(c,here),profit=fee-c.paid;
    if(c.to===here&&c.time<=shippingTime(c))p.express++;
    s.demand[here*8+c.item]=s.clock+180+c.qty*60;
    s.manifest[c.item]+=c.qty;s.tradeProfit+=profit;
    s.lastSale={item:c.item,to:here,qty:c.qty,paid:c.paid,received:fee};
    s.cargo=null;s.post++;p.coins+=fee;s.target=needSeal();
    receipt('交货到账 '+fee+'，'+(profit>=0?'净赚 ':'亏损 ')+abs(profit)+' 金币',marketScreen);
  }
}
// Contract time advances during play only. Resting cannot mint ticket or
// charter income, nor can duplicate clicks collect a second payment.
const tenderPrice=2180;
function charterCost(item){return 29+ask(item);}
function tenderScreen(){
  const f=p.sea.tender;
  if(!f.owned)return row('sail','雇用「小满号」','买下商船后，每次预付进货与水手费用，可让它代跑三趟。',command('hireShip',0,cash(tenderPrice),'confirm small',p.coins<tenderPrice))+
    desc('普通游玩时间推进委托，休息不计。回到任意港领取货款。');
  const home=row('sail','小满号 · 已跑 '+f.count+' 趟',f.runs?'运送'+goodsBook[f.item][0]+'至'+tradingPorts[f.to].name+'<br>下一趟 '+Math.ceil(f.rest)+' 秒 · 还剩 '+f.runs+' 趟':'水手在甲板上等候新委托。',
    command('takeFreight',0,'结清 '+cash(f.bank),'confirm small',!f.bank));
  if(f.runs)return home;
  const jobs=goodsBook.map(([label],item)=>{
    if(!canExport(item))return '';
    const origin=item%4;
    if(!runes(p.sea.visits,origin))return '';
    const to=cheapestRoute(item).find(i=>runes(p.sea.visits,i));
    if(to===undefined)return '';
    const cost=charterCost(item);
    return row('pack',label+' → '+tradingPorts[to].name,'产港 '+tradingPorts[origin].name+' · 每趟预付 '+cost+'<br>按抵达时行情结算 · 现价 '+bid(item,to),
      command('charterRun',item,'三趟 '+cash(3*cost),'ghost small',p.coins<3*cost||!!f.bank));
  }).join('');
  return home+(jobs||desc('小满号只来往于你停靠过的港口。去另一座码头看看吧。'))+desc('每趟费用含 29 金币水手费。副船独立航行，每 150 秒靠港一次。上一份委托须先结清。');
}
function tenderButton(name,item){
  if(!portAction()||menu.name!=='market'||menu.page!==2)return;
  const s=p.sea,f=s.tender;
  if(name==='hireShip'&&!f.owned&&p.coins>=tenderPrice){
    f.owned=true;p.coins-=tenderPrice;
    receipt('小满号加入船队',marketScreen);
  }else if(f.owned&&name==='takeFreight'&&f.bank>0){
    const amount=f.bank;f.bank=0;p.coins+=amount;
    receipt('收回货款 '+amount,marketScreen);
  }else if(f.owned&&!f.runs&&!f.bank&&name==='charterRun'&&goodsBook[item]&&canExport(item)&&runes(s.visits,item%4)){
    const cost=3*charterCost(item),to=cheapestRoute(item).find(i=>runes(s.visits,i));
    if(to===undefined||p.coins<cost)return;
    p.coins-=cost;
    Object.assign(f,{item,to,runs:3,rest:150});
    receipt('小满号出发了',marketScreen);
  }
}
function tenderTick(dt){
  const f=p.sea.tender;
  if(!f.owned||f.runs<=0)return;
  f.rest-=dt;
  if(f.rest<=0){
    f.bank+=bid(f.item,f.to);f.count++;
    f.runs--;f.rest=f.runs?150:0;
    if(!f.runs&&game.mode==='passage')notice('小满号回港 · 可到交易所领取货款');
    save();
  }
}
