// A cast uses the water-plane intersection of the player's ray. Fish keep
// swimming through the cast, so the player can lead them or drift the lure.
function castBearing(view){
  let best=-Infinity,angle=view.yaw;
  for(let i=-12;i<=12;i++){
    const a=view.yaw+i*PI/12;
    let score=14-abs(i)*.59;
    for(const q of waterEdge){
      const d=seaDist(q,view);
      if(d>q.r+32)continue;
      const by=bearingOf(view,q)-a;
      const along=cos(by)*d,across=abs(sin(by))*d;
      if(along<0)continue;
      const gap=across-q.r;
      if(gap<8)score-=min(19,27-min(27,along-q.r))*clamp((9-gap)/8);
    }
    for(const [id,q] of tideLocks.entries()){
      if(runes(p.sea.open,id))continue;
      if(seaDist(q,view)<24&&abs(wrapSea(bearingOf(view,q)-a))<1.27)score-=22;
    }
    if(score>best){best=score;angle=a;}
  }
  return angle;
}
function rodAndLine(c,aim,t,cast,bend,steer,night,spool,hanging){
  const u=min(W,H),s=u/840;
  c.save();
  const rootX=W*.78+steer*u*.136,rootY=H+32*s;
  const tipX=lerp(W*.543,aim[0],.37)+steer*u*.21+u*(.006*sin(t*1.6)+.04*cast);
  const tipY=H*(.26+.204*bend-.234*cast)+u*(.01*sin(t*1.7)+.006*bend*sin(t*19.1)+(p.motion?0:bend*bend*.01*sin(t*69.5)));
  const a0=[rootX,rootY],a1=[lerp(rootX,tipX,.29)+49*bend*s,H*.672-90*s*cast],
    a2=[lerp(rootX,tipX,.68)+s*124*bend,H*.216-s*(136*bend+92*cast)],a3=[tipX,tipY];
  const sample=r=>[0,1].map(j=>(1-r)**3*a0[j]+3*(1-r)**2*r*a1[j]+3*(1-r)*r*r*a2[j]+r**3*a3[j]);
  // Teak gunwale and its brass rub strip.
  const lip=H*.963;
  for(let i=0;i<4;i++){
    const y=lip+i*14*s;
    curve(c,[-.01*W,y+34*s,W*.45,y-53*s,W*1.02,y+37*s],['#281b2d','#e4a661','#8e4732','#492b2b'][i],s*[38,26,23,18][i]);
  }
  const guides=[];
  const brass=night?'#ffd387':'#ffe09b';
  for(let i=0;i<60;i++){
    const r=i/60,b=(i+1)/60;
    const [x,y]=sample(r),[x1,y1]=sample(b);
    const theta=Math.atan2(y1-y,x1-x),dx=-sin(theta),dy=cos(theta);
    const width=s*(2.62+(1-r)**1.53*14.4)*(i<13?1.93:1);
    const handle=i<13;
    const lip=[9,10,12,13,14,16,27,28,39,40,48,54,59].includes(i);
    const gold=lip&&![10,13,27,39].includes(i);
    const shades=gold?['#8f491f','#e99936','#fff6bc','#c18439','#683418']:
      lip?['#480f36','#ab2623','#ffa240','#c72920','#5d1937']:
      handle?['#1a1023','#673426','#b36238','#853121','#211625']:
      ['#071628','#0d2538','#297586','#143651','#060f21'];
    const paint=linear(c,x-width*dx/2,y-width*dy/2,x+width*dx/2,y+width*dy/2,...shades);
    c.lineCap='butt';
    curve(c,[x-dx*.2,y-dy*.2,x1+2.3*s*cos(theta),y1+2.3*s*sin(theta)],paint,width);
    if(handle&&!lip)curve(c,[x-dx*width*.45,y-dy*width*.45,x1+dx*width*.45,y1+dy*width*.45],'#1a1229a8',2.2*s);
    if([16,28,40,48,54,59].includes(i)){
      const radius=(1-r)*8.47*s+2.25*s;
      const gx=x-dx*(width*.5+radius*1.45),gy=y-dy*(width*.5+radius*1.45);
      curve(c,[x+7*s*cos(theta),y+7*s*sin(theta),gx,gy],'#311d36',radius*.47);
      oval(c,gx,gy,radius,radius*.54,null,'#171e2e',s*3,theta+PI/2);
      oval(c,gx,gy,radius,radius*.54,null,brass,s*1.31,theta+PI/2);
      guides.push([gx,gy]);
    }
  }
  c.lineCap='round';c.lineJoin='round';
  const [hx,hy]=sample(.134);
  c.save();c.translate(hx-29*s,hy+4*s);c.scale(s,s);c.rotate(-.25);
  const metal=linear(c,-34,-22,6,26,'#4f3e42','#ffbb59','#fff0ba','#d98d41','#743225');
  curve(c,[0,11,28,0],'#112e42',17);
  oval(c,-7,0,31,29,'#161a27',metal,5);
  oval(c,-7,0,24,22,'#213d4a','#d48c48',2);
  for(let j=0;j<10;j++){
    const a=j*TAU/10+spool;
    oval(c,-7+cos(a)*18,sin(a)*16,3.2,3.2,'#091528');
  }
  const handX=-7+cos(spool)*32,handY=sin(spool)*30;
  curve(c,[-7,0,handX,handY],metal,7);
  oval(c,-7,0,8,8,metal);
  oval(c,handX,handY,11,8,'#7d442e','#ffca85',1.3);
  c.restore();
  const tail=hanging?[tipX-13*s+sin(t*3)*u*.023,tipY+u*.144]:aim;
  const tied=guides.at(-1);
  for(const [col,width] of [['#04192788',3.2],['#f9efccdc',1.45]]){
    c.beginPath();c.moveTo(hx-19*s,hy-13*s);
    for(const pos of guides)c.lineTo(...pos);
    c.quadraticCurveTo((tied[0]+tail[0])/2+.018*u*(1-bend),lerp(tied[1],tail[1],.59)+.085*u*(1-bend),...tail);
    c.strokeStyle=col;c.lineWidth=max(.7,width*s);c.stroke();
  }
  if(hanging){
    c.translate(...tail);c.scale(s,s);
    oval(c,0,0,5,11,'#ff6138','#471829',1.2);
    curve(c,[-4,0,4,0],'#fff3ae',4);
    stroke(c,'M0 9 V24 Q0 34 -6 31 Q-10 29 -7 24','#f8ebb6',2.2);
  }
  c.restore();
}
function boatShoal(ids,layers,bait,rng=Math.random){
  const fish=ids.map(({id,n})=>{
    const tier=species[id].tier,track=p.focus===id+1;
    const move=surgePattern(id)[0];
    const depth=move==='dive'?.84:move==='leap'?.14:move==='drift'?.61:.34;
    const weight=odds[bait][tier]*scented(id)*(p.records[id].n?1:1.41);
    return {id,n,tier,track,depth,weight};
  }).filter(q=>q.weight>0);
  const repeats=new Map();
  return layers.map((layer,i)=>{
    const weights=fish.map(q=>q.weight*(1-.71*abs(q.depth-layer))*
      (q.tier>=2?.39:.57)**(repeats.get(q.id)||0));
    let roll=rng()*weights.reduce((a,b)=>a+b,0);
    const tracked=i===1?fish.find(q=>q.track):null;
    const selection=tracked||fish[max(0,weights.findIndex(w=>(roll-=w)<0))];
    repeats.set(selection.id,(repeats.get(selection.id)||0)+1);
    return {id:selection.id,n:selection.n};
  });
}
function makeAngler(view,spot,leave){
  const sea=p.sea,controls=$('special'),ground=grounds[spot];
  const night=ground?.night||view.dusk>.6;
  const heading=castBearing(view);
  const flock=sighting('birds');
  const home=ground||{name:flock?'白翅猎场':seaRegion(view),ids:night?[12,16,14]:view.z>268?[4,8,9]:[0,1,2]};
  const waterCell=ground?spot:8+floor((view.x+360)/30)+24*floor((view.z+150)/30);
  const winch=upgrade(4),sonar=upgrade(3),kit=rigState();
  let pressPoint=null,power=0,soft=false,spooked=0,lureSpeed=0,bait=0,shoalBait=0,chummed=false;
  let moveType='',sequence=0,totalBurst=0,surgeSide=1,pressedLow=0,pushDown=false;
  const tint=night?'#69ffee':'#fff4ab';
  const relaxed=p.relax;
  let time=0,elapsed=0,mode='aim',holding=false,mouseSide=0,light=night?1:0;
  let swimTime=rand(2,12),fins=[],cursor=[.48,.576],float={x:0,z:9},trace=null,stir=0;
  let caughtFish=null,teaser=0,hookAt=0,windowTime=0,result=null;
  let progress=.12,tension=.4,risk=0,loose=0,strain=0,reel=0,spool=0;
  let dart=0,direction=0,desired=0,branch=0,kick=0,flash=0,focus=0;
  let duration=0,drift=null,holdStart=null,phaseTime=0,actionHint='';
  const dx=sin(heading),dz=cos(heading);
  const lens={yaw:heading,tilt:.273,zoom:1};
  view.lens=lens;
  const side=()=>horizontal()||mouseSide;
  const project=(q,raise=0)=>bayCamera(view,W,H).screen(view.x+dx*q.z+dz*q.x,raise,view.z+dz*q.z-dx*q.x);
  function unproject([x,y]){
    const {lens:[u,v]}=bayCamera(view,W,H);
    const pitch=lens.tilt;
    const groundRay=(2*y-1)/v;
    const d=3.38/max(.01,sin(pitch)+groundRay*cos(pitch));
    return {x:clamp((2*x-1)*d/u,-12,12),z:clamp(d*(cos(pitch)-groundRay*sin(pitch)),3.45,22)};
  }
  function resize(){
    lens.zoom=clamp(.93/max(.52,W/H*1.36),1,1.46);
  }
  // Each swimmer navigates toward a point, probes the bait, or flees disturbance.
  function shoals(){
    let picks=home.ids.map((id,n)=>({id,n})).filter(f=>!sealedFish(f.id));
    if(!picks.length)picks=[{id:night?12:0,n:-1}];
    if(flock&&!driftSpent(flock)&&flock.day===localDay())flockPicks(picks);
    if(silverShoal()){
      const bonus=night?18:6;
      if(!picks.some(q=>q.id===bonus))picks.push({id:bonus,n:-1});
    }
    const slots=W/H<.91?3:4;
    const depth=slots===3?[5.65,8.12,12.73]:[5.18,7.23,9.48,13.52];
    shoalBait=p.bait===2&&!picks.some(q=>species[q.id].tier>=2)?0:p.bait;
    // A cast, a new patch of water, or a new day brings a fresh school.
    const rng=seedRandom(Math.imul(p.casts+1,2531011)^Math.imul(waterCell+1,13613)^Math.imul(localDay(),9737333));
    const choices=boatShoal(picks,depth.map(z=>clamp((z-5)/8.5)),shoalBait,rng);
    const fx=bayCamera(view,W,H).lens[0];
    fins=choices.map((choice,i)=>{
      const z=depth[i],a=rand(0,TAU),dir=i%2?1:-1;
      const x=rand(-.66,.66)*min(7.6,z*.61/fx);
      return {...choice,z,theta:a,x,vx:dir*.48,vz:0,dir,sign:dir,rate:rand(.7,1.3),lit:1+(i%2),row:i,
        origin:z,gx:x+dir*1.4,gz:z,decision:rand(.24,1.86),spook:0,dwell:0,investigate:0,rest:0};
    });
    if(night)light=fins[0].lit;
  }
  // One range model for fish and the sight. This only reads the water now:
  // during the 0.59 s in flight fish keep swimming. No tracking or auto-hook.
  function scentRadius(f,kind,quiet,fed){
    const tier=species[f.id].tier;
    return (1.71+.156*sonar-.168*tier)*kit.lure*kit.float(f.origin>9,night)*
      (quiet?1.22:1)*(fed?1.7:1)*(relaxed?1.49:1)*(kind===1?1.15:kind===2?1.25:1);
  }
  const splashRadius=(f,quiet)=>quiet?.15:.455+.052*species[f.id].tier;
  const softCast=()=>power>=.49&&power<=.72;
  function reachableCast(point,pos){
    const q=project(pos);
    return abs(q[1]/H-point[1])<=.045&&abs(q[0]/W-point[0])<=.025;
  }
  function readWater(point){
    const pos=unproject(point);
    if(!reachableCast(point,pos))return null;
    const quiet=softCast(),fed=sea.baited&&sea.chum>0;
    // Warn about a splash first. In a shoal return the nearest affected fish,
    // never a prediction: the school remains free to turn during flight.
    let cue=null;
    for(const f of fins){
      const d=seaDist(f,pos);
      const signal=d<splashRadius(f,quiet)?-1:
        (!night||light===f.lit)&&d<scentRadius(f,shoalBait,quiet,fed)?1:0;
      if(signal&&(!cue||signal<cue.signal||(signal===cue.signal&&d<cue.d)))cue={f,signal,d};
    }
    return cue;
  }
  function swimFins(dt){
    const fx=bayCamera(view,W,H).lens[0],drifting=mode==='drift';
    let taker=null,best=1e9;
    for(const f of fins){
      if(caughtFish===f)continue;
      const tier=species[f.id].tier,range=min(7.9,f.z*.77/fx);
      f.decision-=dt;f.rest-=dt;f.spook-=dt;
      const d=seaDist(f,float),match=!night||light===f.lit;
      const lure=scentRadius(f,bait,soft,chummed);
      if(drifting&&f.spook<=0&&((elapsed<.105&&d<splashRadius(f,soft))||d<.98&&lureSpeed>3.07&&!soft)){
        f.spook=.62+.09*tier;f.dwell=0;f.rest=0;
        f.gx=clamp(f.x+(Math.sign(f.x-float.x)||1)*rand(1.7,4.3),-range,range);
        f.gz=f.origin+(Math.sign(f.z-float.z)||1)*.76;
        f.decision=f.spook+.25;spooked=.85;
      }
      const curious=drifting&&elapsed>.18&&match&&d<lure&&f.spook<=0;
      if(f.decision<=0){
        f.decision=rand(1.08,3.7);f.rest=Math.random()<.41?rand(.24,1.2):0;
        f.gx=rand(-.97,.97)*range;f.gz=f.origin+rand(-.69,.79);
      }
      let gx=f.gx,gz=f.gz,rate=f.rest>0?.07:f.rate*(1+.13*tier);
      if(f.spook>0)rate=3.88;
      if(curious){
        f.investigate=min(1,f.investigate+dt*1.78);
        rate=1.52*f.investigate+.31;
        gx=float.x+.13*sin(f.theta);gz=float.z+.11*cos(f.theta);
        if(d<.55&&lureSpeed<2.09)f.dwell+=dt;else f.dwell*=Math.exp(-dt*3);
        if(f.dwell>(.18+tier*.076)*(soft?.68:1)&&d<best){best=d;taker=f;}
      }else{
        f.dwell=0;f.investigate=max(0,f.investigate-dt*2);
      }
      const len=Math.hypot(gx-f.x,gz-f.z);
      const v=rate/max(.5,len)*(relaxed?.87:1),a=1-Math.exp(-dt*(f.spook>0?9:3.62));
      f.vx=lerp(f.vx,(gx-f.x)*v,a);f.vz=lerp(f.vz,(gz-f.z)*v,a);
      f.x=clamp(f.x+dt*f.vx,-range*1.22,range*1.22);f.z=clamp(f.z+dt*f.vz,3.56,19.07);
      if(abs(f.vx)>.05)f.dir=Math.sign(f.vx);
      f.sign=lerp(f.sign,f.dir,1-Math.exp(-dt*7.5));
      f.theta+=dt*(1.16+Math.hypot(f.vx,f.vz)*2.17);
    }
    if(taker)approach(taker);
  }
  function announceRig(){
    const el=$('baitNow');
    if(!el)return;
    el.textContent=baits[p.bait].name+(p.bait?' ×'+p.stock[p.bait]:'');
    const m=$('chumNow');
    m.textContent=(sea.baited?'收窝':'打窝')+' ×'+sea.chum;
    m.hidden=m.disabled=!sea.chum;m.classList.toggle('active',sea.baited);
  }
  // Hover, short casts, keyboard and touch share one patch of water.
  const aimPoint=(x,y)=>[clamp(x,.025,.975),clamp(y,.355,.82)];
  function chargeAim(){
    const pt=pressPoint||cursor;
    power=1-abs(mod(max(0,elapsed-.19)/1.12,2)-1);
    const dz=.135*power;
    return aimPoint(pt[0],pt[1]-dz);
  }
  const lampTip=()=>light===1?'青灯':'金灯';
  function lamps(){
    return night?command('anglerLamp',0,lampTip()+' · L','glass small'):'';
  }
  function hud(){
    controls.innerHTML=`<div class="castTop">
      ${command('quitRod',0,icon('back')+' 收竿','glass small')}
      <div class="rodPlace">${icon(night?'moon':'sun')} ${home.name}</div>
      ${lamps()}</div>
      <div id="quickBait">${command('swapBait',0,'鱼饵','glass small')}${command('primeChum',0,'打窝','glass small')}</div>
      <div class="pullUI" id="pullUI" hidden><div id="rodPhase"></div>
        <div class="gaugeBar"><label>张力</label><span class="tensionTrack"><i id="lineNeedle"></i></span></div>
        <div class="gaugeBar"><label>收线</label><span><i id="reelFill"></i></span></div>
      </div>
      <div class="rodHint"><b id="rodAction"></b><span id="rodDetail"></span></div>
      <div id="rodResult" hidden></div>`;
    controls.querySelector('[data-act="swapBait"]').id='baitNow';
    controls.querySelector('[data-act="primeChum"]').id='chumNow';announceRig();actionHint='';
  }
  function hint(title,text=''){
    if(actionHint===title+text)return;
    actionHint=title+text;
    $('rodAction').textContent=title;$('rodDetail').textContent=text;
    $('rodAction').classList.toggle('hookNow',mode==='bite'||risk>.1);
  }
  function aimHint(){
    const cue=night?'渔灯匹配鱼影 · 准星变红会惊鱼':'金圈可诱鱼，红叉易惊鱼 · 点按短抛，长按蓄力';
    hint(ground?'把钩抛到鱼影前方':'离岸自由钓 · 寻找鱼影',cue);
  }
  function reset(){
    mode='aim';elapsed=0;trace=drift=holdStart=null;reel=0;desired=0;holding=false;mouseSide=0;
    cursor=[.48,.57];result=null;spool=0;strain=0;teaser=0;
    caughtFish=null;progress=.12;tension=.4;risk=0;loose=0;kick=0;branch=0;
    flash=0;duration=0;focus=0;stir=0;direction=0;phaseTime=0;
    soft=pushDown=chummed=false;power=pressedLow=lureSpeed=sequence=spooked=0;moveType='';pressPoint=null;
    shoals();swimFins(0);hud();aimHint();
  }
  function lost(why){
    audio.hum(0,false);mode='lost';elapsed=0;holding=false;mouseSide=0;
    p.chain=0;save();audio.play('lost');
    $('pullUI').hidden=true;
    hint(why,'点水面或按空格，再试一次');
  }
  function cancelCast(outside=false){
    mode='aim';elapsed=0;pressPoint=null;power=0;
    if(outside)hint('瞄准水面上的游鱼','鱼影移动时，朝前方稍抛一点');
    else aimHint();
  }
  function cast(pt){
    if(!catchCapacity()){back();return;}
    const hit=pt||cursor;
    const mark=unproject(hit);
    if(!reachableCast(hit,mark))return cancelCast(true);
    bait=shoalBait;chummed=sea.baited&&sea.chum>0;spendBait(bait);
    if(bait!==p.bait&&p.bait===2)notice('这里没有稀有鱼 · 已改用小蚯蚓，保留星光饵');
    soft=softCast();
    $('quickBait').hidden=true;
    float=mark;mode='cast';elapsed=0;
    audio.play('cast');p.casts++;save();hint('抛竿');
  }
  function approach(f){
    caughtFish=f;
    mode='nibble';elapsed=0;
    const tier=species[f.id].tier;
    const tries=floor(rand(1,tier>=2||night?4:3));
    teaser=tries;
    hookAt=rand(.89,1.38)+tries*.61;
    windowTime=(.613-tier*.065+(.012*sonar)+kit.alarm+(night?p.gear[2]*.014:0)+(soft?.045:0))*(night?.84:1)*(relaxed?1.44:1);
    trace={x:f.x,z:f.z};
    hint('鱼在试饵','浮漂轻晃时等一等，猛沉才扬竿');
  }
  function bite(){
    elapsed=0;mode='bite';flash=1;
    audio.play('bite');hint('扬竿！','立刻点击或按空格');
  }
  function pull(){
    const tier=species[caughtFish.id].tier;
    mode='fight';elapsed=0;holding=true;phaseTime=0;
    branch=rand(0,TAU);dart=1.52;direction=0;
    duration=relaxed?39:29+tier*3;
    $('pullUI').hidden=false;audio.play('splash');
    hint('按住收线，张力过高就松手','鱼往一侧冲刺时，向反方向扳竿');
  }
  function landed(){
    mode='reward';elapsed=0;holding=false;audio.hum(0,false);
    const f=species[caughtFish.id],book=p.records[f.id],tier=f.tier;
    const ratio=clamp(.17+Math.random()*.69+.16*focus/max(1,reel));
    const length=round(lerp(f.min,f.max,ratio)*10)/10;
    const first=!book.n,perfect=strain<.16&&focus/max(reel,1)>.61;
    const sparkle=Math.random()<(perfect?.14:.039)+homeGlint();
    const reward=[38,65,112,157][tier]+round(20*ratio)+(perfect?24:0)+(sparkle?85:0)+(first?25:0);
    p.total++;p.chain++;p.bestChain=max(p.chain,p.bestChain);p.schools+=Number(spot>=0);
    p.perfect+=Number(perfect);
    if(first)lastDiscovery=f.id;
    if(p.focus===f.id+1){p.focus=p.aimMiss=0;}
    book.n++;book.best=max(book.best,length);book.glint||=sparkle;
    keepCatch(f,length,reward,perfect,sparkle);
    if(flock&&takeDrift(flock))sea.birds++;
    if(spot>=0&&caughtFish.n>=0)sea.catchBook[spot]|=1<<caughtFish.n;
    result={fish:f,length,first,reward,perfect,sparkle};
    save();
    audio.play(tier>1||sparkle?'rare':'win');
    $('pullUI').hidden=true;
    $('rodAction').parentElement.hidden=true;
    const panel=$('rodResult');
    panel.hidden=false;
    const title=[first?'新图鉴':'',levels[tier],perfect?'完美控线':'',sparkle?'闪光':''].filter(Boolean).join(' · ');
    panel.innerHTML=`<small>${title}</small><img src="${portraitURL(f.id)}" alt=""><h2>${f.name}　${length} cm</h2>
      <p>已入活水舱 ${sea.hold.length}/${holdSize()} · 靠港出售、烹饪或送展</p>
      ${actions(command('freeFish',0,'放流','ghost'),command('landFish',0,isFull()?'收竿':'继续钓','confirm'))}`;
  }
  function handleCatch(release){
    if(!result)return;
    const msg=release?releaseCatch(sea.hold.length-1):'已入舱 · '+result.fish.name;
    save();result=null;
    if(isFull()){view.lens=null;leave();}
    else reset();
    notice(msg,1.72);
  }
  function fight(dt){
    const fish=species[caughtFish.id],tier=fish.tier,strength=tier+(night?.44:0);
    const pattern=surgePattern(fish.id),next=pattern[sequence%pattern.length];
    phaseTime+=dt;dart-=dt;
    if(dart<=0){
      if(!moveType){
        moveType=next;sequence++;
        surgeSide=(Math.random()>.5?1:-1);
        dart=({dash:1.6,leap:1.24,dive:1.69,drift:1.18,double:2.16})[moveType]+.055*tier;
        if(relaxed)dart*=1.2;
        totalBurst=dart;pressedLow=0;
        kick=.71+strength*.15;audio.play(moveType==='dive'?'pop':'splash');
      }else{
        if(moveType==='leap'&&pressedLow<.21&&!relaxed)return lost('洗鳃脱钩 · 鱼跃起时按住 S 或向下拖');
        moveType='';dart=rand(1.12,1.91)-.113*tier;
      }
      phaseTime=0;branch+=1.32;
    }
    const dive=moveType==='dive',leap=moveType==='leap',drifting=moveType==='drift';
    const low=vertical()>0||pushDown;
    if(leap&&low)pressedLow+=dt;
    const promptLow=leap&&pressedLow<.24;
    direction=moveType==='dash'?surgeSide:moveType==='double'?(dart>totalBurst*.5?1:-1)*surgeSide:0;
    desired=-direction;
    const turn=side(),braced=desired!==0&&turn===desired;
    const wrong=direction!==0&&turn===direction;
    const envelope=smooth(clamp(phaseTime/.355))*smooth(clamp(dart/.31));
    const surge=direction?envelope:0;
    const force=surge*(braced?.091:wrong?.92:.62)*(.92+.15*strength)
       +(dive?envelope*(.55+.04*tier):leap?-.118:drifting?-.14:0);
    const win=holding?(.392+.031*strength)*kit.brake*(1-.039*winch):-(dive?.771*kit.slip:.64);
    const pull=force*kit.pull(tier)+.047*sin(elapsed*3.15+branch);
    tension=clamp(tension+dt*(win+pull)*(relaxed?.74:1));
    if(holding){
      const good=tension>.242&&tension<.787;
      const rate=(.192-.025*strength)*(1+.052*winch)*kit.speed*kit.reel(tier)*(relaxed?1.32:1);
      progress+=dt*rate*(good?1:.17)*(direction?braced?1.55:.07:dive?.06:leap?(low?1.47:.15):drifting?1.39:1);
      reel+=dt;
      if(good&&(!direction||braced)&&!dive)focus+=dt;
      if(floor(spool/1.52)!==floor((spool+dt*9)/1.52))audio.play('reel',390+tension*621);
      spool+=dt*9;
    }else{
      progress-=dt*(direction&&!braced?.107:dive?.039:.018);
      spool-=dt*(direction?6:1.3);
    }
    if(direction&&!braced)progress-=dt*surge*(wrong?.161:.068);
    if(dive&&holding&&phaseTime>.4)progress-=dt*.073;
    if(tension>.941){risk+=dt;strain+=dt;}else risk=max(0,risk-2.27*dt);
    loose=tension<.04?loose+dt:max(0,loose-3*dt);
    progress=clamp(progress,0,promptLow?.986:1);
    const x=(direction*3.5+.92*sin(branch+elapsed*2.3))*(1-progress*.79);
    float.x=lerp(float.x,x,1-Math.exp(-dt*3.53));
    float.z=lerp(float.z,lerp(13.2,4.33,progress)+.5*sin(elapsed*2)+(dive?1.8:0),1-Math.exp(-dt*2.13));
    audio.hum(tension,holding);
    if(risk>max(.235,(relaxed?.67:.364)+.024*winch+kit.safe))return lost('线被拉断了，进红区前先松手');
    if(loose>(relaxed?1.87:1.08))return lost('鱼线松了，保持一点张力');
    if(elapsed>duration)return lost('鱼游远了，反向扳竿能更快收线');
    if(progress>=1)return landed();
    $('lineNeedle').style.left=tension*100+'%';
    $('reelFill').style.width=progress*100+'%';
    const prompt=desired===0?'':desired<0?'向左扳竿　← A':'向右扳竿　D →';
    const cue=moveType?surgeLabels[moveType]:dart<.69?'将要'+surgeLabels[next]:'控线';
    setLabel('rodPhase',cue+'　·　'+Math.ceil(duration-elapsed)+' 秒');
    if(promptLow)hint('洗鳃！向下压竿','按住 S / ↓ 或向下拖动，防止脱钩');
    else if(dive&&tension>.285)hint('深潜 · 松手泄力！','让鱼游一段，张力低时短按');
    else if(tension>.796)hint('松手放线！',prompt||'回到青色区再按');
    else if(tension<.18)hint('按住收线！',prompt);
    else if(direction)hint(braced?'稳住！反拉加速':prompt,braced?'在青色区按住收线':'向箭头方向拖动，或按对应方向键');
    else if(leap)hint('压竿成功 · 继续收线','保持在青色区');
    else if(!moveType&&dart<.68)hint('准备 · '+surgeLabels[next],
      next==='dive'?'即将深潜，提前松线':next==='leap'?'即将跃水，按住 S 或向下拖':next==='drift'?'趁水势回收':'观察箭头，及时扳竿');
    else hint('按住收线，进红区前松开','保持在青色区域');
  }
  function tick(dt){
    time+=dt;elapsed+=dt;swimTime+=dt;
    kick=max(0,kick-dt*1.53);flash=max(0,flash-dt*2.6);
    swimFins(dt);
    if(mode==='aim'){
      if(elapsed>=2.2&&elapsed-dt<2.2)aimHint();
      const h=horizontal(),v=vertical();
      if(h||v)cursor=aimPoint(cursor[0]+h*dt*.49,cursor[1]+v*dt*.34);
    }
    if(mode==='windup'){
      chargeAim();
      if(elapsed>.17)hint(power>=.49&&power<=.72?'轻落窗口 · 松手！':'蓄力抛竿　'+round(power*100)+'%','金区着水不易惊鱼 · 按住可往返瞄准');
      if(!pressPoint&&horizontal())cursor=aimPoint(cursor[0]+horizontal()*dt*.49,cursor[1]);
    }
    if(mode==='cast'&&elapsed>=.59){
      audio.play('splash');mode='drift';elapsed=0;stir=.48;
    }
    if(mode==='drift'){
      stir=max(0,stir-dt);spooked=max(0,spooked-dt);
      const oldX=float.x,oldZ=float.z;
      if(drift){
        const a=unproject(drift);
        float.x=lerp(float.x,a.x,min(1,dt*1.86*kit.move));float.z=lerp(float.z,a.z,min(1,dt*1.86*kit.move));
      }else{
        float.x=clamp(float.x+dt*(horizontal()*2.26*kit.move+.125*sin(time)),-11,11);
        float.z=clamp(float.z-vertical()*dt*3.35*kit.move,3.61,19.6);
      }
      lureSpeed=lerp(lureSpeed,Math.hypot(float.x-oldX,float.z-oldZ)/max(dt,.001),min(1,dt*7));
      const close=fins.reduce((a,b)=>seaDist(float,a)<seaDist(float,b)?a:b);
      const best=seaDist(float,close),match=!night||light===close.lit;
      const ttl=(relaxed?13:8.25)+.38*sonar;
      if(elapsed>ttl)return lost('空竿了，先看鱼的动向，再缓慢移饵');
      if(!match&&best<2.25)hint('换成'+(close.lit===1?'青灯':'金灯')+'诱鱼','点右上角渔灯或按 L 切换');
      else if(spooked>0)hint('鱼群受惊','轻抛到鱼的前方，不要砸中鱼身');
      else if(fins.some(f=>f.investigate>.19))hint('鱼影游近了 · 放慢动作','别急着扬竿，等浮漂猛沉');
      else hint('移饵靠近鱼影　'+(ttl-elapsed).toFixed(1)+' 秒','轻拖水面或按方向键移动浮漂');
    }else if(mode==='nibble'){
      if(teaser>0&&hookAt-elapsed<.41+teaser*.63){
        teaser--;stir=.24;audio.play('pop');
      }
      stir=max(0,stir-dt);
      if(elapsed>=hookAt)bite();
    }else if(mode==='bite'&&elapsed>windowTime)lost('慢了一步，猛沉时立刻扬竿');
    else if(mode==='fight')fight(dt);
    lens.tilt=.27+.027*(mode==='fight'?progress:0)+.009*sin(time*1.62)*(p.motion?0:1);
    lens.yaw=heading+.023*focusTurn()+.004*sin(.7*time);
  }
  function focusTurn(){return mode==='fight'?side():0;}
  function press(pt,dir){
    if(dir<0)return back();
    if(mode==='lost'&&elapsed>.33){reset();return;}
    if(mode==='aim'){
      if(pt&&(pt[1]<.34||pt[1]>.86))return cancelCast(true);
      mode='windup';elapsed=0;pressPoint=pt;power=0;return;
    }
    if(mode==='drift'){drift=pt;return;}
    if(mode==='nibble'){lost('试探时提早扬竿，鱼被吓跑了');return;}
    if(mode==='bite')pull();
    if(mode==='fight'){
      holding=true;holdStart=pt;pushDown=!!pt&&pt[1]>.74;mouseSide=pt&&abs(pt[0]-.5)>.145?Math.sign(pt[0]-.5):0;
    }
  }
  function hover(pt){
    if(mode!=='aim'||pt[1]<.34||pt[1]>.86)return;
    cursor=aimPoint(pt[0],pt[1]);
  }
  function move(pt){
    if(mode==='windup')pressPoint=pt;
    if(mode==='drift')drift=pt;
    if(mode!=='fight'||!holdStart)return;
    pushDown=pt[1]-holdStart[1]>.053||pt[1]>.79;
    const d=pt[0]-holdStart[0];
    mouseSide=abs(d)>.042?Math.sign(d):abs(pt[0]-.5)>.19?Math.sign(pt[0]-.5):0;
  }
  function release(){
    if(mode==='windup'){
      if(!$('sheet').open&&!game.paused&&!document.hidden)cast(chargeAim());
      else cancelCast();
    }
    pushDown=false;
    drift=null;holdStart=null;holding=false;mouseSide=0;
  }
  function button(name){
    if(name==='quitRod')return back();
    if(name==='swapBait'&&mode==='aim'){
      const choices=[0,1,2].filter(i=>!i||p.stock[i]);
      if(choices.length<2){elapsed=0;hint('没有备用鱼饵','基础蚯蚓无限 · 在港口渔具铺购买其他饵料');return;}
      p.bait=choices[(choices.indexOf(p.bait)+1)%choices.length];save();reset();return;
    }
    if(name==='primeChum'&&mode==='aim'&&sea.chum){
      sea.baited=!sea.baited;save();reset();hint(sea.baited?'已备窝料 · 下一竿聚鱼':'窝料已收起',baits[p.bait].desc);return;
    }
    if(name==='anglerLamp'&&night&&['aim','drift','cast'].includes(mode)){
      light=3-light;audio.night('hit',light===1?493:587);
      controls.querySelector('[data-act="anglerLamp"]').textContent=lampTip()+' · L';
    }
    if(name==='freeFish'||name==='landFish')return handleCatch(name==='freeFish');
  }
  function key(e){
    if(e.repeat)return;
    if(e.code==='KeyB')button('swapBait');
    if(e.code==='KeyL')button('anglerLamp');
    if(e.code==='KeyF')back();
  }
  function back(){
    audio.hum(0,false);
    if(mode==='reward')result=null;
    if(mode==='fight')p.chain=0;
    view.lens=null;leave();
  }
  function rings(c,x,y,size,color,energy){
    const u=min(W,H);
    for(let i=0;i<3;i++){
      const k=mod(time*(.66+energy*.8)+i/3,1);
      const r=size*(.5+1.42*k);
      c.save();c.globalAlpha*=pow(1-k,1.7)*(.52+.42*energy);
      oval(c,x,y,r,r*.241,null,color,max(1,u*.003*(1.05-k)));
      c.restore();
    }
  }
  function spray(c,x,y,r,sec){
    const duration=.57;
    if(sec>=duration||sec<0)return;
    const k=sec/duration;
    c.save();
    c.globalAlpha=pow(1-k,.88);
    for(let i=0;i<30;i++){
      const u=mod(.371*i,1),v=mod(.9383*i,1);
      const across=r*(u-.5)*k*2.9;
      const yy=y-r*(.21+v*.99)*sin(k*PI)+r*(u-.5)*.15;
      const rad=r*(.014+.016*u);
      oval(c,x+across,yy,rad,rad*(2.35-k),'#eeffff',null,1,(u-.5)*2.6);
    }
    c.restore();
  }
  const tags=[];
  const castInk=signal=>signal<0?'#ff866b':signal>0?'#ffcc54':night?light===1?'#83fffc':'#ffe19a':'#eefcff';
  function showShoal(c,f,signal=0){
    const near=caughtFish===f;
    const t=near?smooth(clamp(elapsed/.58)):0;
    const q=near?(mode==='bite'?float:{x:lerp(trace.x,float.x,t),z:lerp(trace.z,float.z,t)}):f;
    const [x,y,d]=project(q);
    const tier=species[f.id].tier;
    const size=clamp(H*.126*7/d,32*pixels,W*.232)*(1+.113*tier);
    const color=night?f.lit===1?'#41f9e9':'#ffbb48':sonar&&tier>1?'#ffcb6a':'#93ffe6';
    const value=near?1:night&&light!==f.lit?.65:(caughtFish?.33:.95);
    c.save();c.globalAlpha=value;
    // A film of shade keeps the moving contour readable against sun glitter.
    if(!night){
      c.save();c.translate(x,y);c.scale(1,.36);
      c.fillStyle=radial(c,0,0,size*.84,'#05254466','#062c4937','#0e385000');
      c.fillRect(-size,-size,size*2,size*2);c.restore();
    }
    glow(c,x,y,size*.76,color,night?.78:.33,.28);
    c.translate(x,y);
    const turn=near?Math.sign(float.x-trace.x)||1:f.sign;
    const dir=turn<0?-1:1;
    c.rotate(.056*cos(f.theta*2)+.33*Math.atan2(-f.vz,abs(f.vx)+.32)*dir);
    const length=size*(.39+.61*abs(turn));
    c.save();
    c.scale(1,.55);
    c.globalAlpha*=.71;
    swim(c,f.id,0,0,length,swimTime,dir,true);
    c.globalCompositeOperation='source-over';c.globalAlpha*=night?.36:.26;
    rippleFish(c,f.id,0,0,length,swimTime,dir);
    c.restore();
    c.globalAlpha*=.79;
    if(night||near||sonar)oval(c,0,0,size*.58,size*.155,null,color,max(1,size*.019));
    const head=dir*length*.31;
    const rim=[-head*1.37,0,-head*.11,-size*.126,head*1.28,-size*.04];
    if(!night||signal)curve(c,rim,'#06233be2',max(3*pixels,size*.043));
    curve(c,rim,signal?castInk(signal):night?color:'#a4fff0',max(1.55*pixels,size*.019));
    if(signal){
      // Two low glints over the moving fish, not another aiming circle.
      // Keep the blue/gold nocturnal lantern rim and depth labels legible.
      const ink=castInk(signal),weight=max(1.8*pixels,size*.022);
      const r=max(30*pixels,length*.64),b=max(8*pixels,size*.18);
      const tide=p.motion?.5:.5+.5*sin(time*4);
      c.save();c.lineCap='round';c.globalAlpha=.98;
      for(const side of [-1,1]){
        const edge=side*r*(1+.06*tide);
        const wave=[edge*.57,b*.77,edge*1.25,b*.49,edge*1.19,-b*.19,edge*.78,-b*.52];
        curve(c,wave,'#10233bd9',weight+2.3*pixels);curve(c,wave,ink,weight);
        c.save();c.translate(side*r*(.096+.088*tide),b*.11);
        c.globalAlpha=.38+.17*(1-tide);curve(c,wave,ink,weight*.73);c.restore();
      }
      c.restore();
    }
    for(let j=0;j<7;j++){
      const k=mod(time*(.61+.041*j)+.71*j,1);
      const r=.029*(1-k)*size;
      oval(c,-head*1.05-dir*k*size*.53,sin(32*j+time)*size*.095,r,.5*r,color);
    }
    c.restore();
    if(sonar&&!near&&!caughtFish){
      c.save();c.textAlign='center';c.fillStyle='#fff3c7';c.strokeStyle='#0e2239';
      const fs=clamp(13*pixels,11*pixels,16*pixels);
      c.font='650 '+fs+'px Harbor';
      const text=(f.z>10?'深层':f.z<6?'浅层':'中层')+(sonar>=2?' · '+levels[tier]:'')+(sonar>=4?' · '+surgeLabels[surgePattern(f.id)[0]]:'');
      oval(c,x,y,size*.638,size*.209,null,colors[tier],max(1.2,size*.016));
      const tw=c.measureText(text).width+fs*1.18,th=fs*1.58;
      const tx=clamp(x,tw*.5+5,W-tw*.5-5);
      let ty=y-size*.227-th*.48;
      for(let k=0;k<5;k++){
        if(!tags.some(r=>abs(r.x-tx)<(tw+r.w)*.5+3&&abs(r.y-ty)<th+1))break;
        ty-=th+1;
      }
      tags.push({x:tx,y:ty,w:tw});
      c.globalAlpha=1;c.fillStyle='#081c32d6';c.beginPath();c.roundRect(tx-tw*.5,ty-th*.5,tw,th,th*.5);c.fill();
      c.textBaseline='middle';c.fillStyle=colors[tier];c.fillText(text,tx,ty);
      c.restore();
    }
  }
  function reticle(c,x,y,s,signal){
    c.save();c.translate(x,y);c.scale(s,s);
    const color=castInk(signal);
    if(signal){
      if(signal<0)c.rotate(PI*.25);
      glow(c,0,0,42,color,p.motion?.25:.25+.09*sin(5*time));
      oval(c,0,0,22,22,null,'#092139d0',4);
      oval(c,0,0,22,22,null,color,1.65);
    }
    for(const [col,lw] of [['#112335cc',5],[color,2.4]]){
      oval(c,0,0,18,18,null,col,lw);
      for(let j=0;j<4;j++){
        curve(c,[12,0,27,0],col,lw);c.rotate(PI*.5);
      }
    }
    if(signal<0){
      for(const [ink,w] of [['#182538',5.5],[color,3]]){
        curve(c,[-6,0,6,0],ink,w);curve(c,[0,-6,0,6],ink,w);
      }
    }else oval(c,0,0,3.15,3.15,color);
    c.restore();
  }
  function showFloat(c,x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    c.rotate(.085*sin(time*3.1)+.31*stir*sin(elapsed*36));
    curve(c,[0,0,0,-39],'#151628',5.3);
    curve(c,[0,0,0,-39],'#ffefd0',2.7);
    curve(c,[0,-34,0,-40],'#ff5638',3);
    oval(c,0,-8,7.28,13,linear(c,-8,-8,7,-8,'#8b1536','#ff472c','#ff9071','#bb1c32'),'#401932',1.5);
    oval(c,0,-6,7.5,3.7,'#fff3b1');
    oval(c,2,-14,1.9,4,'#fff2c7');
    glow(c,0,-38,17,night?light===1?'#51ffef':'#ffbe48':'#ffba5e',.91);
    c.restore();
  }
  function struggle(c,x,y,u){
    const leap=moveType==='leap'?1.51*sin(clamp(phaseTime/totalBurst)*PI):sin(clamp(phaseTime/.61)*PI)*clamp(kick*1.24);
    const tier=species[caughtFish.id].tier;
    const size=u*(.13+.038*tier)*(.86+.71*progress);
    const dir=direction||Math.sign(sin(branch+elapsed*2.3))||1;
    const water=y+size*.04;
    c.save();
    glow(c,x,water,size,tint,.42,.24);
    oval(c,x,water,size*.52,size*.13,'#0929398a');
    c.translate(x,y-size*.62*leap);c.rotate(-dir*(leap*.53+.091*sin(elapsed*12)));
    c.globalAlpha=moveType==='dive'?.24:clamp(.68+.32*leap);
    c.scale(1,.68+.32*leap);
    rippleFish(c,caughtFish.id,0,0,size,swimTime*2.38,dir);
    c.restore();
    rings(c,x,water,size*.57,'#d7fff6',1);
    if(moveType==='leap'||moveType==='dive'){
      spray(c,x,water,size,phaseTime);
      const low=vertical()>0||pushDown,good=moveType==='leap'?low||pressedLow>=.21:!holding;
      const r=max(19*pixels,u*.033);
      c.save();c.translate(clamp(x+size*.68,r,W-r),y);c.scale(r,r);
      oval(c,0,0,.96,.96,'#092036d0',good?'#67ffcf':'#ffc653',.07);
      stroke(c,moveType==='dive'?'M-.48 .28 A.57 .57 0 1 1 .43 .42 L.65 .46 M.43 .42L.38 .21':'M-.46 .08 L0 .52 L.46 .08 M0 .39V-.54',good?'#67ffcf':'#ffc653',.17);c.restore();
    }
    if(direction){
      spray(c,x,water,size*.78,phaseTime);
      const l=clamp(u*.069,20*pixels,u*.084);
      const cx=clamp(x+desired*(size*.61+l*.86),l,W-l);
      c.save();
      c.translate(cx,y-.031*u);c.scale(desired*l,l);
      const match=desired===side();
      stroke(c,'M-.52 -.14 L.015 -.14 L.015 -.41 L.52 0 L.015 .41 L.015 .14 L-.52 .14 Z','#103748',.093,match?'#62ffcb':'#ffcf5a');
      c.restore();
    }
  }
  function paint(c){
    const u=min(W,H);
    const s=max(.72*pixels,u/810);
    const winding=mode==='windup',aiming=mode==='aim'||winding,casting=mode==='cast',pulling=mode==='fight';
    const resting=mode==='reward'||mode==='lost';
    c.save();
    tags.length=0;
    const target=winding?chargeAim():cursor;
    const cue=aiming?readWater(target):null;
    if(!pulling&&!resting)for(const f of fins.slice().reverse())showShoal(c,f,cue?.f===f?cue.signal:0);
    const land=project(float);
    const lift=casting?clamp(elapsed/.59):1;
    const x=aiming?target[0]*W:lerp(W*.57,land[0],lift);
    const y=aiming?target[1]*H:lerp(H*.35,land[1],lift)-H*.227*sin(PI*lift);
    const deep=mode==='bite';
    const sink=deep?smooth(clamp(elapsed/.077)):0;
    const bobY=y+s*(1.8*sin(time*3.74)+stir*24*sin(elapsed*37)+sink*38);
    const color=night&&light===2?'#ffc362':tint;
    if(aiming){
      reticle(c,x,y,s,cue?.signal||0);
      if(winding&&elapsed>.13){
        c.save();c.translate(x,y);c.lineCap='round';
        for(const [color,from,to,w] of [['#0a1d38c9',0,1,12],['#ffc74b',.49,.72,11],['#b5ffff',0,power,4]]){
          c.beginPath();c.arc(0,0,35*s,TAU*from-PI*.5,TAU*to-PI*.5);c.strokeStyle=color;c.lineWidth=w*s;c.stroke();
        }c.restore();
      }
    }
    else if(pulling)struggle(c,x,y,u);
    else if(!resting&&!casting){
      glow(c,x,y,82*s,color,.22+.9*flash+stir,.36);
      rings(c,x,y,31*s,color,.52+stir);
      if(mode==='drift'||deep)spray(c,x,y,s*(deep?71:54),elapsed);
    }
    const end=pulling?[x,y-4*s-(moveType==='leap'?u*.132*sin(PI*clamp(phaseTime/totalBurst)):0)]:[x,min(bobY-38*s,y)];
    rodAndLine(c,resting?[W*.47,H*.58]:end,time,winding?power*.75:sin(PI*lift),pulling?clamp(tension+(vertical()>0||pushDown?.32:0),0,1.4):deep?.42:stir*.38,focusTurn(),night,spool,aiming||resting);
    if(!aiming&&!resting&&!pulling){
      c.save();
      c.beginPath();c.rect(0,0,W,y+4*s);c.clip();
      showFloat(c,x,bobY,s);
      c.restore();
    }
    if(deep){
      const left=clamp(1-elapsed/windowTime);
      const radius=41*s;
      c.save();c.translate(x,y-54*s);
      oval(c,0,0,radius,radius,'#163245a8','#152842',6*s);
      c.strokeStyle='#ffdd63';c.lineWidth=5*s;
      c.beginPath();c.arc(0,0,radius,-PI/2,-PI/2+TAU*left);c.stroke();
      c.fillStyle='#fff8bd';c.textAlign='center';c.font='900 '+53*s+'px Harbor';c.fillText('!',0,20*s);
      c.restore();
    }
    c.restore();
  }
  resize();
  reset();
  return {paint,tick,resize,press,hover,move,release,button,key,back,stop(){audio.hum(0,false);}};
}
