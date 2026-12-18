// Drift positions are rolled by the in-world date. Their IDs sit after
// the 23 permanent landmarks; no timer or live JS object enters a save.
const driftKinds=[
  ['junk','猫邮商船','接信','接一封急信，带到码头换运费。海上不买卖。'],
  ['bottle','绿玻璃瓶','读信','瓶中藏着手绘海图，照着线索找沉船。'],
  ['wood','漂流木排','打捞','绳子还紧着，能拆下两块修船板。'],
  ['birds','白翅猎场','随鸟抛竿','海鸟围住了一群洄游鱼。钓上一尾后鸟群会散去。']
];
const errandNames=['一封沾着橘子香的信','磨坊的竹风车','压着一朵蓝萤花的谱子','星台的黄铜罗盘'];
function restoreDrift(raw){
  const task=raw.errand;
  return {driftDay:int(raw.driftDay),driftDone:int(raw.driftDone,65535),
    birds:int(raw.birds),bottles:int(raw.bottles),carried:int(raw.carried),
    errand:task&&Number.isInteger(task.to)&&tradingPorts[task.to]?{to:task.to,fee:int(task.fee,260),by:Number.isFinite(task.by)?clamp(task.by,0,1e10):0}:null};
}
function driftBeds(day){
  const random=seedRandom(317+Math.imul(day,81737)),beds=[];
  const fixed=[...grounds,...caches,...tideLocks,animalHome,...tradingPorts.map(q=>({x:q.dock[0],z:q.dock[1]}))];
  const boxes=[[-119,122,-109,-9],[-237,215,53,235],[-233,227,300,462],[-177,188,544,626]];
  for(let i=0;i<16;i++){
    const reach=floor(i/4),k=i%4;
    const [left,right,lo,hi]=boxes[reach];
    // Test the whole swept disk of the trader and keep interaction ranges distinct.
    let spot=null,best=-Infinity;
    for(let j=0;j<185;j++){
      const x=lerp(left,right,random()),z=lerp(lo,hi,random());
      const q={x,z};
      let clear=Infinity;
      for(const o of waterEdge)clear=min(clear,seaDist(o,q)-o.r-(k?7:18));
      for(const o of fixed)clear=min(clear,seaDist(o,q)-(k?31:47));
      for(const o of beds)clear=min(clear,seaDist(o,q)-(k&&o.kind?30:46));
      for(const o of maelstroms)clear=min(clear,seaDist(o,q)-o.r-7);
      if(!reach)clear=min(clear,abs(x)-17,seaDist(q,{x:0,z:-41})-28);
      if(clear>best){spot=q;best=clear;}
      if(clear>=0&&(!reach?abs(x)<88&&z>-77:true))break;
    }
    const [type,name,verb,info]=driftKinds[k];
    beds.push({...spot,id:i,type,name,verb,info,kind:k,reach,angle:random()*TAU,day});
  }
  return beds;
}
let driftCache=null,driftTime=-1,mobileSites=[];
function encounters(){
  const day=localDay(),s=p.sea;
  if(driftCache?.[0].day!==day){
    driftCache=driftBeds(day);driftTime=-1;
  }
  if(driftTime!==s.clock){
    driftTime=s.clock;
    mobileSites=driftCache.map(q=>{
      const theta=q.angle+mod(s.clock,dayAtSea)*(!q.kind?.115:.26);
      const r=!q.kind?9:q.kind===3?2.5:1.1;
      return {...q,x:q.x+sin(theta)*r,z:q.z+cos(theta)*r,yaw:theta+PI/2};
    });
  }
  return mobileSites;
}
const driftSpent=q=>q?.kind!=null&&p.sea.driftDay===q.day&&runes(p.sea.driftDone,q.id);
function sailDate(){
  const s=p.sea,day=localDay();
  if(s.driftDay===day)return;
  s.driftDay=day;s.driftDone=0;driftTime=-1;
  if(s.target>=23&&s.target<39)s.target=s.cargo?s.cargo.to+4:needSeal();
}
function takeDrift(q){
  if(!q||q.day!==localDay()||driftSpent(q))return false;
  sailDate();
  p.sea.driftDone|=1<<q.id;
  if(p.sea.target===23+q.id)p.sea.target=p.sea.cargo?4+p.sea.cargo.to:needSeal();
  return true;
}
function sighting(type){
  return encounters().find(q=>q.type===type&&!driftSpent(q)&&seaDist(p.sea,q)<(q.kind?13:18));
}
function flockPicks(group){
  const q=sighting('birds');
  if(!q)return;
  const ids=[[2,4,6],[7,10,15],[9,14,18],[11,19,23]][q.reach];
  for(const id of ids)if(!sealedFish(id)&&!group.some(f=>f.id===id))group.push({id,n:-1});
}
function seaGift(q){
  if(!q||driftSpent(q)||q.day!==localDay())return;
  const s=p.sea;
  if(q.type==='wood'){
    if(s.timber>=12){notice('松木板已装满 · 船体受损可在物资里使用');return;}
    if(!takeDrift(q))return;
    const amount=min(2,12-s.timber);
    s.timber+=amount;save();audio.play('win');
    notice('拆开木排 · 松木板 +'+amount+'　共 '+s.timber+' 块');return;
  }
  if(q.type==='bottle'){
    if(!takeDrift(q))return;
    const score=i=>seaDist(q,caches[i])+Number(knownCache(i))*360+Number(runes(s.finds,i))*810;
    const id=arrayOf(8,i=>i).sort((a,b)=>score(a)-score(b))[0];
    s.bottles++;s.surveys|=1<<id;surveyAround(s);save();audio.play('rare');
    const c=caches[id];
    menu.name='drift';menu.history=[];
    panel('瓶中的航标',desc((id%2?'橘猫拿鱼骨蘸了墨。':'灰猫在纸上按了一串爪印。')+'顺着虚线，一处沉点在海图上浮现了。')+
      row('compass',c.name,c.story,'')+actions(command('course',14+id,'追踪气泡','confirm'),command('close',0,'收好海图')),'narrow');return;
  }
  if(q.type!=='junk')return;
  menu.name='drift';menu.history=[];
  const task=s.errand||offerMail(q),to=task.to;
  const ready=!!s.errand;
  const message=ready?'还带着那封急信吧？再晚我们也等你。':'甲板上的花猫叼起邮袋。今天迎着风跑，我的胡子都吹歪了。能捎一件吗？';
  panel('巡游商船 · 木棉号',desc(message)+row('letter',errandNames[to],tradingPorts[to].name+'　·　靠港交给收件人<br>'+errandPay(task),'')+
    desc('在码头领船费。抵达前若用港灯或引航船，也能送达，但没有快递奖金。')+
    actions(ready?command('course',4+to,'去送信','confirm'):command('takeMail',q.id,'接信并领航','confirm'),command('close',0,'继续航行')),'narrow');
}
function offerMail(q){
  const s=p.sea,ports=[0];
  if(s.open&1)ports.push(1,2);
  if(s.open&6)ports.push(3);
  const to=ports[mod(q.day+q.reach+1,ports.length)],d=seaDist(q,tradingPorts[to]);
  return {to,fee:min(210,42+round(.283*d)),by:s.clock+23+d*.101};
}
const errandPay=task=>task.by>=p.sea.clock?
  '运费 '+task.fee+' 金币 · '+Math.ceil(task.by-p.sea.clock)+' 秒内加 36 金':'运费 '+task.fee+' 金币';
function mailBarge(id){
  const s=p.sea,q=sighting('junk');
  if(!q||q.id!==id||s.errand||!takeDrift(q))return;
  s.errand=offerMail(q);save();audio.play('bell');closeSheet();expedition.select(4+s.errand.to);
  notice('已接邮袋 · 送到'+tradingPorts[s.errand.to].name);
}
function landErrand(){
  const s=p.sea,m=s.errand;
  if(!m||portHere()!==m.to)return;
  const pay=m.fee+(s.clock<=m.by?36:0);
  p.coins+=pay;s.carried++;s.errand=null;save();audio.play('buy');
  portScreen();$('feedback').textContent='邮袋签收 · 船费 +'+pay+' 金币';
}
function parcelRow(id){
  const m=p.sea.errand;
  if(!m)return '';
  return row('letter',errandNames[m.to],tradingPorts[m.to].name+'　·　'+errandPay(m),
    m.to===id?command('landMail',0,'交信','confirm small'):command('course',m.to+4,'去送信','ghost small'));
}
function showDrifts(c,v,cam){
  for(const q of encounters()){
    if(driftSpent(q)||seaDist(v,q)>98||!lineOfSight(cam,q.x,1,q.z))continue;
    const [x,y,d]=cam.screen(q.x,q.kind===0?7.94:q.kind===3?.12:1.01,q.z);
    if(d<=2||x<-50||x>W+50||y<0||y>H)continue;
    const t=v.time,s=min(W,H)/d;
    if(q.type==='birds'){
      for(let j=0;j<7;j++){
        const a=j*.88+t*.76;
        const [bx,by,bz]=cam.screen(q.x+cos(a)*6,3.6+sin(t*2+j)*1.3+j%3,q.z+sin(a)*5);
        if(bz>1)gull(c,bx,by,clamp(.6*s,3,27),t*6+j,v.dusk>.4);
      }
      for(let j=0;j<14;j++){
        const f=mod(t*.76+j*.74,1);
        c.globalAlpha=.7*(1-f);
        oval(c,x+sin(7*j)*s*3,y+cos(j)*s*.77,s*f*1.42,s*f*.41,null,'#e8ffef',1.6*pixels);
      }
      c.globalAlpha=1;
    }else{
      const color=q.kind===2?'#ffcf77':'#83fff4';
      const r=clamp(s*1.59,6,54);
      glow(c,x,y,r,color,.51);sparkle(c,x,y-2,.33*r,color,t*.5);
    }
  }
}
function driftModels(place,v,pass,a){
  if(v.festival)return;
  const t=v.time;
  for(const q of encounters()){
    const d=seaDist(v,q);
    if((q.kind!==0&&driftSpent(q))||d>(q.type==='junk'?175:115))continue;
    if(q.type==='birds'){
      if(pass!==0||v.lens)continue;
      for(let j=0;j<15;j++){
        const u=t*(.86+.008*j)+j*5.23,r=2.6+1.55*sin(t+j);
        const f=t*3.27+j*2.12;
        place(a.fry,5,q.x+r*cos(u),.09+.74*sin(f),q.z+r*sin(u),-u,.2*sin(f),-.86*cos(f),1.24);
      }
    }else if(q.type==='junk'){
      place(a.junk,0,q.x,.07+.124*sin(t*1.73),q.z,q.yaw,.04*sin(t),.036*sin(t*.84),1);
    }else if(pass!==2)place(a[q.type],0,q.x,.159+.094*sin(t*2+q.id),q.z,q.yaw,.27*sin(t),.16*sin(.66*t),q.kind===2?1.46:2.12);
  }
}
