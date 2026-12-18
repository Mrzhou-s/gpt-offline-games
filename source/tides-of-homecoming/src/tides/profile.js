const levels = ['常见','少见','稀有','传说'];
const daySpecies = [
  ['橘子鲷',12,28,'#ff8551','#ffce70','#bc4050','stripe','爱追着浮漂的影子跑。'],
  ['青花鲭',24,45,'#47c5d9','#c3f1dd','#3a649b','mackerel','背上的波纹像一小片潮水。'],
  ['桃花鲈',38,66,'#f17499','#ffd8aa','#a44072','spots','鱼鳍在落日里会泛出桃色。'],
  ['太阳锦鲤',52,91,'#ffad28','#fff5b0','#de4d39','koi','日落时偶尔会露出金色的尾巴。'],
  ['薄荷蝶鱼',10,26,'#40d5a4','#e2ffb5','#1d817f','stripe','喜欢在码头下的阴影里歇脚。'],
  ['海盐河豚',18,37,'#edb95c','#fff2b6','#a26455','puff','一紧张就把自己吹成小气球。'],
  ['靛蓝飞鱼',30,53,'#5e91ff','#bef9fa','#4249a7','wing','乘着海风短暂地离开水面。'],
  ['翡翠龙鱼',62,110,'#24c88a','#ffea78','#17716a','dragon','鳞片像沾了露水的绿宝石。'],
  ['星点鱼',11,29,'#9279ea','#ffd491','#5b439e','spots','数数它身上的星星。'],
  ['月光神仙',21,42,'#89dbea','#fff7dc','#4e6bad','angel','夜里会跟着月亮的倒影游动。'],
  ['极光鳐',55,92,'#68b0f4','#e0a8ff','#4d429b','ray','掠过水下时，仿佛一阵柔软的风。'],
  ['银河鲸',120,189,'#886ef2','#ffe287','#353f91','whale','有人听过它在满月下唱歌。']
].map(([name,min,max,main,light,shade,kind,note],id)=>({name,min,max,main,light,shade,kind,note,id,tier:id%4}));
const baits = [
  {name:'小蚯蚓',icon:'worm',price:0,desc:'基础鱼饵，随时可以使用。'},
  {name:'鲜虾饵',icon:'shrimp',price:25,desc:'更容易钓到少见和稀有鱼。'},
  {name:'星光饵',icon:'spark',price:65,desc:'只吸引稀有和传说鱼。'}
];
const species=daySpecies.concat(Lantern.fish.map((f,i)=>({...f,id:12+i})));
const ports=[
  {name:'晚霞湾',unlock:0,icon:'sun',note:'追着鲸影，在霞光里收线。'},
  {name:'薄荷港',unlock:3,icon:'wind',note:'南风吹过风车，飞鱼顺风而来。'},
  {name:'月见岛',unlock:7,icon:'stars',note:'观星台下的深蓝海沟。'},
  {name:'萤川夜泊',unlock:0,icon:'moon',note:'以灯诱鱼，跟着水声击拍。'}
];
const toolshed=[
  {name:'潮汐轮',icon:'reel',price:95,desc:'每级提升 12% 岸钓、6.6% 船钓收线速度。'},
  {name:'云丝线',icon:'hook',price:115,desc:'每级减缓船钓张力 6.5%，额外增加断线缓冲。'},
  {name:'萤火铃',icon:'bell',price:100,desc:'每级放宽 4 毫秒夜钓判定，略微延长船钓扬竿时限。'},
  {name:'鲸息瓶',icon:'bubble',price:90,desc:'每级增加潜水 6 秒氧气。'}
];
const relics=[
  ['潮声螺','shell','贴近耳边，能听见鲸群经过晚霞湾。'],
  ['琥珀罗盘','compass','指针永远指向沉在海底的旧航线。'],
  ['月白珍珠','pearl','这颗珍珠只在满月时投下影子。'],
  ['珊瑚王冠','crown','珊瑚虫用了一百年，才织完它的最后一角。'],
  ['萤火灯盏','lantern','最早的守灯人把一群流萤藏在这里。'],
  ['天鲸星盘','stars','六道刻痕，正好与鲸背上的星图重叠。']
];
const colors=['#cbf5ee','#75e4ba','#bfa5ff','#ffe18e'];
const saveKey='sunset-pier.homecoming.v1', classicKey='sunset-pier.progress.v1';
const int=(value,upper=999999999)=>Number.isSafeInteger(value)?clamp(value,0,upper):0;
const arrayOf=(size,fn)=>Array.from({length:size},(_,i)=>fn(i));
function restoreTown(provided) {
  const placed=new Set();
  const town=arrayOf(16,i=>{
    const id=provided?.[i];
    if(!Number.isInteger(id)||id<0||id>=10||placed.has(id))return -1;
    placed.add(id);
    return id;
  });
  if(!placed.has(0))town[town[5]<0?5:town.indexOf(-1)]=0;
  return town;
}
function restoreWake(track,best) {
  if(!best||!track||!Number.isSafeInteger(track.step)||track.step<1)return null;
  const {samples,splits,step}=track;
  if(!Array.isArray(samples)||samples.length>10803||samples.length!==3*(1+Math.ceil(best/step)))return null;
  if(!Array.isArray(splits)||splits.length!==6)return null;
  if(!splits.every((v,i)=>Number.isSafeInteger(v)&&v>(splits[i-1]||0)&&v<best))return null;
  if(!samples.every((v,i)=>Number.isSafeInteger(v)&&abs(v)<=(i%3===2?629:1231)))return null;
  return {samples,splits,step};
}
// Leave room under the 1 MB save limit for the race replay and other progress.
function restorePortfolio(items) {
  if(!Array.isArray(items)||items.length!==3)return null;
  const frames=[];
  for(const item of items){
    if(!Number.isInteger(item?.score)||item.score<0||item.score>100)return null;
    const src=item.src;
    if(typeof src!=='string'||src.length>247000||!/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(src))return null;
    frames.push({score:item.score,src});
  }
  return frames;
}
function restoreProfile(data) {
  const records=species.map(f=>{
    const r=data?.records?.[f.id], n=int(r?.n);
    return {n,best:n?clamp(Number(r?.best)||0,0,f.max):0,glint:n>0&&r?.glint===true,print:n?int(r?.print,3):0};
  });
  const sea=restoreSea(data?.sea,data?.day);
  if(!Array.isArray(data?.sea?.exhibits))sea.exhibits=records.map(r=>Number(r.n>0));
  const total=records.reduce((s,r)=>s+r.n,0);
  const zone=int(data?.zone,2);
  const stock=[0,int(data?.stock?.[1]),int(data?.stock?.[2])];
  const bait=int(data?.bait,2);
  const requested=int(data?.focus,24);
  const focus=requested;
  const numbers={};
  for(const k of ['casts','chain','bestChain','perfect','beats','routes','salvage','gates','dives',
                    'raceBest','cups','perfectSong','schools','hints','aimMiss','flawless',
                    'runs','crossings','bestRun','waves','bestWaves','deliveryBest','deliveries','express',
                    'safaris']) {
    numbers[k]=int(data?.[k]);
  }
  return {
    sea,
    wake:restoreWake(data?.wake,numbers.deliveryBest),
    safariBest:int(data?.safariBest,300),portfolio:restorePortfolio(data?.portfolio),
    ...numbers,records,stock,total,coins:int(data?.coins),zone:ports[zone].unlock<=total?zone:0,
    focus,aimMiss:focus?min(numbers.aimMiss,3):0,bait:stock[bait]?bait:0,night:data?.night===true,day:floor(sea.clock/dayAtSea)%8,lit:data?.lit!==false,
    gear:arrayOf(4,i=>int(data?.gear?.[i],3)),voyages:arrayOf(3,i=>int(data?.voyages?.[i])),
    relics:arrayOf(relics.length,i=>int(data?.relics?.[i])),
    town:restoreTown(data?.town),dusk:data?.dusk===true,
    duets:arrayOf(6,i=>int(data?.duets?.[i],100)),concerts:int(data?.concerts),
    flights:arrayOf(2,i=>int(data?.flights?.[i])),
    flightBest:arrayOf(2,i=>int(data?.flightBest?.[i])),
    flightWins:arrayOf(2,i=>int(data?.flightWins?.[i])),
    dragon:int(data?.flightWins?.[1])>0&&data?.dragon!==false,
    bonds:Array.isArray(data?.bonds)?[...new Set(data.bonds.filter(i=>Number.isInteger(i)&&i>=0&&i<6))]:[],
    badges:Array.isArray(data?.badges)?[...new Set(data.badges.filter(i=>Number.isInteger(i)&&i>=0&&i<milestones.length))]:[],
    run:restoreRun(data?.run),aurora:numbers.crossings>0 && data?.aurora!==false,
    river:int(data?.river,999999),gold:int(data?.gold),
    sound:data?.sound!==false,music:data?.music!==false,relax:data?.relax===true,
    motion:typeof data?.motion==='boolean'?data.motion:matchMedia('(prefers-reduced-motion: reduce)').matches,
    quality:['auto','fine','lite'].includes(data?.quality)?data.quality:'auto'
  };
}
function validRecords(data) {
  return Array.isArray(data?.records)&&[12,24].includes(data.records.length)&&
    data.records.every(r=>r&&Number.isSafeInteger(r.n)&&r.n>=0&&
      (r.best==null||Number.isFinite(r.best)&&r.best>=0));
}
function loadProfile() {
  for(const key of [saveKey,'sunset-pier.tides.v2',classicKey]){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(validRecords(data))return restoreProfile(data);
    }catch{}
  }
  return restoreProfile(null);
}
let stored=true;
function save() {
  try{
    // A fishing stop can switch worlds temporarily. Restore the home port on reload.
    const home=leg?.result?.run||p.run;
    const snapshot=leg&&home?{...p,night:home.night,zone:home.zone}:p;
    localStorage.setItem(saveKey,JSON.stringify(snapshot));
    stored=true;
  }catch{
    if(stored)notice('浏览器存储不可用，可在设置中导出进度');
    stored=false;
  }
}
const caught=(from=0,to=24)=>p.records.slice(from,to).filter(r=>r.n).length;
const relicCount=()=>p.relics.filter(Boolean).length;
const currentZone=()=>p.night?3:p.zone;
const zoneOf=id=>id>=12?3:floor(id/4);
const gearPrice=i=>toolshed[i].price*[1,2,4,0][p.gear[i]];
const nightSum=()=>p.records.slice(12).reduce((sum,r)=>sum+r.n,0);
const legendary=()=>species.filter(f=>f.tier===3&&p.records[f.id].n).length;
const fishScore=()=>p.records.filter(r=>r.glint).length;
const printCount=()=>p.records.filter(r=>r.print>0).length;
const masterPrints=()=>p.records.filter(r=>r.print===3).length;
const milestones=[
  ['初遇潮声','钓到第一条鱼','hook',()=>p.total,1,35],
  ['鱼群来信','命中发光鱼群','target',()=>p.schools,3,65],
  ['老练水手','连续成功垂钓','reel',()=>p.bestChain,5,75],
  ['点亮第一盏灯','钓到夜行鱼','lantern',nightSum,1,55],
  ['风里有信','完成一次逐浪航行','sail',()=>p.routes,1,60],
  ['九曲回廊','解开引灯归川','puzzle',()=>p.river,3,90],
  ['海床来客','带回遗物','shell',()=>p.salvage,1,70],
  ['绝对音感','夜钓全曲精准击拍','bell',()=>p.perfectSong,1,120],
  ['一线入魂','完成完美垂钓','stars',()=>p.perfect,5,120],
  ['钓王挑战','潮汐杯达到 900 分','cup',()=>p.raceBest,900,160],
  ['分舵领航','赢下三场季风赛','compass',()=>p.routes,3,160],
  ['青灯不灭','无提示解开水路','puzzle',()=>p.flawless,5,165],
  ['群岛测绘师','集齐群岛鱼种','sun',()=>caught(0,12),12,200],
  ['千灯祠守夜人','集齐萤川鱼种','moon',()=>caught(12),12,250],
  ['深海博物学家','找齐遗物','pearl',relicCount,6,280],
  ['鲸背星图','每一种传说生物都已见过','whale',legendary,6,350],
  ['星光收藏家','发现闪光鱼种','stars',fishScore,6,400],
  ['双境垂钓大师','收集全部鱼种','crown',caught,24,888],
  ['与鲸同游','完成追鲸远征','whale',()=>p.crossings,1,260],
  ['星图领航员','远征达到 1500 分','compass',()=>p.bestRun,1500,340],
  ['两岸来信','收齐一对来信','letter',()=>pairedMail(),1,90],
  ['御风同行','追到星海鲸和沉月蛟','wind',()=>p.flightWins.filter(Boolean).length,2,230],
  ['海岛营造师','建好全部建筑','island',()=>builtCount(),10,320],
  ['万家灯火','点亮全部邻里组合','lantern',()=>p.bonds.length,6,260],
  ['合奏初演','成功演奏一首曲子','duet',()=>p.concerts,1,90],
  ['一岛三曲','三首曲子全部过关','duet',()=>[0,1,2].filter(i=>max(p.duets[i],p.duets[i+3])>=70).length,3,180],
  ['乘浪而归','在金区松手并成功收鱼，累计乘浪','reel',()=>p.waves,5,85],
  ['驭浪高手','一条鱼上连续完成乘浪','wind',()=>p.bestWaves,3,170],
  ['四港通邮','投递一船货物','letter',()=>p.sea.post,1,200],
  ['风中急件','完成三次快运','compass',()=>p.express,3,220],
  ['追光入画','在水族馆拍到三星鱼拓','camera',masterPrints,3,140],
  ['双境拓本','集齐全部鱼拓','guide',printCount,24,360]
];
let p=loadProfile();
const canClaim=i=>!p.badges.includes(i)&&milestones[i][3]()>=milestones[i][4];
const anyGift=()=>milestones.some((_,i)=>canClaim(i));
function claimGift(i) {
  if(!canClaim(i))return;
  p.badges.push(i);p.coins+=milestones[i][5];
  save();
}
function preferredNight(id) {
  const role=id-12;
  let best;
  for(const day of [p.day,0,1,2,3,4,5,6,7]) {
    for(const lit of [true,false]) {
      const weights=nightWeights(day,lit,id+1);
      const w=weights[role].value/weights.reduce((sum,item)=>sum+item.value,0);
      if(!best||w>best.w)best={lit,day,w};
    }
  }
  return best;
}
const odds=[[54,30,12,4],[10,30,40,20],[0,0,51,49]];
function nightWeights(day,lit,focus=p.focus) {
  const entries=weightedEntries(Lantern.weights(day,lit,shoreAlmanac(day).weather),12,focus,false);
  const ready=entries.filter(q=>q.value>0&&!sealedFish(q.id));
  const star=p.bait===2&&ready.some(q=>species[q.id].tier>=2);
  return entries.map(q=>{
    const tier=species[q.id].tier;
    const bait=star?(tier>=2?1:0):p.bait===1?(.36+.85*tier):1;
    return {id:q.id,value:sealedFish(q.id)?0:q.value*bait};
  });
}
function weightsForCast(school) {
  return p.night ? nightWeights(p.day,p.lit) : weightedEntries(odds[p.bait],p.zone*4,p.focus,school);
}
function weightedEntries(weights,start,focus,school) {
  return weights.map((weight,i)=>{
    const id=i+start,r=p.records[id];
    const track=focus===id+1;
    const attraction=track?3.6:1;
    const bonus=school ? 1+species[id].tier*.64 : 1;
    return {id,value:weight*attraction*bonus*scented(id)*(r.n?1:2.4)};
  });
}
function chooseFish(school) {
  const entries=weightsForCast(school);
  const desired=entries.find(e=>e.id===p.focus-1 && e.value>0);
  if(desired && p.aimMiss>=3)return species[desired.id];
  let cursor=Math.random()*entries.reduce((sum,e)=>sum+e.value,0);
  for(const item of entries) {
    cursor-=item.value;
    if(cursor<0)return species[item.id];
  }
  return species[entries.find(e=>e.value>0).id];
}
