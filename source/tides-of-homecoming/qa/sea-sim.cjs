// Execute the very same module order as build.cjs. Provide only startup stubs;
// rendering, user input, audio, layout and save/reload are exercised in p3.cjs.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const read=key=>fs.readFileSync(path.join(root,key),'utf8');
const order=read('build.cjs').match(/const order = \[([\s\S]*?)\];/)[1].match(/'[a-z]+'/g).map(x=>x.slice(1,-1));
assert(order.length>=55&&order.at(-1)==='main'&&order.includes('voyage'));
const saved=new Map();
const ctx=vm.createContext({
 console,assert,document:{getElementById(){return {getContext(){return {}}}}},Path2D:class {},matchMedia(){return {matches:false}},
 localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)}
});
const source=order.map(name=>read('src/tides/'+name+'.js')).join('\n').replace('/* MUSIC */','[]').replace(/\nbegin\(\);\s*$/,'');
vm.runInContext(source,ctx,{filename:'tides-bundle.js'});
function check(fn){
 vm.runInContext('('+fn.toString()+')()',ctx,{filename:'test:'+fn.name});
 console.log('OK',fn.name);
}

check(function spending(){
  const sum=xs=>xs.reduce((s,v)=>s+v,0);
  const column=(a,i)=>sum(a.map(row=>row[i]));
  assert.equal(hullParts.length,5);
  for(const part of hullParts)assert(part[3].length>=3&&part[3].length<=5&&part[3].every((v,i,a)=>!i||v>a[i-1]));
  let workshop=0;
  for(let i=0;i<4;i++){
    for(let j=0;j<3;j++){p.gear[i]=j;workshop+=gearPrice(i)}
    p.gear[i]=3;assert.equal(gearPrice(i),0);
  }
  const costs={
    hull:sum(hullParts.map(q=>sum(q[3]))),workshop,
    choices:sum(rigParts.map(q=>column(q[2],1))),
    gallery:column(glassRooms,2),landscaping:column(glassScape,2),
    buildings:column(buildings,1),harbourLooks:column(seasons,1),
    stage:sum(hallPrices),scores:sum(folioPrices),
    deputy:tenderPrice,mast:mastCost,beacons:lightCost*tradingPorts.length,
    survey:sum(caches.map((_,i)=>chartCost(i)))
  };
  const total=sum(Object.values(costs)),withoutOptional=total-costs.scores-costs.survey;
  console.log({costs,total,withoutOptional,consumables:[...provisions.map(q=>q[2]),...baits.map(q=>q.price)],mealFees:recipes.map(q=>q[3]),entryCost});
  assert(withoutOptional>=25000);assert(total>=35000);
  assert.deepEqual(p.stock,[0,0,0]);assert(!p.sea.meal&&!p.coins);
  for(let i=0;i<4;i++){p.sea.buoys|=1<<i;assert(!p.sea.finds&& !p.sea.fragments)}
  p=restoreProfile(null);
});

check(function commodityExchange(){
 const s=p.sea,goods=goodsBook.length;
 assert.equal(goods,8);
 for(let i=0;i<4;i++){
   s.open=1<<i;
   for(let k=0;k<4;k++){assert.equal(canExport(k),true);assert.equal(canExport(k+4),k===i)}
 }
 s.open=15;
 const prices=goodsBook.map(()=>tradingPorts.map(()=>new Set()));
 const margins=goodsBook.map(()=>[Infinity,-Infinity,0,0]);
 const winners=goodsBook.map(()=>new Set());
 for(let tick=0;tick<32*12;tick++){
   const t=s.clock=tick*60+11;
   for(let item=0;item<goods;item++){
    const from=item%4,to=cheapestRoute(item)[0],cost=ask(item);
    winners[item].add(to);
    const run={item,origin:from,to,paid:cost,qty:1,time:0,hits:0};
    assert.equal(saleValue(run,from),Math.floor(cost*.5));
    const top=saleValue(run);run.hits=2;
    assert(saleValue(run)<top);run.hits=0;run.time=500;
    assert(saleValue(run)<top);
    const rating=margins[item];
    rating[2]+=Number(bid(item,to)>cost);rating[3]++;
    for(let dest=0;dest<4;dest++){
      const offer=bid(item,dest);
      assert(offer>0&&Number.isInteger(offer));
      prices[item][dest].add(offer);if(dest===from)continue;
      rating[0]=min(rating[0],offer-cost);rating[1]=max(rating[1],offer-cost);
      const other=bid(item,(dest+1)%4);
      s.demand[8*dest+item]=t+360;
      assert(bid(item,dest)<offer);
      assert.equal(bid(item,(dest+1)%4),other);
      s.demand[8*dest+item]=0;
    }
   }
 }
 assert(prices.flat().every(q=>q.size>=18));
 assert(margins.every(q=>q[2]/q[3]>.84));assert(margins.some(q=>q[0]<0));
 s.clock=480;
 const a=ask(0);s.festivals=1;assert(ask(0)<a);
 const dry=bid(3,1);s.chants[1]=690;assert.notEqual(bid(3,1),dry);
 const c={origin:0,to:1};const ordinary=shippingTime(c);p.town[1]=7;assert.equal(shippingTime(c)-ordinary,14);
 assert.equal(maxCrates(),1);s.levels[1]=2;assert.equal(maxCrates(),2);s.levels[1]=4;assert.equal(maxCrates(),3);
 console.log('32 days, ranges and viable quotes',margins,'distinct buyers',winners.map(q=>q.size));
 p=restoreProfile(null);
});


check(function frontsAndTides(){
 const s=p.sea,wset=new Set(),wind=new Set();let weakestGain=Infinity;
 for(let t=0;t<8*dayAtSea;t+=5){
  s.clock=t;const w=weatherSample(s);
  assert(w.strength>0&&Number.isFinite(w.yaw));wset.add(w.sky);wind.add(compassWord(w.yaw));
  const back=trimSail(w.yaw+PI,w),tack=trimSail(w.yaw+PI-.77,w)*cos(.77);
  assert(trimSail(w.yaw,w)>back&&trimSail(w.yaw+PI,w,true)>=back);
  if(w.strength>=.65)weakestGain=min(weakestGain,tack/back);
  for(const [i,line] of channels.entries()){
    const a=line[0],q={x:a.x+a.ux*11,z:a.z+a.uz*11};
    function along(){const v=streamAt(q);assert.equal(v.id,i);return v.x*a.ux+v.z*a.uz}
    s.open=s.perfect=0;assert(along()>0&&!canExport(i+4));
    s.open=1<<i;const race=along();assert(race<0&&canExport(i+4));
    s.perfect=s.open;assert(along()<race);
  }
 }
 console.log('fronts',wset.size,'wind headings',wind.size,'minimum tacking VMG ratio above .65',weakestGain);
 assert.equal(wset.size,5);assert.equal(wind.size,8);assert(weakestGain>1);
 p=restoreProfile(null);
});
check(function movingCreatures(){
 const coast=waterEdge.concat(tideLocks.map(q=>({...q,r:8})));
 let gap=1e3;
 for(const site of soundBanks)for(let i=0;i<300;i++){
   const w=singerAt(site,i*TAU/(site.jade?.151:.123)/300);
   for(let k=-13;k<=12;k+=2){
    const u=w.x+k*sin(w.yaw),v=w.z+k*cos(w.yaw);
    for(const o of coast)gap=min(gap,Math.hypot(u-o.x,v-o.z)-o.r);
   }
 }
 let jumps=0;
 for(let i=0;i<4;i++)for(const side of [1,-1]){
   const dance=gateDance(i,0,side);
   if(dance){assert(freeArc(dance.x,dance.z,dance.a,dance.k));jumps++}
 }
 let dayClearance=1e3;
 for(let day=0;day<128;day++){
   const rolled=driftBeds(day);assert.equal(rolled.length,16);
   assert.deepEqual(rolled,driftBeds(day));
   for(const q of rolled)for(const o of waterEdge){
     dayClearance=min(dayClearance,seaDist(o,q)-o.r-(q.kind?4:16.2));
   }
 }
 console.log({tracks:soundBanks.length,gap,jumps,dayClearance});
 assert(gap>5&&dayClearance>0&&jumps>=4);
});
check(function fogAndSonar(){
 function lit(fields={},town=[],mist=0){
  p=restoreProfile({sea:fields,town});surveyAround({...p.sea,mist});return chartedPercent()
 }
 assert(!chartedPercent());const first=lit(),fog=lit({},[],.88),moon=lit({open:4}),dock=lit({buoys:4}),survey=lit({surveys:4}),stars=lit({},[4]);
 assert(fog<first&&[moon,dock,survey,stars].every(n=>n>first));
 assert(!p.sea.fragments&&!p.sea.letters);
 for(const q of caches){surveyAround(q);assert(surveyed(q))}
 const seen=chartedPercent();save();p=loadProfile();assert.equal(chartedPercent(),seen);
 assert.equal(p.sea.soundings.length,27);assert(p.sea.soundings.every(q=>q>=0&&q<2**24));
 const effects=soundBeds.map((_,i)=>[0,1,2,3].map(j=>deepFlow(i,400+j*530,571,12+j,.2).map(Math.round).join('/')).join(' '));
 assert.equal(new Set(effects).size,8);
 assert.deepEqual(caches.map((_,i)=>mailBox(i)),[0,0,1,1,1,1,2,2]);
 const init=p.sea.clock;scatterStars(true,14);assert.equal(p.sea.starUntil,init+90);
 p.sea.clock+=91;assert(!starBank());scatterStars(false,22);assert.equal(p.sea.starUntil,p.sea.clock+150);
 console.log({first,fog,moon,dock,survey,stars,seen});p=restoreProfile(null);
});

check(function seaRoutes(){
 p=restoreProfile({sea:{open:15}});
 const plot=routeGuide(),points=seaSites(),harbours=points.slice(4,8);
 let lowest=100,blocked=[],count=0,total=0;
 function inspect(from,dest){
  const way=plot(from,dest);
  assert(way.length>=2);
  assert(seaDist(way.at(-1),dest)<1e-6);
  let gap=100;
  for(let i=1;i<way.length;i++){
   const a=way[i-1],b=way[i],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
   total+=Math.sqrt(d2);
   for(const q of waterEdge){
    const x=q.x-a.x,z=q.z-a.z,t=clamp((dx*x+dz*z)/(d2||1));
    const distance=Math.hypot(x-dx*t,z-dz*t)-q.r;
    gap=min(gap,distance);
   }
  }
  lowest=min(lowest,gap);count++;
  if(gap<1.78)blocked.push([from.name,dest.name,round(gap*10)/10]);
 }
 for(const dest of points)for(const from of harbours)if(dest!==from)inspect(from,dest);
 console.log({count,lowest,total:round(total),blocked:blocked.slice(0,12)});
 assert(!blocked.length);
 assert.equal(caches.length,8);assert.equal(grounds.length,6);assert.equal(harbours.length,4);
 p=restoreProfile(null);
 assert.equal(routeBlock(points[5]),0);assert.equal(routeBlock(points[14]),-1);
 p.sea.open=1;assert([1,2].includes(routeBlock(points[7])));
 p.sea.open=3;assert.equal(routeBlock(points[22]),3);
 p.sea.open=7;assert.equal(routeBlock(points[22]),3);
 p=restoreProfile(null);
});

check(function echoesAndMusic(){
 const s=p.sea;
 let accepted=0,checked=0;
 for(let open=0;open<16;open++)for(const tuned of [0,1,2,4,8,16,31])
 for(let stamps=0;stamps<16;stamps++)for(let finds=0;finds<256;finds++){
   Object.assign(s,{open,tuned,stamps,finds});
   const enough=stamps>0&&finds>0&&(stamps|(finds<<4)).toString(2).split('1').length>=4;
   const should=open===15&&tuned!==0&&enough;
   const yes=echoCount()===3;
   if(yes!==should)throw Error([open,tuned,stamps,finds].join(':'));
   checked++;accepted+=+yes;
 }
 console.log({checked,accepted});
 for(const [i,[x,z]] of [[172,215],[-165,201],[-16,431],[172,215],[-15,-28]].entries()){
   p=restoreProfile({sea:{open:15,clock:500,x:2,z:-39}});
   assert(!songRegion(i));completeSong(i);assert(!p.sea.tuned&&chanting(i)&&spiritReady());
   const a=p.sea.chants[i];
   Object.assign(p.sea,{x,z,letters:1,readMail:1,forwarded:1,replyDone:1});
   assert(songRegion(i));completeSong(i);assert.equal(p.sea.chants[i]-a,20);
   assert.equal(p.sea.tuned,1<<i);assert.equal(p.sea.pairedSongs,1<<i);
   if(i===1)assert(silverShoal());
   if(i===4)assert(activeWhirls().length>maelstroms.length);
   p=restoreProfile(p);assert.equal(p.sea.tuned,1<<i);
   assert.equal(p.sea.pairedSongs,1<<i);
   p.sea.clock=p.sea.chants[i]+1;assert(!chanting(i));
 }
 p=restoreProfile(null);
});

check(function catchRoutes(){
 assert.equal(new Set(grounds.flatMap(g=>g.ids)).size,24);
 const s=p.sea;
 for(let gate=0;gate<4;gate++){
   s.open=1<<gate;
   assert.equal(grounds.flatMap(g=>g.ids).filter(k=>sealedFish(k)).length,3);
   for(const id of [15,17,20,22])assert.equal(sealedFish(id),requiredSeal(id)!==gate);
 }
 // For every combination, the three equipped baits leave at least one
 // catchable fish. Starlight reverts to a worm when no rare is in season.
 const speciesSeen=new Set(),rng=seedRandom(707);
 let groups=0;
 for(let gate=0;gate<16;gate++)for(let j=0;j<8;j++)for(let b=0;b<3;b++){
   p.day=j;p.bait=b;s.open=gate;s.clock=j*720+615;p.night=true;
   for(const lit of [false,true]){
     const pool=nightWeights(j,lit);
     assert(pool.some(q=>q.value>0));
     for(const q of pool)if(q.value>0){assert(!sealedFish(q.id));speciesSeen.add(q.id)}
   }
   for(const g of grounds){
     const choices=g.ids.map((id,n)=>({id,n})).filter(q=>!sealedFish(q.id));
     const starlight=choices.some(q=>species[q.id].tier>=2);
     const pick=boatShoal(choices,b===1?[.08,.36,.81]:[.04,.23,.6,.95],b===2&&!starlight?0:b,rng);
     for(const f of pick){
       assert(!sealedFish(f.id)&&choices.some(q=>q.id===f.id));
       if(b===2&&starlight)assert(species[f.id].tier>=2);
       speciesSeen.add(f.id);
     }
     groups++;
   }
 }
 assert.equal(speciesSeen.size,24);console.log({groups,reachable:speciesSeen.size});
 p=restoreProfile(null);const x=p.sea;
 for(let n=0;n<6;n++)assert(keepCatch(species[0],22,64,false,false));
 assert(!keepCatch(species[8],14,67,true,false));
 const f=x.hold[0],before=fishValue(f,1);
 x.clock+=360;assert.equal(freshness(f),0);assert(fishValue(f,1)<before);
 x.levels[2]=4;assert(holdSize()===18&&freshness(f)>.6);
 for(let n=0;n<4;n++){assert.equal(x.meal,0);releaseCatch(0)}
 assert.equal(x.meal,1);assert.equal(x.stamps,1);assert.equal(x.hold.length,2);
 const unlit=fishValue(f,1);p.town[3]=8;
 assert(fishValue(f,1)>unlit);
 x.exhibits[0]=1;const yield1=ticketYield();p.town[1]=6;assert(ticketYield()>yield1&&yield1>0);
 x.cargo=null;assert.equal(repairBill(),0);harmHull(14);assert(x.hull<100&&repairBill()>0);
 p=restoreProfile(null);
});
check(function oldAndSparseSaves(){
 const r=Array.from({length:12},()=>({n:1,best:14}));
 const old=restoreProfile({records:r,day:2,coins:815,sea:{parts:31,finds:37,cargo:{origin:2,time:31,hits:1}}});
 assert.equal(old.sea.clock,1920);assert.equal(old.sea.hauls.join(''),'10100100');
 assert.equal(old.sea.letters,37);assert.equal(old.sea.fragments,37);assert.equal(old.sea.decor,37);
 assert.equal(old.sea.levels.join(''),'11011');assert(old.sea.lamp);assert.equal(old.sea.cargo.item,2);assert.equal(old.coins,815);
 assert.equal(old.sea.exhibits.filter(Boolean).length,12);
 for(const bad of [null,0,1,[],true,{},'bad',{x:null,z:1e9,marks:[null],hold:[{id:45},null],open:-10,hauls:[-1,{},null],inkStyle:12}]){
  const state=restoreProfile({records:r,sea:bad});
  const sea=state.sea;
  assert.equal(sea.hold.length,0);assert(sea.hauls.every(q=>q===0));assert(sea.z<=21&&sea.z>=-138&&sea.x>=-342&&sea.x<=342);
  assert.equal(sea.tanks&1,1);assert(sea.levels.length===5);
 }
 p=restoreProfile(null);
});
