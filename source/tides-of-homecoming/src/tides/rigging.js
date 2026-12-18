// Indexed trade-offs, independent of the four legacy workshop upgrades.
// Swapping rig components requires a berth. Bait is a portable consumable.
const rigParts=[
 ['钓竿','hook',[
   ['白桦竿',0,'均衡，初次出海的可靠伙伴。'],
   ['风竹软竿',195,'扳竿灵活，移饵快 24%；断线缓冲少 0.08 秒。'],
   ['鲸须重竿',560,'巨物冲击减 26%；移饵慢 20%，普通鱼回收偏慢。']]],
 ['线轮','reel',[
   ['手摇轮',0,'放、收线的标准速度。'],
   ['飞轮',225,'收线快 19%，同步增加 16% 张力。'],
   ['缓冲鼓轮',485,'收线慢 8%，深潜时泄力更快，张力少 19%。']]],
 ['鱼线','sail',[
   ['亚麻线',0,'结实好用，没有特殊效果。'],
   ['隐光丝',250,'诱鱼半径加 23%，刺鱼灵敏，但断线缓冲少 0.12 秒。'],
   ['编织缆',640,'断线缓冲加 0.26 秒、巨物减力；鱼更警觉。']]],
 ['浮漂','lantern',[
   ['葫芦漂',0,'日夜通用。'],
   ['青萤漂',285,'夜拍判定宽 10 毫秒，亮灯诱鱼；白天易惊鱼。'],
   ['铅坠漂',410,'深层鱼吸引力加 36%，浅层减 13%；扬竿时限减 45 毫秒。']]]
];
function restoreRig(raw){
  const owned=int(raw.rigBook,255);
  return {rigBook:owned,rig:arrayOf(4,i=>{
    const j=int(raw.rig?.[i],2);
    return j&&runes(owned,i*2+j-1)?j:0;
  })};
}
function rigState(){
  const [a,b,c,d]=p.sea.rig;
  return {
    move:a===1?1.24:a===2?.8:1,
    safe:(a===1?-.08:0)+(c===2?.26:c===1?-.12:0)+p.gear[1]*.052,
    speed:(b===1?1.19:b===2?.92:1)*(1+p.gear[0]*.066),
    brake:(b===1?1.16:b===2?.81:1)*(1-p.gear[1]*.065),
    lure:(c===1?1.23:c===2?.87:1),
    pull:tier=>(a===2&&tier>=2?.74:1)*(c===2&&tier>=2?.89:1),
    reel:tier=>a===2&&tier<2?.88:1,
    alarm:(c===1?.05:0)-(d===2?.045:0),
    float:(deep,night)=>d===1?(night?1.185:.89):d===2?(deep?1.36:.87):1,
    beat:d===1?.01:0,slip:b===2?1.25:1
  };
}
function rigCabinet(){
  const s=p.sea;
  return moneyBar('到港整备 · 每槽可选一件')+rigParts.map(([slot,ico,choices],i)=>{
    const rowList=choices.map(([name,cost,tip],j)=>{
      const active=s.rig[i]===j,owned=!j||runes(s.rigBook,i*2+j-1);
      return row(ico,name,tip,command('fitRig',3*i+j,active?'使用中':owned?'装配':cash(cost),active?'ghost small':'confirm small',active||!owned&&p.coins<cost),active?'selected':'');
    }).join('');
    return '<h3 class="partsHead">'+slot+' · '+choices[s.rig[i]][0]+'</h3>'+rowList;
  }).join('');
}
function installRig(id){
  if(!portAction()||menu.name!=='workshop'||menu.page!==3)return;
  const i=floor(id/3),j=id%3,s=p.sea,q=rigParts[i]?.[2][j];
  if(!q||s.rig[i]===j)return;
  if(j&&!runes(s.rigBook,2*i+j-1)){
    if(p.coins<q[1])return;
    p.coins-=q[1];s.rigBook|=1<<(2*i+j-1);
  }
  s.rig[i]=j;receipt('已装配'+q[0],workshop);
}
function rigLabel(){return rigParts.map((q,i)=>q[2][p.sea.rig[i]][0]).join(' · ');}
function spendBait(bait=p.bait){
  const s=p.sea;
  if(bait>0&&--p.stock[bait]<=0){p.stock[bait]=0;p.bait=0;}
  if(s.baited&&s.chum>0)s.chum--;
  s.baited=false;
}
function requiredSeal(id){return [15,17,20,22].indexOf(id);}
function sealedFish(id){const i=requiredSeal(id);return i>=0&&!runes(p.sea.open,i);}
function scented(id){
  const f=species[id],rare=f.tier>=2;
  const kit=p.sea.rig;
  const oil=p.sea.baited&&p.sea.chum;
  return (rare?(1+(oil?1.35:0)+(hasMeal(2)?.85:0)+(silverShoal()?1.2:0)+(p.sea.songTide>p.sea.clock?1.25:0))*(kit[3]===2?1.3:1):1)*
    (id>=12&&kit[3]===1&&p.lit?1+.11*f.tier:1);
}
const pullsAtNight=[
 ['dash','drift'],['double','dash'],['drift','double'],['leap','dash'],
 ['dive','drift','dash'],['leap','double','leap'],['dive','dash','leap'],
 ['dash','double','dive'],['double','dive','double'],['leap','dive','double','dash'],
 ['dive','drift','double'],['dive','double','leap','dive','dash']
];
const surgePattern=id=>id>=12?pullsAtNight[id-12]:habits[id].actions;
const surgeLabels={dash:'冲刺',double:'连摆尾',dive:'深潜',leap:'洗鳃跃水',drift:'回游'};
function fishTactics(id){return surgePattern(id).map(key=>surgeLabels[key]).join(' → ');}
