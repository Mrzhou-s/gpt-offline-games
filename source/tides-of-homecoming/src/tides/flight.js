/* 御风逐灵. World distance is in score beats, independent of screen
   resolution. Steering uses a damped vertical velocity rather than jumps. */
const spiritNames=['星海鲸','沉月蛟'];
let flightChoice=0;
function makeSpirit(w,h,dragon,source=dragon?pictures.dragon:pictures.whale) {
  const iw=round(min(w*1.07,h*(dragon?1.68:1.87)));
  const ih=round(iw*source.height/source.width);
  const animal=surface(iw,ih*1.32);
  const a=animal.getContext('2d');
  let previous=-4;
  return function glide(c,x,y,size,t) {
    if(abs(t-previous)>.032){
      previous=t;
      a.clearRect(0,0,animal.width,animal.height);
      const step=max(3,round(iw/152));
      for(let j=0;j<iw;j+=step){
        const u=j/iw;
        const k=dragon?.134:.101;
        const lift=source===pictures.sunray
          ? .127*sin(t*2.05+u*4.92)*(1-u*u)
          : sin(t*1.69-u*(dragon?7.4:4.8))*k*(1-u*.84);
        const delta=round(ih*(.157+lift));
        const strip=min(step,iw-j);
        a.drawImage(source,source.width*u,0,strip*source.width/iw,source.height,j,delta,strip,ih);
      }
    }
    const height=size*animal.height/iw;
    c.save();c.translate(x,y);
    c.rotate(sin(t*.53)*.038);
    c.drawImage(animal,-size*.5,-height*.5,size,height);
    const u=dragon?.365:.344,v=dragon?-.073:-.033;
    glow(c,size*u,height*v,size*.072,dragon?'#70ffe5':'#fff68c',.32);
    c.restore();
  };
}
function flyingSky(w,h,night) {
  const horizon=round(h*.818);
  const layer=surface(w,horizon+2);
  const b=layer.getContext('2d');
  const width=max(w,h*1.57);
  if(night){
    b.drawImage(pictures.valley,0,0,w,horizon+1);
    b.fillStyle=linear(b,0,0,0,horizon,'#050d24a3','#21135b39','#1239524d');
    b.fillRect(0,0,w,horizon+1);
    moonFace(b,w*.68,horizon*.413,min(h,w)*.146,4);
    const s=min(w*.35,h*.47);
    b.drawImage(pictures.shrine,w-s*1.01,horizon-s*.888,s,s*.9);
    drawMoonBridge(b,w*.5,horizon,min(w*.82,h));
  }else{
    b.drawImage(pictures.sky0,.555*(w-width),0,width,horizon+2);
    const x=.557*w,y=.858*horizon,r=min(h,w)*.089;
    glow(b,x,y,r*3.3,'#ffc26b',.82);
    oval(b,x,y,r,r,'#fffbd9');
    distantRange(b,w,h,horizon,0);
  }
  const stars=seedRandom(342);
  const flecks=arrayOf(123,()=>[stars(),stars(),stars(),stars()]);
  return (c,t,travel)=>{
    c.drawImage(layer,0,0);
    refract(c,pictures[night?'sea3':'sea0'],0,horizon,w,h-horizon,t*1.25,1.45,false,45);
    c.save();
    c.globalCompositeOperation='lighter';
    for(const [phase,s,v,r] of flecks){
      const x=mod(phase-travel*(.036+.08*v),1.16)*w;
      const y=(s*.94+.043*sin(12*phase+.77*t))*h;
      const span=min(w,h)*(.027*v+.015);
      c.globalAlpha=.23+.18*sin(t+phase*17);
      curve(c,[x,y,x+span,y],night?'#6be6ff':'#fff0c8',1+.82*r);
      if(r<.17)sparkle(c,x,y,min(w,h)*.007,'#ffe7a0');
    }
    c.restore();
  };
}
function flightCard(night) {
  const card=surface(740,406),b=card.getContext('2d');
  flyingSky(740,406,night)(b,1.58,0);
  makeSpirit(740,406,night)(b,397,169,626,.89);
  return card.toDataURL('image/webp',.94);
}
function flightCourse(night,variant) {
  const rng=seedRandom(9017+variant*81299+(night?749:0));
  let y=.51;
  return arrayOf(27,i=>{
    const altitude=.46+.214*sin(i*(night?.897:.823)+.11*variant)+.076*sin(i*.31);
    y=clamp(altitude,y-.221,y+.221);
    const sign=y>.494?-1:1;
    const storm=i<2||i%6===3?null:clamp(y+sign*(.247+rng()*.083),.16,.828);
    return {time:2.92+i*(night?1.42:1.63),y,storm,throb:rng()*6.28,light:0};
  });
}
function drawStorm(c,x,y,r,angle,t) {
  c.save();c.translate(x,y);c.scale(r/57,r/57);
  const glowLevel=sin(t*5+angle);
  glow(c,0,0,91,'#e64887',.45+glowLevel*.14);
  for(let layer=0;layer<2;layer++){
    c.save();c.scale(1-layer*.10,1-layer*.10);
    const path='M-45 22 C-72 18 -67 -23 -40 -20 C-31 -63 22 -57 29 -31 Q61 -38 58 -6 Q80 25 38 30 Q21 51 -13 36 Q-34 43 -45 22Z';
    const fill=linear(c,0,-40,0,40,'#7a427c','#323054','#22143a');
    stroke(c,path,layer?'#a277aa':'#471c45',layer?2:6,layer?fill:'#fd8e81');
    c.restore();
  }
  curve(c,[-44,-8,-21,-15,-24,-32,3,-35],'#f792bd',2.4);
  const bolt='M-6 -26 L17 -26 L4 -5 L21 -5 L-9 35 L-3 6 L-19 6Z';
  glow(c,0,0,44,'#eb273f',.59+.26*glowLevel);
  stroke(c,bolt,'#7b1823',3,linear(c,1,-23,0,34,'#fff3bb','#ff6851','#f6453c'));
  c.restore();
}
function drawKite(c,x,y,r,night,velocity,t,shield,invincible) {
  const ink='#271933',gold='#ffc351',cream='#fff5cb';
  c.save();c.translate(x,y);
  c.rotate(velocity*.66+.041*sin(t*4));
  c.scale(r/100,r/100);
  if(invincible)c.globalAlpha=.5+.5*abs(cos(t*13));
  if(shield){
    glow(c,0,0,121,'#53fcfc',.57);
    oval(c,0,0,97,93,'#72eee932','#cfffff',2);
    oval(c,0,0,93,89,null,'#7cffe7',1.1);
  }
  const s=sin(t*5);
  for(let j=0;j<3;j++){
    const a=sin(2.31*t+j*6);
    curve(c,[-43,41+j*6,-143,13+s*11,-167,76-j*15,-232,40+a*31],j===1?gold:'#b6ffedb3',j===1?4:2);
  }
  if(night){
    c.drawImage(pictures.reedcat,-84,-88,148,151);
    for(const [u,v,scale] of [[-1,-24,1],[26,-24,.74]]) {
      oval(c,u,v,6*scale,6,'#ffca68',ink,1);
      oval(c,u+1,v,4.61*scale,5.4,'#0f1429');
      oval(c,u+1.5,v-2.4,1.5,1.5,'#fffbdf');
    }
  }else{
    stroke(c,`M-32 35 Q-87 66 -91 ${16+s*13}`,ink,16);
    stroke(c,`M-32 35 Q-87 66 -91 ${16+s*13}`,gold,11);
    c.drawImage(pictures.sailor,-52,-13,99,83);
    stroke(c,`M-20 -9 Q-82 ${-26+s*11} -127 ${2-s*14} L-97 4 L-107 23 Q-71 -3 -25 1Z`,ink,2,'#f64121');
    c.drawImage(pictures.ginger,-63,-95,124,109);
    c.save();c.scale(.49,.49);
    catEye(c,21,-58,12,1,0,false);
    catEye(c,70,-60,8,1,0,false);
    c.restore();
  }
  const board=night?'#0080ab':'#fa6136';
  stroke(c,'M-102 34 Q-3 75 108 29 Q68 86 -31 70Z',ink,4.4,linear(c,-62,35,62,68,board,gold,board));
  curve(c,[-78,47,-6,79,94,39],cream,3.7);
  oval(c,4,59,10,10,ink,gold,2.5);
  sparkle(c,4,59,7,cream);
  glow(c,-72,52,40,'#ff733c',.66);
  c.restore();
}
function makeFlight() {
  const night=flightChoice===1;
  const route=flightCourse(night,p.flights[flightChoice]);
  const finish=route.at(-1).time+1.26;
  const player={x:.199,y:.51,vy:0};
  let next=0,streak=0,peak=0,hp=3,score=0,perfect=0,collected=0;
  let boost=false,impact=0,clock=0,holding=false,ended=false;
  let sky,spirit,size,rate,rad;
  let state='ready',endAt=0,trail=[],bursts=[],outcome=null;
  panelBar(`${icon(night?'moon':'sun')}<b id="flightLife"></b><span id="flightScore"></span>${icon('stars')}<b id="fireflies"></b>`);
  $('special').innerHTML=`<div class="journey-line"><i id="flightProgress"></i></div>
    <div class="flyHint" id="flyHint"></div>`;
  function resize(){
    sky=flyingSky(W,H,night);
    spirit=makeSpirit(W,H,night);
    size=min(W,H);
    rad=min(H*.063,W*.076);
    rate=W/(W/H<1?4.47:5.67);
  }
  function hud() {
    $('flightLife').textContent=hearts(hp);
    $('flightScore').textContent=score+' 分';
    $('fireflies').textContent=collected<14?collected+'/14':collected+' / '+route.length;
    $('fireflies').classList.toggle('accent',collected>=14);
    $('flightProgress').style.width=clamp(clock/finish)*100+'%';
    $('flyHint').textContent=state==='ready'?'按住起飞，松开下降':state==='joining'?'与'+spiritNames[flightChoice]+'同游 · 点击继续':
      clock<4?'按住上升 · 松开下降 · 避开雷云':boost?'星盾守护 · 连收 '+streak+' 颗':streak>=2?'连收 '+streak+' 颗 · 每 5 颗获得星盾':collected>=14?'已达标 · 继续向前':'收集 14 颗星 · 按住上升';
  }
  function recordFlight(success) {
    const old=p.flightBest[flightChoice];
    if(success) {
      score+=hp*115;
      p.flightWins[flightChoice]++;
      if(night&&p.flightWins[1]===1)p.dragon=true;
    }
    p.flights[flightChoice]++;
    p.flightBest[flightChoice]=max(score,old);
    const coins=floor(score/23)+(success?65:0);
    const path=success?scatterStars(night,collected):'';
    p.coins+=coins;save();
    audio.play(success?'rare':'lost',262);
    const over=hp===0?'被雷云吹回港口':'收集的星光还不够';
    const reward=(night&&p.flightWins[1]===1?'沉月蛟会在满月或合奏时造访萤川。<br>':'')+path;
    const details=`收星 ${collected}/27 · 正中 ${perfect} 次 · 最长连收 ${peak}<br>${score>old?'刷新纪录':'最佳 '+old+' 分'}`;
    outcome=[success?'御风逐灵':over,score+' 分',details,coins,success?reward:''];
  }
  function finishFlight() {
    if(ended)return;
    if(!outcome)recordFlight(false);
    ended=true;
    finishActivity('flight',...outcome);
  }
  function sampleStar(item) {
    const distance=abs(player.y-item.y);
    const storm=item.storm!==null&&abs(player.y-item.storm)<.088;
    let color='#ffef9e';
    if(distance<=.104) {
      streak++;collected++;peak=max(peak,streak);
      const exact=distance<.042;
      if(exact)perfect++;
      score+=(exact?91:63)+min(12,streak)*8;
      if(streak%5===0){boost=true;audio.play('buy');}
      else audio.play('pearl',330*2**([0,2,4,7,9,12][streak%6]/12));
      item.light=1;
    }else{
      streak=0;
      if(!storm)return;
      color=boost?'#8dffff':'#ff6966';
      if(boost){boost=false;notice('星盾抵消雷云',.9);}
      else{hp--;impact=1;notice('误入雷云 · 体力 −1',.9);}
      audio.play('danger');
    }
    bursts.push({at:clock,x:player.x,y:player.y,color});
  }
  function tick(dt) {
    if(state==='ready'||ended)return;
    clock+=dt;
    if(state==='joining') {
      if(clock>=endAt)finishFlight();
      return;
    }
    impact=max(0,impact-dt*1.68);
    const rise=holding||vertical()<0;
    const target=rise?-.435:vertical()>0?.523:.343;
    player.vy=lerp(player.vy,target,1-Math.exp(-7.44*dt));
    player.y=clamp(player.y+player.vy*dt,.146,.847);
    if(player.y===.146||player.y===.847)player.vy=0;
    if(next<route.length&&clock>=route[next].time){
      sampleStar(route[next++]);
      if(!hp){finishFlight();return;}
    }
    if(clock>=finish) {
      if(collected<14){finishFlight();return;}
      recordFlight(true);
      state='joining';endAt=clock+(p.motion?1:3.92);
      clearNotice();audio.night('ritual');
    }
    while(bursts.length&&clock-bursts[0].at>.72)bursts.shift();
    if(!p.motion){
      if(!trail.length||clock-trail.at(-1).time>.036)trail.push({time:clock,y:player.y});
      while(trail.length&&clock-trail[0].time>1.52)trail.shift();
    }
    hud();
  }
  function paint(c) {
    sky(c,anim,clock);
    const join=state==='joining';
    const track=clamp(clock/finish);
    const z=join?smooth(clamp((clock-finish)*.85)):0;
    const span=min(W*.95,H*1.56);
    const baseW=span*(.56+.36*track+.068*z);
    const animalX=W*(.673-.102*track-.07*z)+.032*W*cos(anim*.52);
    const animalY=H*((W/H<1?.281:.304)+.047*sin(anim*.7)+.102*z);
    c.save();c.globalAlpha=.8+.2*track;
    spirit(c,animalX,animalY,baseW,anim);
    c.restore();
    if(!join){
      c.save();
      for(const f of trail){
        const a=(clock-f.time)/1.52;
        c.globalAlpha=clamp((1-a)*.78);
        const x=player.x*W-rate*1.52*a;
        const y=f.y*H+rad*.45;
        sparkle(c,x,y,rad*(.069+.14*(1-a)),night?'#92ffff':'#ffff8a',a*7);
      }
      c.restore();
      for(let j=max(0,next-1);j<min(route.length,next+5);j++){
        const f=route[j];
        const x=player.x*W+(f.time-clock)*rate;
        if(x< -rad*2||x>W+rad*2)continue;
        if(f.storm!==null)drawStorm(c,x,f.storm*H,rad*.98,f.throb,anim);
        if(f.light)continue;
        const y=f.y*H;
        const r=rad*(1+.067*sin(anim*4+j));
        c.save();
        glow(c,x,y,r*1.94,'#ffbf45',.68);
        oval(c,x,y,r*.76,r*.76,'#b04714cf','#fffac8',r*.081);
        oval(c,x,y,r*.586,r*.586,'#ffb12f','#ffdd69',r*.05);
        sparkle(c,x,y,r*.54,'#ffffc8',sin(anim*3)*.18);
        if(j===next) {
          const k=mod((clock-f.time)*1.25,1);
          c.globalAlpha=1-k;
          oval(c,x,y,(1+k*.41)*r,(1+k*.41)*r,null,'#fffbe1',r*.045);
          c.globalAlpha=.81;
          c.setLineDash([r*.22,r*.26]);
          curve(c,[player.x*W,player.y*H,x-r*1.3,y],'#172546',r*.063);
          curve(c,[player.x*W,player.y*H-1,x-r*1.3,y-1],'#fffaca',r*.037);
        }
        c.restore();
      }
      for(const b of bursts){
        const age=(clock-b.at)/.72;
        c.save();c.globalAlpha=clamp(1-age);
        for(let i=0;i<15;i++){
          const a=i*TAU/15;
          const r=(.74+.15*(i%4))*rad*3*age;
          sparkle(c,b.x*W+r*cos(a),b.y*H+r*sin(a),rad*.166,b.color,a);
        }
        c.restore();
      }
    }else if(!p.motion) {
      if(night)lanternFest(c,anim);
      else skyBloom(c,anim);
    }
    const x=lerp(player.x*W,.368*W,z),y=lerp(player.y*H,H*.68,z);
    drawKite(c,x,y,rad*(1+.53*z),night,player.vy*(1-z),anim,boost&&!join,impact>0);
    if(impact>0&&!p.motion) {
      c.save();c.globalAlpha=impact*.68;
      c.fillStyle=radial(c,W*.5,H*.5,W*.74,'#ec2e3900','#ff302da5');c.fillRect(0,0,W,H);c.restore();
    }
  }
  function start() {
    if(state==='joining'){finishFlight();return;}
    if(state==='ready'){state='flying';audio.play('bell',658);}
  }
  hud();
  return {tick,paint,resize,
    settle(){
      if(!outcome)return false;
      finishFlight();
      return true;
    },
    press(){start();holding=true;},
    key(event){if(!event.repeat&&vertical()<0)start();},
    release(){holding=false;}
  };
}
