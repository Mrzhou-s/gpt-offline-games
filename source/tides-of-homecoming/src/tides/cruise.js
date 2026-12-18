let postalMode=0;
function routeTime(tenths){
  const minutes=floor(tenths/600);
  const seconds=mod(tenths,600)/10;
  return minutes+':'+seconds.toFixed(1).padStart(4,'0');
}
function postalInfo(){
  const record=p.deliveryBest?' · 竞速最佳 '+routeTime(p.deliveryBest):'';
  return '邮路完成 '+p.deliveries+' 次'+record;
}
// Decimetres and hundredths of a radian keep a complete race compact.
// The recorder halves its sample rate on especially long runs.
function wakeRecorder(view){
  const samples=[],splits=[];
  let step=1;
  function append(x,z,yaw){
    samples.push(round(x*10),round(z*10),round(mod(yaw,TAU)*100));
    if(samples.length>10800){
      let write=0;
      for(let j=0;j<samples.length;j+=6){
        samples[write++]=samples[j];samples[write++]=samples[j+1];samples[write++]=samples[j+2];
      }
      samples.length=write;
      step*=2;
    }
  }
  append(view.x,view.z,view.yaw);
  function advance(time,dt,fromX,fromZ,angle) {
    const rotation=mod(view.yaw-angle+PI,TAU)-PI;
    while(samples.length/3*step<=time*10){
      const t=clamp(1+(samples.length*step/30-time)/dt);
      append(lerp(fromX,view.x,t),lerp(fromZ,view.z,t),angle+rotation*t);
    }
  }
  function finish(best){
    if((samples.length/3-1)*step<best)append(view.x,view.z,view.yaw);
    return {step,samples,splits};
  }
  return {advance,finish,splits};
}
function ghostAt(track,time,best){
  const {samples,step}=track;
  const position=clamp(time*10/step,0,samples.length/3-1);
  const i=3*floor(position);
  const j=min(i+3,samples.length-3);
  const start=i/3*step;
  const part=i===j?0:clamp((time*10-start)/min(step,best-start));
  const angle=mod((samples[j+2]-samples[i+2])*.01+PI,TAU)-PI;
  return {x:lerp(samples[i],samples[j],part)*.1,z:lerp(samples[i+1],samples[j+1],part)*.1,
    yaw:samples[i+2]*.01+angle*part};
}
function postalIntro() {
  const race=postalMode===1,safari=postalMode===2;
  const help=safari?safariHelp:activities[8].help;
  const rule=[
    '海图上可点选目的港。送信后在码头附近点「接急件」，挑战限时加奖。集齐六枚邮戳，去鲸歌湾听回信。',
    '首次移动开始计时。依次送达六港，再返回鲸歌湾冲线。穿过青色星光补充风力。',
    '追踪日帆鳐、沉月蛟和星海鲸。调整镜头，让它们舒展时恰好填满取景框。每张照片满分 100，可重拍或保存。'
  ][postalMode];
  const pacer=race&&p.wake?' 青色帆船会重现你最快一趟的航线。':'';
  const label=['升帆起航','开始竞速','寻踪出航'][postalMode];
  const details=safari?'影集完成 '+p.safaris+' 次 · 最佳 '+p.safariBest+' / 300 分':postalInfo();
  const illustration=`<img class="review postalView" alt="" src="${cardImage(safari?'safari':'cruise')}">`;
  panel('鲸海邮路',illustration+tabs(['自由巡航','计时送信','海兽摄影'],postalMode,'postMode')+
    `<b class="accent">${details}</b>`+desc(rule+pacer)+desc(help)+
    actions(safari&&p.portfolio?command('wildbook',0,'翻阅影集'):'',command('start',8,icon(safari?'camera':'sail')+label,'confirm')),'narrow');
}
// A small visibility graph. A route is defined by navigable water, not a
// straight line that would steer players through the centre of an island.
function coastalPilot(){
  const points=postBuoys.slice();
  const across=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  function clear(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],length2=dx*dx+dz*dz;
    if(length2<.0001)return true;
    for(const {x,z,r} of coastlines){
      const u=clamp(((x-a[0])*dx+(z-a[1])*dz)/length2);
      const ox=x-a[0]-dx*u,oz=z-a[1]-dz*u;
      if(u>.0001&&ox*ox+oz*oz<(r+3.39)**2)return false;
    }
    return true;
  }
  for(const {x,z,r} of coastlines) {
    for(let i=0;i<14;i++){
      const t=TAU*i/14;
      const u=x+cos(t)*(r+5.87),v=z+sin(t)*(r+5.87);
      if(Math.hypot(u,v)>121)continue;
      if(coastlines.some(b=>Math.hypot(u-b.x,v-b.z)<b.r+4.32))continue;
      points.push([u,v]);
    }
  }
  const edges=points.map(()=>[]);
  for(let i=0;i<points.length;i++){
    for(let j=0;j<i;j++){
      if(!clear(points[i],points[j]))continue;
      const dist=across(points[i],points[j]);
      edges[i].push([j,dist]);edges[j].push([i,dist]);
    }
  }
  function table(target) {
    const dist=points.map(()=>Infinity),next=points.map(()=>-1),done=new Set();
    dist[target]=0;
    while(done.size<points.length) {
      let best=Infinity,k=-1;
      for(let i=0;i<points.length;i++){
        if(dist[i]<best&&!done.has(i)){k=i;best=dist[i];}
      }
      if(k===-1)break;
      done.add(k);
      for(const [j,length] of edges[k]){
        if(dist[j]<=best+length)continue;
        dist[j]=best+length;
        next[j]=k;
      }
    }
    return {dist,next};
  }
  const tables=postBuoys.map((_,i)=>table(i));
  function plot(start,target) {
    const end=points[target];
    if(clear(start,end))return [end];
    const {dist,next}=tables[target];
    let best=Infinity,k=-1;
    for(let i=0;i<points.length;i++) {
      const cost=across(start,points[i])+dist[i];
      if(cost>=best||!clear(start,points[i]))continue;
      k=i;best=cost;
    }
    if(k<0)return [end];
    const path=[];
    while(k>=0){
      path.push(points[k]);
      k=next[k];
    }
    return path;
  }
  function distance(start,path){
    let d=0;
    for(const point of path){d+=across(start,point);start=point;}
    return d;
  }
  function update(view){
    const here=[view.x,view.z];
    const path=view.path;
    const destination=postBuoys[view.to];
    if(!path||path.at(-1)!==destination||!clear(here,path[0])||
       (path.length>1&&across(path[0],here)<2.4)||
       (path.length>1&&clear(here,destination))){
      view.path=plot(here,view.to);
    }else if(path.length>1&&clear(here,path[1]))path.shift();
    return distance(here,view.path);
  }
  return {update,plot,distance};
}
let harborPilot;
function makePostRoute(){
  const pilot=harborPilot||=coastalPilot();
  const race=postalMode===1,safari=postalMode===2;
  const view={
    x:0,z:-55,yaw:0,speed:0,time:0,lean:0,finale:0,high:false,distance:11.25,
    visited:[],claimed:new Set(),to:0,photo:false
  };
  const renderer=makeBayRenderer();
  if(safari)view.dusk=0;
  const recorder=race?wakeRecorder(view):null;
  const record=race?p.wake:null;
  const previousTime=p.deliveryBest;
  const itinerary=[0,1,4,5,3,2,6];
  let fuel=1,power=0,clock=0,started=false,ended=false,held=null;
  let gateTime=-5,wallTime=-5,letterTime=-3,cheer=0;
  let bearing=0,range=0,atlas=false;
  // Express parcels are optional. Gold is paid once, on returning to the bay.
  let order=null,bonus=0,expressCount=0;
  const freight=[
    ['雾灯的灯芯','灯塔要把最后一艘渔船领回家。'],
    ['一盒星砂糖','赶在钟响前，送到街角的小面包铺。'],
    ['蓝玻璃镜片','星台的观测员今晚要看一场流星雨。'],
    ['风磨的铜钉','磨坊缺一颗铜钉，风车眼看就要停了。'],
    ['萤火灯纸','守夜人想把桥那头的路也照亮。'],
    ['一卷空白乐谱','瀑布下的听泉人，想记下第一声鲸鸣。']
  ];
  function availableJobs(){
    const here=[view.x,view.z];
    return mailPorts.map((port,index)=>{
      const distance=pilot.distance(here,pilot.plot(here,index));
      return {index,distance,seconds:Math.ceil(6+distance*.133),pay:25+5*round(distance/14)};
    }).filter(job=>!view.visited.includes(job.index)).sort((a,b)=>a.distance-b.distance);
  }
  function nearDock(){
    return view.visited.find(i=>Math.hypot(postBuoys[i][0]-view.x,postBuoys[i][1]-view.z)<14);
  }
  function dockMenu(){
    const dock=nearDock();
    if(safari||race||order||dock===undefined||view.to===6||atlas||outcome)return;
    const jobs=availableJobs();
    const choices=jobs.map(job=>{
      const destination=mailPorts[job.index].name;
      const details=freight[job.index][0]+' · '+round(job.distance)+' 米 · '+job.seconds+' 秒';
      return row('letter',destination,details,
        command('acceptMail',job.index,'接单 +'+job.pay,'confirm'),job.index===view.to?'selected':'');
    }).join('');
    const port=mailPorts[dock];
    const header=desc('<b>'+port.name+'</b>　'+port.stamp)+
      desc('选一个目的地，限时送达可在返航后加领金币。超时也能继续投信。');
    menu.name='dispatch';menu.history=[];
    panel('港口急件',header+choices+actions(command('close',0,'继续巡航')),'narrow');
  }
  function sign(index) {
    if(safari||race||order||menu.name!=='dispatch'||nearDock()===undefined)return;
    const job=availableJobs().find(item=>item.index===index);
    if(!job)return;
    order={index,deadline:clock+job.seconds,pay:job.pay};
    view.to=index;
    closeSheet();update();
    audio.play('buy');
    notice(freight[index][1],2.8);
  }
  function chooseOnChart([u,v]){
    if(!race&&!safari&&!order&&view.to!==6){
      const {x,y,unit}=atlasLayout();
      const closest=mailPorts.map(({x:px,z:pz},i)=>{
        const [dx,dz]=postBuoys[i];
        const dist=(a,b)=>Math.hypot(u*W-x-a*unit,v*H-y+b*unit);
        return {i,d:min(dist(px,pz),dist(dx,dz))};
      }).filter(p=>!view.visited.includes(p.i)).sort((a,b)=>a.d-b.d)[0];
      if(closest&&closest.d<=max(18*unit,20*pixels)){
        view.to=closest.i;
        audio.play('bell');
        notice('前往'+mailPorts[view.to].name,1.36);
      }
    }
  }
  panelBar(`${icon(safari?'camera':'letter')} <b id="bayCount"></b><span id="bayTime"></span>`);
  const boost=command('dash',0,icon('wind')+'<span id="boostText">乘风</span>','confirm dash');
  const toggle=command('aerial',0,icon('eye')+'<span id="bayView">俯瞰</span>','glass small');
  const photo=command('seaPhoto',0,icon('camera'),'glass round');
  const atlasButton=command('atlas',0,icon('compass')+'<span id="atlasText">海图</span>','glass small');
  $('special').innerHTML=`<div class="bayTools">${photo}${toggle}${atlasButton}</div>
    <div class="bayGoal glass"><i id="bayArrow">↑</i><b id="bayName"></b><span id="bayRange"></span></div>
    <button id="bayRequest" data-act="requestMail" class="confirm">${icon('letter')}接急件</button>
    <div id="parcelStatus" class="parcel glass">${icon('clock')}<span id="parcelCargo"></span><b id="parcelTime"></b></div>
    <div class="baySpeed">${boost}<div class="rail"><i id="bayPower"></i></div></div>
    <div class="flyHint" id="bayHint"></div>`;
  const camera=safari?makeWildCamera(view,renderer,develop):null;
  const hint=$('bayHint');
  const arrow=$('bayArrow');
  const boostBar=$('bayPower');
  const boostButton=$('special').querySelector('[data-act=dash]');
  const requestButton=$('bayRequest'),freightBar=$('parcelStatus');
  const steeringLabel=arrow.parentElement;
  const viewButton=$('bayView').parentElement;
  const mapButton=$('atlasText').parentElement;
  const snapButton=$('special').querySelector('[data-act=seaPhoto]');
  snapButton.setAttribute('aria-label','保存海景照片');
  function update(){
    if(view.lens)return;
    range=pilot.update(view);
    const [x,z]=view.path[0];
    bearing=mod(Math.atan2(x-view.x,z-view.z)-view.yaw+PI,TAU)-PI;
    arrow.style.transform=`rotate(${bearing}rad)`;
    setLabel('bayRange',round(range)+' m');
    setLabel('bayName',mailPorts[view.to]?.name||'鲸歌湾');
    setLabel('bayCount',view.visited.length+(safari?' / 3':' / 6'));
    setLabel('bayTime',race?routeTime(outcome?.tenths??floor(clock*10)):round(abs(view.speed)*1.94)+' 节');
    boostBar.style.width=fuel*100+'%';
    boostButton.disabled=power>0||fuel<.47;
    setLabel('boostText',power>0?'乘风中':fuel<.47?'蓄力中':'乘风');
    setLabel('bayView',view.high?'船尾':'俯瞰');
    const available=!race&&!safari&&!order&&!atlas&&view.to<6&&nearDock()!==undefined;
    requestButton.hidden=!available;
    freightBar.hidden=!order;
    if(order){
      setLabel('parcelCargo',freight[order.index][0]);
      setLabel('parcelTime',max(0,order.deadline-clock).toFixed(1)+' 秒');
      freightBar.classList.toggle('urgent',order.deadline-clock<=4);
    }
    if(record)view.ghost=clock>0&&!outcome&&clock*10<previousTime?ghostAt(record,clock,previousTime):null;
    const shows=cheer>0;
    steeringLabel.hidden=shows;
    boostButton.parentElement.hidden=shows||atlas;
    viewButton.hidden=shows||!renderer.active();
    mapButton.hidden=shows;
    setLabel('atlasText',atlas?'返回':'海图');
    const controls=!renderer.active()?'海图驾驶 · 按住前行，左右转向':W/H<1?'按住前行 · 左右拖动转向':'按住海面转向前进 · 也可用 WASD 或方向键';
    const chartHelp=race||safari||order||view.to===6?'航行已暂停 · 点击海图返回':'点选岛屿导航 · 点空白处返回';
    const line=shows?'收到鲸歌 · 点击继续':atlas?chartHelp:
      !started?controls:available?'可接急件 · 离港后继续巡航':
      abs(bearing)>1.38?(bearing>0?'向右转舵 →':'← 向左转舵'):
      safari?'驶入金环 · 寻找'+sightings[view.visited.length].name:
      clock<6?'驶入金环送信 · 青星补充风力':view.path.length>1?'跟随引路光标，绕开浅滩':'';
    hint.hidden=!line;
    setLabel('bayHint',line);
  }
  function throttle(){
    if(!power&&fuel>=.47) {
      fuel-=.47;
      power=2.23;
      started=true;
      audio.play('cast');
    }
  }
  function visit(i){
    if(view.visited.includes(i))return;
    if(race&&view.to!==i)return;
    view.visited.push(i);
    fuel=min(1,fuel+.32);
    const port=mailPorts[i];
    letterTime=clock;
    audio.play('pearl',419+view.visited.length*61);
    let stamp=port.name+' · '+port.stamp;
    if(order?.index===i) {
      stamp='急件送达 · 返航奖励 +'+order.pay+' 金币';
      bonus+=order.pay;expressCount++;
      order=null;
    }
    if(race) {
      const split=Math.ceil(clock*10);
      recorder.splits.push(split);
      if(record) {
        const delta=split-record.splits[view.visited.length-1];
        const gap=delta===0?'与最佳持平':(delta<0?'领先 ':'落后 ')+(abs(delta)/10).toFixed(1)+' 秒';
        stamp=port.name+' · '+gap;
      }
    }
    notice(stamp,2.25);
    if(race)view.to=itinerary[view.visited.length];
    else if(!order)view.to=availableJobs()[0]?.index??6;
    if(view.to===6)notice((bonus?'急件奖励 +'+bonus+' · ':'六港通邮 · ')+'去鲸歌湾收听回信',3);
  }
  function develop(marks) {
    view.visited.push(view.to);
    if(marks.length<sightings.length){
      view.to=sightings[marks.length].port;
      fuel=1;
      update();
      notice('下一站 · '+mailPorts[view.to].name,1.62);
      return;
    }
    ended=true;
    const total=marks.reduce((n,s)=>n+s,0);
    const reward=total+view.claimed.size*7;
    const best=p.safariBest<total;
    p.safaris++;
    p.portfolio=camera.collection(p.portfolio);
    p.safariBest=max(total,p.safariBest);
    p.coins+=reward;
    save();audio.play('whalesong');
    const detail=marks.map((n,i)=>sightings[i].name+' '+n).join(' · ');
    finishActivity('cruise',best?'影集新纪录':'海兽影集',total+' / 300',detail,reward,
      '影集保留每只海兽的最高分照片 · 青星 '+view.claimed.size+' 颗');
  }
  function score(){
    const tenths=Math.ceil(clock*10);
    const best=race&&(!p.deliveryBest||tenths<p.deliveryBest);
    if(best){
      p.deliveryBest=tenths;
      p.wake=recorder.finish(tenths);
    }
    p.deliveries++;p.express+=expressCount;
    const reward=180+bonus+view.claimed.size*7+(race?max(30,240-floor(clock*2)):0);
    p.coins+=reward;
    save();clearNotice();
    audio.play('whalesong');
    return {reward,best,tenths};
  }
  let outcome=null;
  function finish(){
    if(!outcome||ended)return false;
    ended=true;
    const {best,tenths,reward}=outcome;
    const heading=race?(best?'刷新纪录':'邮路送达'):'鲸歌回信';
    const report=race?routeTime(tenths):'六港通邮';
    const bonusLine=bonus?' · 急件 '+expressCount+' 份（含 '+bonus+' 金币）':'';
    const summary=`收集青星 ${view.claimed.size} / ${breezeMarks.length}${bonusLine}`;
    const story='信封里传来一声悠长的鲸鸣。信纸上的六座岛，亮成了同一条星河。';
    finishActivity('cruise',heading,report,summary,reward,story);
    return true;
  }
  function ashore(dt) {
    // Project a hull that grazes a coast back onto its tangent. Retain
    // tangential motion, so a player holding forward can slide off a pier.
    for(const {x,z,r} of coastlines) {
      const dx=view.x-x,dz=view.z-z,dist=Math.hypot(dx,dz);
      const limit=r+2.34;
      if(dist>=limit||!dist)continue;
      const overlap=limit-dist;
      view.x+=dx/dist*overlap;view.z+=dz/dist*overlap;
      if(overlap>.48*abs(view.speed)*dt) {
        view.speed*=.56;
        power=0;
        if(clock>wallTime+2.65){
          notice('接近浅滩 · 转舵绕行',1.16);wallTime=clock;
          audio.play('tap');
        }
      }
    }
    const radius=Math.hypot(view.x,view.z);
    if(radius>123) {
      view.x*=123/radius;view.z*=123/radius;
      view.speed*=.72;
      if(clock>wallTime+2.5){
        wallTime=clock;notice('外海风大，转舵返回群岛',1.56);
      }
    }
  }
  function progress(oldZ){
    if(oldZ!==view.z&&(oldZ-11)*(view.z-11)<=0 && abs(view.x)<10.4 && clock>gateTime+6){
      gateTime=clock;
      fuel=1;audio.night('lampOn');notice('穿过沉月桥 · 风力已满',1.6);
    }
    for(const [i,[x,z]] of breezeMarks.entries()){
      if(view.claimed.has(i)||Math.hypot(view.x-x,view.z-z)>2.9)continue;
      view.claimed.add(i);
      fuel=min(1,fuel+.34);
      audio.play('pick',620+view.claimed.size*19);
    }
    for(const [i,[x,z]] of postBuoys.entries()){
      if(Math.hypot(view.x-x,view.z-z)>5.88)continue;
      if(safari){
        if(view.to!==i)continue;
        held=null;power=0;view.speed=0;view.lean=0;
        camera.open();
        return;
      }
      if(i<6)visit(i);
      else if(view.to===6&&!outcome) {
        outcome=score();cheer=p.motion?.8:6.46;
        view.speed=0;view.high=false;atlas=false;held=null;
      }
    }
  }
  function tick(dt) {
    if(ended)return;
    view.time+=dt*(p.motion?.39:1);
    if(view.lens){camera.tick(dt);return;}
    if(safari)view.dusk=lerp(view.dusk,sightings[view.visited.length].dusk,min(1,dt*.438));
    if(cheer>0){
      cheer-=dt;
      if(cheer<=0){finish();return;}
      const animal=whaleOrbit(view.time);
      const heading=Math.atan2(animal.x-view.x,animal.z-view.z);
      view.yaw+=(mod(heading-view.yaw+PI,TAU)-PI)*min(1,dt*3.4);
      view.distance=lerp(view.distance,18,min(1,dt*1.95));
      view.finale=lerp(view.finale,1,min(1,dt*2.75));
      update();return;
    }
    if(atlas)return;
    const offset=held?held[0]-.5:0;
    const steering=held?Math.sign(offset)*clamp((abs(offset)-.067)*3.64):horizontal();
    const drive=held?1:-vertical();
    if(drive||steering)started=true;
    if(started)clock+=dt;
    if(order&&clock>order.deadline) {
      order=null;
      audio.play('lost');
      notice('急件超时 · 仍可投信盖戳',1.93);
    }
    fuel=min(1,fuel+dt*.072);
    power=max(0,power-dt);
    const oldYaw=view.yaw,oldX=view.x,oldZ=view.z;
    view.yaw=mod(view.yaw+dt*steering*(abs(view.speed)>13?1.36:1.97),TAU);
    view.lean=lerp(view.lean,steering*-.176,min(1,dt*4.6));
    if(drive<0)power=0;
    const turning=held&&abs(steering)>.78&&view.speed>=0&&power<=0;
    const target=drive<0?-6.1:power>0?22:turning?7.5:drive*12.3;
    view.speed=lerp(view.speed,target,1-Math.exp(-dt*(drive?2.3:3.2)));
    view.x+=dt*view.speed*sin(view.yaw);view.z+=dt*view.speed*cos(view.yaw);
    ashore(dt);
    if(started)recorder?.advance(clock,dt,oldX,oldZ,oldYaw);
    progress(oldZ);
    update();
  }
  function paint(c){
    if(view.lens){camera.paint(c);return;}
    if(atlas){
      postalFallback(c,view);
      return;
    }
    const spatial=renderer.paint(c,view);
    if(view.photo)return;
    if(spatial&&cheer<=0) {
      const r=min(H*.125,W*.096,113*pixels);
      const pad=max(W*.024,16*pixels);
      drawAtlas(c,pad+r,H-r-max(H*.049,24*pixels),r,view,true);
    }
    if(clock-letterTime<1.32&&!p.motion)skyBloom(c,view.time);
    if(cheer>0&&!p.motion) {
      skyBloom(c,view.time);
      lanternFest(c,view.time);
    }
  }
  function button(name,id){
    if(view.lens)return camera.button(name,id);
    if(cheer&&name!=='seaPhoto'){finish();return;}
    if(name==='requestMail')return dockMenu();
    if(name==='acceptMail')return sign(id);
    if(name==='dash'){atlas=false;throttle();}
    if(name==='aerial'){atlas=false;view.high=!view.high;}
    if(name==='atlas'){atlas=!atlas;held=null;clearNotice();}
    if(name==='seaPhoto'){
      atlas=false;
      view.photo=true;paint(ctx);view.photo=false;takePhoto('鲸海邮路');notice('海景已保存',1.32);
    }
    update();
  }
  function press(pos){
    if(view.lens)return pos?camera.press(pos):camera.shutter();
    if(cheer>0){finish();return;}
    if(atlas){if(pos)chooseOnChart(pos);atlas=false;update();return;}
    if(!pos)throttle();
    else held=pos;
  }
  function key(e){
    if(e.repeat)return;
    if(view.lens)return camera.key(e.code);
    if(e.code==='KeyC')button('aerial');
    if(e.code==='KeyM')button('atlas');
    if(e.code==='KeyF')button('seaPhoto');
    if(e.code==='KeyE')button('requestMail');
  }
  update();
  return {
    paint,tick,button,press,key,resize:renderer.resize,stop:renderer.stop,
    move(pos){
      if(view.lens)camera.move(pos);
      else if(held)held=pos;
    },
    zoom(step){
      if(!view.lens)return false;
      camera.button('lensZoom',step);
      return true;
    },
    release(){held=null;camera?.release();},
    settle:finish
  };
}
