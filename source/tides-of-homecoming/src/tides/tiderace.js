// Fastest real sail, sampled at 10 Hz. Round only the stored split,
// not the underlying race clock. A damaged ghost never invalidates a PB.
function tideGhost(raw,best,n){
  if(!best||!raw||raw.step!==1)return null;
  const {samples,splits}=raw,frames=1+Math.ceil(best/10);
  if(!Array.isArray(samples)||samples.length!==frames*3||frames>502||
    !samples.every((v,i)=>Number.isInteger(v)&&(i%3===0?abs(v)<=3420:i%3===1?v>=-1380&&v<=6580:v>=0&&v<=629)))return null;
  if(!Array.isArray(splits)||splits.length!==n||
    !splits.every((v,i)=>Number.isInteger(v)&&v>(splits[i-1]||0)&&v<=best)||splits[n-1]!==best)return null;
  return {samples,splits,step:1};
}
function racingSave(raw){
  return {
    wakes:[tideGhost(raw.wakes?.[0],int(raw.galeBest),10),tideGhost(raw.wakes?.[1],int(raw.courseBest),12)],
    crests:int(raw.crests,3),seaSilk:runes(int(raw.crests,3),int(raw.seaSilk,2)-1)?int(raw.seaSilk,2):0,centerBest:arrayOf(2,i=>int(raw.centerBest?.[i],i===0?10:12))
  };
}
function ribbonName(id){return ['海沫','金穗','北辰'][id];}
function ribbonOptions(){
  const s=p.sea;if(!s.crests)return '';
  return '<h3 class="partsHead">竞速尾浪</h3>'+actions(...[0,1,2].filter(i=>!i||runes(s.crests,i-1)).map(i=>command('ribbon',i,ribbonName(i),s.seaSilk===i?'confirm small':'ghost small')));
}
function raceChallenge(gale){
  const s=p.sea,i=gale?0:1,best=gale?s.galeBest:s.courseBest;
  if(!best)return '';
  const won=runes(s.crests,i);
  return row(won?'cup':'wind',gale?'潮锋 · 金穗':'潮锋 · 北辰',
    (gale?'25 秒内跑完，5 次':'32 秒内跑完，6 次')+'高速穿心。'+(won?'已赢得专属尾浪。':'首胜解锁专属尾浪。')+
    '<br>最快 '+(best/100).toFixed(2)+' 秒　穿心最多 '+s.centerBest[i]+' 次',
    command('chaseWake',i,'挑战','ghost small',!!s.cargo));
}
function raceRibbon(id){
  if(!portAction()||id<0||id>2||id&&!runes(p.sea.crests,id-1))return;
  p.sea.seaSilk=id;save();seaStore();
}
function startRecorder(r,view){
  r.old=p.sea.wakes[r.gale?0:1];
  r.best=r.gale?p.sea.galeBest:p.sea.courseBest;
  r.centers=0;r.chain=0;r.split='';r.badgeTime=0;
  r.recorder=wakeRecorder(view);
  r.from={x:view.x,z:view.z,yaw:view.yaw};
  r.radius=hasCharm(3)?12.6:r.sharp?6.8:9.3;
}
function followGhost(r,view,dt){
  const from=r.from;
  r.recorder.advance(r.time,dt,from.x,from.z,from.yaw);
  from.x=view.x;from.z=view.z;from.yaw=view.yaw;
  r.phantom=r.old&&r.time*100<r.best?ghostAt(r.old,r.time,r.best*.1):null;
}
function cutThrough(r,view){
  const q=r.points[r.index];
  const ahead=(q.x-view.x)*sin(view.yaw)+(q.z-view.z)*cos(view.yaw);
  const offset=(q.x-view.x)*cos(view.yaw)-(q.z-view.z)*sin(view.yaw);
  const clean=ahead>=0&&abs(offset)<2.7&&view.speed>=12;
  r.chain=clean?r.chain+1:0;
  if(clean){
    r.centers++;view.wind=clamp(view.wind+.16);audio.play('perfect',604+33*min(6,r.chain));
  }
  const lap=round(100*r.time);
  r.recorder.splits.push(lap);
  const delta=r.old?lap-r.old.splits[r.index]:0;
  r.split=(clean?'穿心'+(r.chain>1?' ×'+r.chain:''):'过门')+(r.old?'　'+(delta>0?'落后 ':delta===0?'持平 ':'领先 ')+(abs(delta)*.01).toFixed(2)+' 秒':'');
  r.badgeTime=r.time+1.14;
}
function storeRace(r,time,record){
  const s=p.sea,i=r.gale?0:1;
  if(record)s.wakes[i]=r.recorder.finish(time/10);
  s.centerBest[i]=max(r.centers,s.centerBest[i]);
  const fresh=r.sharp&&!runes(s.crests,i);
  if(fresh){s.crests|=1<<i;s.seaSilk=i+1;}
  return fresh?'新尾浪 · '+ribbonName(i+1)+'，可在船坞切换':'';
}
function raceStats(r){
  const text=r.sharp?'潮锋 '+r.centers+'/'+r.need+' 穿心':r.gale?'季风峡湾':'逐鲸';
  return text+'　'+r.index+' / '+r.points.length+'　'+(r.limit-r.time).toFixed(1)+' 秒';
}
