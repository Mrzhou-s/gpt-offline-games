// Latitude and longitude are in metres. The clock is shared with fishing, the
// port auctions, the score effects and the diving bell. Wind points DOWNWIND.
const skyNames=['晴','海雾','阵雨','银鱼汛','季风浪'];
const compassNames=['北','东北','东','东南','南','西南','西','西北'];
const compassWord=yaw=>compassNames[mod(round(yaw*4/PI),8)];
const fronts=[1,0,2,4,0,3,0,4,2,1,3,0,2,4,0,1,2,3,4,0];
function frontAt(q,clock=p.sea.clock){
  // Western current leads the east by roughly half a watch. No RNG on load.
  const hour=clock/hourAtSea;
  const weatherHour=hour-.003*q.x+.004*q.z;
  const band=floor(weatherHour/3.5);
  const key=mod(band+floor(band/20)*7,fronts.length);
  return fronts[key];
}
function skyAt(q,clock=p.sea.clock){
  const basic=frontAt(q,clock);
  return p.sea.chants[1]>clock?3:basic===1&&p.sea.chants[0]>clock?0:basic;
}
const moonDate=phase=>localDay()+mod(phase-p.day,8)+(phase===p.day&&localHour()>=20?8:0);
function shoreAlmanac(day=p.day,clock=day===p.day?p.sea.clock:moonDate(day)*dayAtSea+20*hourAtSea){
  const air=weatherSample(p.sea,clock);
  const lunar=Lantern.night(day,['clear','mist','rain','tide','rain'][air.sky]);
  return {...lunar,air,sky:skyNames[air.sky]};
}
function weatherSample(q,clock=p.sea.clock){
  const sky=skyAt(q,clock),w=clock-480;
  const yaw=wrapSea(.32+w*.0106+.46*sin(w*.036)+.35*sin(.008*q.x+.01*q.z-w*.027)-.004*q.x);
  const strength=[.72,.52,.91,.77,1.39][sky]*(.94+.11*sin(w*.213+q.z*.046)+.056*cos(.28*w+q.x*.071));
  return {sky,yaw,strength};
}
function predicted(q,type){
  const now=p.sea.clock;
  for(let i=1;i<170;i++){
    const t=now+15*i;
    if(skyAt(q,t)===type)return (t-now)/hourAtSea;
  }
  return 0;
}
function trimSail(theta,w,boost=false){
  const cosd=cos(theta-w.yaw),drought=1-smooth(clamp((cosd+1)*3));
  const head=(.6*drought+.13*max(0,-cosd))*(hasMeal(1)?.5:1)*(boost?.33:1);
  const wear=.76+.24*p.sea.sailHealth/100;
  // The dead zone is narrow enough to tack efficiently at ±48 to 55°.
  return max(.27,1+w.strength*(.36*max(0,cosd)+.094*(1-cosd*cosd)-head))*wear;
}
function sailAdvice(theta,w){
  const z=cos(theta-w.yaw);
  return z<-.79?'逆风 · 斜航':z>.65?'顺风':'侧风';
}
const flowLines=[
  [[0,69],[0,28],[0,-3],[-8,-16],[-15,-28]],
  [[-163,312],[-169,268],[-162,235],[-165,201]],
  [[158,309],[169,268],[170,233],[172,215]],
  [[0,554],[0,505],[-4,472],[-16,431]]
];
const channels=flowLines.map((line,id)=>line.slice(1).map(([x,z],i)=>{
  const [x0,z0]=line[i],d=Math.hypot(x-x0,z-z0);
  return {x:x0,z:z0,ux:(x-x0)/d,uz:(z-z0)/d,d,id,start:i===0,end:i===line.length-2};
}));
function streamAt(q){
  const s=p.sea;let x=0,z=0,power=0,id=-1;
  for(const line of channels){
    if(abs(q.z-line[1].z)>85||abs(q.x-line[1].x)>51)continue;
    for(const a of line){
      const dx=q.x-a.x,dz=q.z-a.z,t=clamp(dx*a.ux+dz*a.uz,0,a.d);
      const dist2=(dx-a.ux*t)**2+(dz-a.uz*t)**2;
      const side=max(0,1-dist2/255);
      if(side<=power)continue;
      power=side;id=a.id;
      // A closed gate drains to its harbour. Its repaired race then flows
      // permanently north; falling tide only varies the strength, not direction.
      const open=runes(s.open,id),perfect=runes(s.perfect,id);
      const rate=open?-(perfect?5.34:3.48)-1.16*highTide():.84+.29*highTide();
      x=a.ux*rate*side;z=a.uz*rate*side;
    }
  }
  return {x,z,power,id};
}
function updateBreeze(v,dt){
  const w=weatherSample(v);
  v.weather=w;
  const k=dt?1-Math.exp(-dt*.65):1;
  v.rain=lerp(v.rain||0,w.sky===2?1:w.sky===4?.51:0,k);
  v.gust=lerp(v.gust||0,w.sky===4?1:w.sky===2?.27:0,k);
  const basin=clamp(1-seaDist(v,tideLocks[2])/120)*(runes(p.sea.open,2)?.23:.94);
  const mist=chanting(0)?0:max(basin,[0,.88,.23,0,.32][w.sky])*(townHas(1)?.55:1);
  v.mist=lerp(v.mist||0,mist,k);
}
function sailingVector(view,drive,dt,flow){
  const s=p.sea,v=view.speed,t=s.clock;
  const travel=clamp(abs(v)/7),w=view.weather;
  const load=travel*(hasMeal(1)?.5:1);
  const chop=load*view.gust*(.51*sin(t*2.11)+.49*sin(t*1.08));
  const slip=sin(w.yaw-view.yaw)*load*w.strength*.89+chop*1.67;
  const drift=travel*(.78+.22*highTide());
  if(drive>0&&v>1){
    const wear=(.008+.032*view.gust+.008*Number(view.boost>0))*(townHas(2)?.48:1);
    s.sailHealth=max(0,s.sailHealth-dt*wear);
  }
  return {x:dt*(sin(view.yaw)*v+cos(view.yaw)*slip+flow.x*drift),
          z:dt*(cos(view.yaw)*v-sin(view.yaw)*slip+flow.z*drift)};
}
// Reveal a ribbon of the atlas as the boat moves; 24×27 bits, independent
// of screen resolution. No canvas data or random seeds are written to saves.
function restoreAtlas(raw){
  const now=Number.isFinite(raw.clock)?max(0,raw.clock):0;
  return {lodeStar:int(raw.lodeStar,8),bell:int(raw.bell,8),
    starUntil:Number.isFinite(raw.starUntil)?clamp(raw.starUntil,0,now+150):0,
    calls:int(raw.calls,255),songTide:Number.isFinite(raw.songTide)?clamp(raw.songTide,0,(Number.isFinite(raw.clock)?max(0,raw.clock):0)+90):0,
    soundings:arrayOf(27,i=>int(raw.soundings?.[i],0xffffff)),surveys:int(raw.surveys,255),
    beacons:int(raw.beacons,15),miles:Number.isFinite(raw.miles)?clamp(raw.miles,0,99999999):0,visits:int(raw.visits,15),
    birdRuns:int(raw.birdRuns,9999),drifts:int(raw.drifts,9999)};
}
function surveyed(q){
  const j=clamp(floor((q.z+150)/30),0,26),i=clamp(floor((q.x+360)/30),0,23);
  return runes(p.sea.soundings[j],i);
}
function chartedPercent(){
  return floor(100*p.sea.soundings.reduce((n,m)=>n+bits(m),0)/648);
}
function uncover(q,r){
  const cells=p.sea.soundings;
  const col=clamp(floor((q.x+360)/30),0,23),row=clamp(floor((q.z+150)/30),0,26);
  const d=Math.ceil(r/30);
  for(let j=max(0,row-d);j<=min(26,row+d);j++){
    let mask=cells[j];
    for(let i=max(0,col-d);i<=min(23,col+d);i++){
      if((i*30-345-q.x)**2+(j*30-135-q.z)**2<=r*r)mask|=1<<i;
    }
    cells[j]=mask;
  }
}
function surveyAround(v){
  const sea=p.sea;
  const radius=(80+upgrade(3)*8+(townHas(4)?38:0))*(1-(v.mist||0)*.48);
  uncover(v,radius);
  for(let i=0;i<4;i++){
    if(runes(sea.buoys,i))uncover(tradingPorts[i],townHas(1)?192:139);
    if(runes(sea.open,i))uncover(tideLocks[i],runes(sea.perfect,i)?108:75);
  }
  if(townHas(1))uncover(tradingPorts[0],158);
  for(let i=0;i<caches.length;i++)if(runes(sea.finds|sea.surveys,i))uncover(caches[i],runes(sea.surveys,i)?128:60);
  if(chanting(0))uncover(tideLocks[2],146);
  if(chanting(2))uncover(animalHome,155);
}
let vellum=null,lastAtlas='';
function chartFog(c,pos,k){
  const key=p.sea.soundings.join('.');
  if(!vellum||lastAtlas!==key){
    lastAtlas=key;vellum=surface(544,592);
    const b=vellum.getContext('2d'),rng=seedRandom(732);
    b.fillStyle=linear(b,0,0,315,427,'#102234','#193653','#1e3657','#132a42');
    b.fillRect(0,0,544,592);
    for(let i=0;i<214;i++){
      const x=rng()*544,y=rng()*592,w=6+rng()*25;
      b.beginPath();b.moveTo(x-w,y);
      b.bezierCurveTo(x-w*.35,y+4,x-w*.33,y-10,x,y-5);
      b.quadraticCurveTo(x+w*.2,y-9,x+w*.42,y-4);b.lineTo(x+w,y);
      b.closePath();b.fillStyle=i%2?'#86aec417':'#99b6cd13';b.fill();
      curve(b,[x-w*.61,y+3,x+w*.42,y+3],'#8cc1e01a',.82);
    }
    b.globalCompositeOperation='destination-out';
    for(let j=0;j<27;j++)for(let i=0;i<24;i++){
      if(!runes(p.sea.soundings[j],i))continue;
      const x=i*16+88,y=(26-j)*16+88;
      const g=b.createRadialGradient(x,y,9,x,y,19);
      g.addColorStop(0,'#000');g.addColorStop(1,'#0000');
      b.fillStyle=g;b.fillRect(x-19,y-19,38,38);
    }
  }
  const [x,y]=pos({x:-510,z:810});
  c.save();c.drawImage(vellum,x,y,1020*k,1110*k);c.restore();
}
function chartCurrents(c,pos,k,small){
  c.save();c.lineWidth=small?1.4:2;
  for(const line of channels){
    const id=line[0].id,active=runes(p.sea.open,id);
    if(!active)continue;
    const fill=runes(p.sea.perfect,id)?'#7cffd3':'#ffda7d';
    c.beginPath();for(const [x,z] of flowLines[id])c.lineTo(...pos({x,z}));
    c.strokeStyle=fill+'a0';c.stroke();
    for(const a of line.slice(0,2)){
      const [x,y]=pos({x:a.x+a.ux*a.d*.56,z:a.z+a.uz*a.d*.56});
      c.save();c.translate(x,y);c.rotate(Math.atan2(-a.ux,-a.uz));
      stroke(c,'M-3 1 L0 -2 L3 1',fill,1.25);c.restore();
    }
  }
  c.restore();
}
function tideWord(){return highTide()>.56?'满潮':highTide()<-.56?'低潮':sin(p.sea.clock*PI/(6*hourAtSea))<0?'涨潮':'落潮';}
function forecastPanel(){
  const q=p.sea,w=weatherSample(q);
  const header=desc('第 '+(localDay()+1)+' 日　'+localTime()+' · '+skyNames[w.sky]+' · '+tideWord()+'　风往'+compassWord(w.yaw)+'吹');
  const weather=tradingPorts.map((port,i)=>{
    const sample=weatherSample(port);
    const silver=townHas(4)?predicted(port,3):0;
    return row('wind',port.name+' · '+skyNames[sample.sky], '风往'+compassWord(sample.yaw)+' · 两小时后'+skyNames[skyAt(port,q.clock+60)]+
        (silver?'<br>'+silver+' 小时后有银鱼汛':''),command('course',4+i,'领航','ghost small'));
  }).join('');
  const boons=q.buffs.map((t,i)=>[t,recipes[i][0],recipes[i][2]]).concat(q.chants.map((t,i)=>[t,chantNames[i],chantBenefits[i]]),[[q.streamUntil,'双泉巡修','巡航提速 21%']])
      .filter(([t])=>t>q.clock).map(([t,name,tip])=>row('stars',name,tip,Math.ceil(t-q.clock)+' 秒')).join('');
  panel('风候簿',header+desc('风箭指向风吹去的方向。逆风时让船头斜开约 50 度，左右交替抢风；季风浪中注意维护风帆。')+
    (boons?'<h3 class="partsHead">航程增益</h3>'+boons:'')+weather+
    desc('已测海图 '+chartedPercent()+'% · 点亮港灯和灯塔可测绘周边。'+(townHas(4)?'星台已加入鱼汛预测。':'建造天鲸星台可以预测鱼汛。'))+
    actions(show('seaMap','群岛海图'),show('seaBook','航海日志'),command('close',0,'继续航行','confirm')));
}
function markSurvey(i){
  const s=p.sea;
  if(!portAction()||!caches[i]||runes(s.surveys|s.finds,i)||p.coins<chartCost(i))return;
  p.coins-=chartCost(i);s.surveys|=1<<i;
  surveyAround(s);receipt('记录了'+caches[i].name+'及周边地形',seaStore);
}
function chartCost(i){return 48+24*floor(i/2);}
function chartShop(){
  const s=p.sea,offers=caches.map((q,i)=>{
    if(runes(s.finds|s.surveys,i))return '';
    const price=chartCost(i);
    return row('compass',q.name,seaRegion(q)+' · 测绘周围 128 米，标记沉点',command('survey',i,cash(price),'ghost small',price>p.coins));
  }).join('');
  return '<h3 class="partsHead">领航员的拓片</h3>'+desc('海图已测 '+chartedPercent()+'% · 海图拓片只能揭开迷雾，追鲸残图须亲自潜水打捞。')+offers;
}
