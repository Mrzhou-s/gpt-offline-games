// Thirty real playing seconds per local hour. Pausing a menu stops the clock.
const hourAtSea=30,dayAtSea=24*hourAtSea;
const lightCost=160,mastCost=780,entryCost=28;
const hullParts=[
  ['翼帆','sail','航速与蓄风', [125,410,970,1820]],
  ['船壳','heart','碰撞减伤，二、四级多运一箱',[160,470,980,1870]],
  ['活水舱','fish','载鱼量与保鲜时间',[145,440,910,1630]],
  ['寻鱼镜','target','水层、光环与声呐范围',[105,330,855,1490]],
  ['绞盘','reel','收线速度与张力缓冲',[190,540,1040,1970]]
];
const provisions=[
  ['风螺','wind',24,'风力不足时自动消耗一枚，立即乘风。'],
  ['松木板','pack',17,'在海上手动修补 22 点耐久。'],
  ['窝料','shell',19,'下一竿聚鱼，稀有鱼会追踪饵料。']
];
const recipes=[
  ['盐烤鱼','sail','巡航速度提高 18%',14],
  ['渔家浓汤','wind','逆风与涡流影响减半',18],
  ['金穗鱼饭','stars','更容易遇到稀有鱼',24],
  ['夜露鱼羹','moon','夜钓判定放宽',26]
];
const portFishRates=[
  [1,1.32,1.41,1.48],[1.3,.94,1.34,1.35],[1.44,1.38,1.2,.97],[1.34,1.46,1.14,1.32]
];
function bits(n){
  let count=0;
  for(;n;n&=n-1)count++;
  return count;
}
function restoreFleet(raw,legacyDay){
  const old=int(raw.parts,31);
  const active=Array.isArray(raw.levels);
  const levels=arrayOf(5,i=>active?int(raw.levels[i],4):Number(i!==2&&runes(old,[0,3,-1,1,2][i])));
  const number=(v,lo,hi,d=lo)=>Number.isFinite(v)?clamp(v,lo,hi):d;
  const clock=number(raw.clock,0,1e10,int(legacyDay,7)*dayAtSea+16*hourAtSea);
  const hold=[];
  if(Array.isArray(raw.hold)){
    for(const q of raw.hold){
      if(hold.length>=6+levels[2]*3)break;
      if(!q||!Number.isInteger(q.id)||!species[q.id])continue;
      const f=species[q.id];
      hold.push({id:q.id,len:number(q.len,f.min,f.max),at:number(q.at,0,clock,clock),
        port:int(q.port,3),glint:!!q.glint,perfect:!!q.perfect,price:int(q.price,600)||40});
    }
  }
  const tanks=int(raw.tanks,7)|1;
  const exhibits=arrayOf(24,i=>{
    const t=int(raw.exhibits?.[i],3);
    return t&&!runes(tanks,t-1)?1:t;
  });
  return {
    ...restoreRig(raw),levels,clock,hull:number(raw.hull,0,100,100),sailHealth:number(raw.sailHealth,0,100,100),
    hold,exhibits,showcase:runes(tanks,int(raw.showcase,2))?int(raw.showcase,2):0,tanks,curator:int(raw.curator,127),
    timber:raw.timber==null?2:int(raw.timber,12),chum:int(raw.chum,12),baited:!!raw.baited,
    meal:int(raw.meal,9),buffs:arrayOf(4,i=>number(raw.buffs?.[i],0,clock+480)),
    orders:arrayOf(4,i=>int(raw.orders?.[i])),tickets:int(raw.tickets,5000),visitorTime:number(raw.visitorTime,0,90),
    spiritUntil:number(raw.spiritUntil,0,clock+230),galeBest:int(raw.galeBest),
    pumpDay:arrayOf(4,i=>int(raw.pumpDay?.[i])),streamUntil:number(raw.streamUntil,0,clock+240),
    starLocks:arrayOf(4,i=>int(raw.starLocks?.[i],3)),turnLocks:arrayOf(4,i=>int(raw.turnLocks?.[i],99999)),helpLocks:int(raw.helpLocks,15),
    stamps:int(raw.stamps,15),tuned:int(raw.tuned,31),blueprints:int(raw.blueprints,999),
    letters:int(raw.letters,255),decor:int(raw.decor,65535),fragments:int(raw.fragments,255),
    lamp:!!raw.lamp||runes(old,4),festivals:int(raw.festivals,15),entered:int(raw.entered),
    lastLumber:Number.isFinite(raw.lastLumber)?clamp(raw.lastLumber,0,99999999):0,
    suppliesSpent:int(raw.suppliesSpent),workPaid:int(raw.workPaid)
  };
}
const upgrade=i=>p.sea.levels[i];
const townHas=i=>p.town.includes(i);
const homeGlint=()=>(townHas(5)?.025:0)+(p.bonds.length===6?.04:0);
const holdSize=()=>6+3*upgrade(2);
const isFull=()=>p.sea.hold.length>=holdSize();
const localDay=()=>floor(p.sea.clock/dayAtSea);
const localHour=()=>mod(p.sea.clock/hourAtSea,24);
const isEvening=()=>localHour()>=19||localHour()<6;
const moonQuay=()=>portHere()===2;
const shoreNight=()=>isEvening()||moonQuay();
const highTide=()=>cos(p.sea.clock/hourAtSea*PI/6);
const festivalPort=()=>localDay()%4;
const hasMeal=i=>p.sea.buffs[i]>p.sea.clock;
const exhibitCount=()=>p.sea.exhibits.filter(Boolean).length;
const freshSpan=()=>360+180*upgrade(2)+(townHas(8)?210:0);
const freshness=q=>clamp(1-(p.sea.clock-q.at)/freshSpan());
function localTime(){
  const n=floor(localHour()*60);
  return String(floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}
function advanceWorld(seconds,rest=false){
  const s=p.sea;
  s.clock+=seconds;
  p.day=localDay()%8;
  sailDate();
  if(s.cargo)s.cargo.time=min(1500,s.cargo.time+seconds);
  if(!rest){
    tenderTick(seconds);
    s.visitorTime+=seconds;
    if(s.visitorTime>=90){
      s.visitorTime-=90;
      s.tickets=min(5000,s.tickets+ticketYield());
    }
  }
  if(game.mode==='fish'&&!leg&&!game.cup&&resting()&&p.night!==shoreNight()){
    setShoreTime();
    notice(p.night?'入夜 · 看漂扬竿后按节奏收鱼':'日出 · 顺着波浪收线');
  }
}
function restAt(hour,day=localDay()){
  if(portHere()<0||game.cup||leg||!resting())return;
  let until=day*dayAtSea+hour*hourAtSea;
  if(until<=p.sea.clock)until+=dayAtSea;
  advanceWorld(until-p.sea.clock,true);
  if(game.mode==='fish')setShoreTime();
  save();closeSheet();
  notice('第 '+(localDay()+1)+' 日　'+localTime()+' · '+Lantern.night(p.day).name);
}
function setShoreTime(){
  p.night=shoreNight();
  p.zone=[0,1,0,2][portHere()]??0;
  resetFishing();rebuildScene();paint(0);updateHud();
}
function ticketYield(){
  const n=exhibitCount();
  const rooms=glassRooms.filter((_,i)=>residentsOf(i)).length;
  return n?round((4+n*2+bits(p.sea.decor)*2+bits(p.sea.decor>>8)+max(0,rooms-1)*6)*(townHas(6)?1.35:1)):0;
}
function keepCatch(f,len,price,perfect,glint){
  if(isFull())return false;
  const s=p.sea;
  s.hold.push({id:f.id,len,at:s.clock,port:catchCoast(),price,perfect,glint});
  s.catchCount++;
  return true;
}
function catchCoast(){
  const s=p.sea,port=portHere();
  return port>=0?port:s.z>393?3:s.x>61?2:s.x< -61?1:0;
}
function releaseCatch(i){
  if(!p.sea.hold[i])return '';
  const entry=p.sea.hold.splice(i,1)[0];
  return recordRelease(entry.id,entry.port,true);
}
function recordRelease(id,port,provisions=false){
  const s=p.sea;
  s.release++;
  const previous=s.stamps;
  s.stamps|=1<<port;
  const bonus=provisions&&s.release%4===0&&s.meal<9;
  if(bonus)s.meal++;
  return '放流'+species[id].name+(s.stamps!==previous?' · 取得'+tradingPorts[port].name+'印记':' · 这片海已有印记')+(bonus?' · 获得风螺':'');
}
function fishValue(item,id){
  const region=item.id>=12?3:floor(item.id/4);
  const wave=1+.13*sin(localDay()*.71+id+item.id*1.8+floor(localHour()/3));
  const sky=skyAt(tradingPorts[id]);
  const demand=portFishRates[id][region]*wave*(festivalPort()===id?1.1:1)*[1,1.08,1.13,.83,1.19][sky];
  return max(1,round(item.price*demand*(.46+.54*freshness(item))*(townHas(8)?1.19:1)));
}
function orderBonus(item,id){
  const f=species[item.id];
  const group=(id+localDay())%4;
  return p.sea.orders[id]!==localDay()+1&&freshness(item)>=.45&&
    (!group||group===1&&f.tier>=1||group===2&&item.id>=12||group===3&&item.len>=30)
    ?[46,88,86,72][group]:0;
}
function orderName(id){
  return ['任意鲜鱼','少见以上','夜行鱼','30 cm 以上'][(id+localDay())%4];
}
function stampStatus(){
  return bits(p.sea.stamps)+bits(p.sea.finds);
}
function echoState(){
  const s=p.sea;
  return [s.open===15,!!s.tuned,!!(s.stamps&&s.finds&&stampStatus()>=3)];
}
function echoCount(){return echoState().filter(Boolean).length;}
function songRegion(index){
  const s=p.sea;
  return [s.x>=74&&s.z>64&&s.z<400,s.x<=-74&&s.z>64&&s.z<400,s.z>390,portHere()===0||portHere()===2,portHere()===festivalPort()][index];
}
const tunePlaces=['萤川东海','风谷西海','北辰或鲸歌湾','红帆港或月下町','今日祭典港'];
const chantNames=['沉殿雾散','银鱼汛','鲸群应歌','纸燕引航','逆潮涡门'];
const chantBenefits=['吹开海雾，照亮沉殿','召来银鱼，吸引珍稀鱼','唤鲸跃海，发现鲸道','双猫纸燕加快航速','洄流改向，暗涡变成加速门'];
const chantLengths=[220,240,145,240,210];
function silverShoal(){return skyAt(p.sea)===3;}
function chanting(i){return p.sea.chants[i]>p.sea.clock;}
const spiritMoon=()=>Lantern.night(p.day).phase===4&&isEvening();
function spiritReady(){return p.sea.clock<p.sea.spiritUntil||spiritMoon()||skyAt(p.sea)===4;}
function completeSong(i){
  p.sea.spiritUntil=p.sea.clock+190;
  const s=p.sea;
  s.chants[i]=s.clock+chantLengths[i]+(songRegion(i)&&s.replyDone?20:0);
  if(songRegion(i))s.tuned|=1<<i;
  s.stagePhotos|=1<<i;
  if(songRegion(i)&&s.replyDone)s.pairedSongs|=1<<i;
}
function harmHull(speed){
  const s=p.sea;
  const loss=round(clamp(5+speed*.4,6,17)*(1-.15*upgrade(1)));
  s.hull=max(0,s.hull-loss);
  return loss;
}
function earnSalvage(id,count,sealed){
  const s=p.sea;
  if(id<0||!count)return '';
  const newly=!runes(s.finds,id);
  s.hauls[id]=max(count,s.hauls[id]);
  s.blueprints=min(999,s.blueprints+count);
  if(!sealed&&newly)return '船图残片 ×'+count+' · 金环信箱仍在第 '+(mailBox(id)+1)+' 处。';
  s.finds|=1<<id;
  if(newly){
    s.fragments|=1<<id;
    s.letters|=1<<id;
    s.decor|=1<<id;
  }
  if(s.target===id+14)s.target=needSeal();
  return '船图残片 ×'+count+(newly?' · 海图 '+bits(s.fragments)+'/8 · 湿信《'+brineMail[id][0]+'》送往'+catPier(id%2)+' · '+reefGifts[id]:'')+'<br>'+caches[id].story;
}
const reefGifts=['铜船铃','荧藻篮','红枫枝','贝壳风铃','风车石','玻璃音瓶','星纹镜','鲸骨拱门'];
function catchCapacity(){
  if(!isFull()||game.cup||leg)return true;
  notice('活水舱满了 · 先放流或靠港处理鱼获');
  return false;
}
