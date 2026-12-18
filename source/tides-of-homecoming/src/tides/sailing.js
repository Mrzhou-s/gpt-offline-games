function sailRoute(zone,seed) {
  const rng=seedRandom(7103+zone*509+seed*2089);
  const route=[],count=20+zone*4;
  const radius=.298-zone*.036;
  let side=rng()<.5?-1:1;
  let center=0;
  for(let i=0;i<count;i++){
    const d=i+1.76;
    // Introduce each turn from the inside, then leave room to cross the wake.
    const bend=i%4;
    if(i>0&&bend===0)side*=-1;
    const apex=bend===1||bend===2;
    const depth=apex?.524+rng()*.14:.042+rng()*.191;
    const desired=side*depth;
    center=clamp(desired,center-.66,center+.66);
    const rocks=[];
    if(i>=2) {
      const across=bend===2||zone>0&&bend===1&&rng()<.5;
      const offset=across?max(radius+.225,abs(center)+rng()*.07):radius+.32+rng()*.25;
      rocks.push(clamp(center-side*offset,-.87,.87));
      if(!apex&&i>6&&rng()<.21+.2*zone)rocks.push(center+side*(radius+.28));
    }
    route.push({d,x:center,r:radius,rocks,cleared:false,bonus:bend===2});
  }
  return route;
}
function makeVoyage() {
  const zone=p.zone;
  const course=sailRoute(zone,leg?p.run.seed:p.routes);
  if(leg)course.length=10;
  if(hasCharm(3))for(const gate of course)gate.r+=.11;
  const finish=course.at(-1).d+1.54;
  let progress=0,pos=0,velocity=0,aim=null,clock=0;
  let hp=hasCharm(2)?4:3,score=0,combo=0,cleared=0,boost=0,impact=0,wakeAt=0;
  let bestCombo=0,bulls=0;
  let ended=false,sky,cache,project,boatSize,skyHeight;
  let target=course[0];
  const stars=[],widthScale=.406;
  const foam=arrayOf(91,i=>{
    const rand=seedRandom(i*23);
    return {x:(rand()-.5)*3.14,z:rand()*4.4,r:rand()*.91+.3,spin:rand()*TAU};
  });
  panelBar(`${icon('sail')}<b id="hull"></b><span id="points">0 分</span><span id="buff"></span>`);
  $('special').innerHTML=`<div class="journey-line"><i id="sailProgress"></i></div><div id="sailHelp">拖动海面或用 ← → 掌舵</div>
    <div id="rudder" aria-hidden="true"><i></i><b></b></div>`;
  function resize(){
    skyHeight=round(H*.688);
    sky=makeSea(W,skyHeight,zone);
    cache=surface(W,skyHeight);
    const horizon=skyHeight*.523;
    boatSize=min(H*.265,W*.236);
    project=(x,d)=>{
      const z=1/max(.34,1+d*.82);
      const y=horizon+z*(H*.81-horizon);
      const scale=1/(1+max(-.72,d)*.74);
      const u=W*(.5+x*widthScale*scale);
      return {x:u,y,k:z};
    };
  }
  function stop(win){
    if(ended)return;
    ended=true;
    if(leg){
      p.gates+=cleared;
      endLeg(win&&cleared>=6,cleared/10,`通过 ${cleared}/10 道风门 · ${win?'安全靠岸':'船体受损'}`);
      return;
    }
    const pb=p.voyages[zone];
    if(win) {
      p.routes++;
      score+=hp*95;
      p.voyages[zone]=max(score,pb);
    }
    p.gates+=cleared;
    const perfect=cleared===course.length;
    const reward=floor(score/18)+(win?35:0)+(perfect?50:0);
    p.coins+=reward;
    save();
    audio.play(win?'win':'lost',330);
    finishActivity('sail',perfect?'全门制霸':win?'抵达灯塔':'船体受损',score+' 分',
      `风门 ${cleared}/${course.length} · 正中 ${bulls} 次 · 最长连过 ${bestCombo} 道<br>${win&&score>pb?'刷新纪录':'最佳 '+pb+' 分'}`,reward);
  }
  function pass(gate) {
    gate.cleared=true;
    const distance=abs(pos-gate.x);
    const hit=gate.rocks.some(rock=>abs(pos-rock)<.164);
    if(hit&&!boost) {
      hp--;combo=0;impact=.77;
      audio.play('danger');audio.play('splash');
      notice('撞上礁石 · 船体 −1',.91);
      if(hp===0){stop(false);return;}
    }else if(distance<=gate.r){
      combo++;cleared++;
      const clean=distance<gate.r*.38;
      bestCombo=max(bestCombo,combo);
      if(clean)bulls++;
      const gain=(gate.bonus?95:55)+(clean?36:0)+min(combo,8)*12;
      score+=gain;
      stars.push({x:pos,count:gain,time:clock,clean});
      audio.play('pearl',360+combo%7*69);
      if(combo%3===0) {
        boost=2.68;
        notice('顺风疾行 · 护盾开启',1.25);
        audio.play('buy');
      }
    }else{
      combo=0;
      audio.play('tap');
    }
    target=course.find(g=>!g.cleared);
  }
  function tick(dt) {
    if(ended)return;
    clock+=dt;impact=max(0,impact-dt);boost=max(0,boost-dt);
    const speed=(.51+.05*zone+.18*progress/finish)*(boost?1.42:1);
    const steering=horizontal();
    if(steering)aim=null;
    const wind=zone*(sin(clock*1.1)+.4*cos(clock*2.47))*.065;
    const change=aim===null?steering*1.53:clamp((aim-pos)*5.86,-1.75,1.75);
    velocity=lerp(velocity,change+wind,1-Math.exp(-10.6*dt));
    pos=clamp(pos+velocity*dt,-.995,.995);
    progress+=dt*speed;
    if(target && progress>=target.d)pass(target);
    if(ended)return;
    if(progress>=finish){stop(true);return;}
    if(clock>wakeAt) {
      wakeAt=clock+1.24;
      if(boost)audio.play('pop');
    }
    $('hull').textContent=hearts(hp);
    $('points').textContent=score+' 分';
    $('buff').textContent=boost?'护盾 '+boost.toFixed(1)+'s':combo?'连过 ×'+combo:'';
    $('sailProgress').style.width=100*progress/finish+'%';
    $('sailHelp').textContent=clock<4?'拖动海面或用 ← → 掌舵':`风门 ${cleared} / ${course.length} · ${leg?'至少通过 6 道':target?'黄点对准青色区':'靠岸中'}`;
    $('rudder').firstChild.style.width=target?target.r*92+'%':'0';
    $('rudder').firstChild.style.left=(target?.5+target.x*.46:.5)*100+'%';
    $('rudder').lastChild.style.left=(.5+pos*.46)*100+'%';
  }
  function drawGate(c,gate,d) {
    const q=project(gate.x,d),left=project(gate.x-gate.r,d),right=project(gate.x+gate.r,d);
    const r=(right.x-left.x)*.5;
    const a=gate.bonus?'#ffe087':'#75ffef';
    const strong=target===gate;
    const h=min(W,H)*.124*q.k;
    const ht=min(h*.93,r*.85);
    c.save();
    c.globalAlpha=clamp((6.34-d)*.72)*clamp((d+.48)*3.8);
    if(d<0)c.globalAlpha*=.36;
    const stripe=linear(c,q.x,q.y-ht,q.x,q.y,a+'13',a+'61');
    c.beginPath();c.ellipse(q.x,q.y,r,ht,0,PI,TAU);
    c.fillStyle=stripe;c.fill();c.lineWidth=strong?3.4:1.6;
    c.strokeStyle=a;c.stroke();
    oval(c,q.x,q.y,r,h*.071,a+'73',a,strong?3:1.6);
    if(strong)glow(c,q.x,q.y,r,a,.23,.27);
    for(const point of [left,right]) {
      c.save();c.translate(point.x,point.y);c.scale(h/105,h/105);
      oval(c,0,0,34,6,'#f1ffff7a');
      stroke(c,'M-18 -4 Q-16 -25 -6 -34 L-6 -64 H6 L6 -34 Q18 -26 18 -4Z','#143758',3.2,
        linear(c,-11,0,16,0,'#d2fffe','#11b9ca','#156799'));
      oval(c,0,-7,19,5,'#16436e','#eae7a7',2);
      curve(c,[0,-66,0,-110],'#182e4a',5);
      const dir=point===left?1:-1;
      stroke(c,`M0 -110 L${dir*33} -96 L0 -84Z`,'#723931',1.3,gate.bonus?'#ffb61c':'#ff613b');
      oval(c,0,-67,10,10,a,'#fffddd',1.85);
      glow(c,0,-68,56,a,.62);
      c.restore();
    }
    const radius=ht*.34;
    const yy=q.y-ht*.52;
    glow(c,q.x,yy,radius*2,a,.81);
    oval(c,q.x,yy,radius*.83,radius,gate.bonus?'#e98b22':'#16bbbe',a,max(1,radius*.14));
    sparkle(c,q.x,yy,radius*.82,'#fffed0',clock*.32);
    c.restore();
  }

  function drawCrag(c,point) {
    const x=point.x,y=point.y;
    const r=.049*W*point.k;
    c.save();c.translate(x,y);
    c.scale(r/66,r/66);
    oval(c,0,3,92,10,'#ffffff8e');
    oval(c,0,7,106,17,null,'#c6f6ffb0',2.2);
    stroke(c,'M-68 1 L-56 -37 L-29 -46 L-9 -81 L30 -72 L53 -23 L72 -14 L68 4Z','#252443',3,'#3a3651');
    stroke(c,'M-64 1 L-56 -37 L-29 -46 L-9 -81 L18 -69 L-9 -60 L-20 -28Z',null,0,'#a1615b');
    stroke(c,'M29 -72 L21 -26 L64 -5 L49 -44Z',null,0,'#171e3b');
    curve(c,[-35,-44,-14,-80,25,-72],'#ffc370',3);
    oval(c,2,-40,14,14,'#ca3829','#ffcd86',2);
    curve(c,[-4,-46,8,-34],'#fffcdd',4);curve(c,[8,-46,-4,-34],'#fffcdd',4);
    c.restore();
  }
  function boat(c) {
    const pt=project(pos,0);
    const r=boatSize;
    c.save();c.translate(pt.x,pt.y+sin(clock*4)*2);
    c.rotate(-velocity*.088+sin(clock*1.47)*.023);
    c.scale(r/180,r/180);
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      stroke(c,'M20 -21 Q76 -14 166 161 L37 193 L2 9Z',null,0,linear(c,0,0,0,135,'#fdfff7c9','#76e7f89c','#74bfef00'));
      for(let i=0;i<33;i++){
        const u=mod(i*.332+clock*1.68,1);
        const x=48+u*(42+19*cos(i)),y=u**2*183-21;
        curve(c,[x-3,y,x+11,y+11,x+10+u*16,y+18],boost?'#fff2b5d6':'#ebfcffa7',2+i%4);
      }
      c.restore();
    }
    if(impact>0)c.globalAlpha=.35+abs(cos(impact*21))*.65;
    if(boost) {
      glow(c,0,-66,164,'#7dfffe',.78);
      oval(c,0,-77,92,109,'#94ffff1f','#d3fff9',2.6);
    }
    c.drawImage(pictures.cutter,-79,-169,158,180);
    c.restore();
  }
  function paint(c){
    c.save();
    const horizon=round(skyHeight*.523);
    const skyC=cache.getContext('2d');
    sky(skyC,anim,false);
    c.drawImage(cache,0,0);
    refract(c,pictures['sea'+zone],0,horizon,W,H-horizon,clock*3,.94);
    c.drawImage(cache,0,0,W,round(horizon+H*.036),0,0,W,round(horizon+H*.036));
    for(const f of foam) {
      const distance=mod(f.z-progress*1.46,4.4)-.31;
      const pt=project(f.x,distance);
      const x2=lerp(pt.x,W*.5,.048);
      const y2=lerp(pt.y,horizon,.048);
      curve(c,[pt.x,pt.y,x2,y2],boost?'#fffdb979':'#e6ffff73',max(.71,f.r*pt.k*2.8));
    }
    if(impact>0&&!p.motion)c.translate(4*sin(impact*49),4*cos(impact*37));
    for(let i=course.length-1;i>=0;i--){
      const gate=course[i],d=gate.d-progress;
      if(d<-.37||d>6.34)continue;
      drawGate(c,gate,d);
      for(const rock of gate.rocks)drawCrag(c,project(rock,d));
    }
    boat(c);
    while(stars.length&&clock-stars[0].time>1.18)stars.shift();
    for(const s of stars){
      const age=clock-s.time,pt=project(s.x,0);
      c.save();c.textAlign='center';c.globalAlpha=clamp(1-age*.84);
      c.fillStyle='#fff4a9';c.shadowColor='#5d3538';c.shadowBlur=4;
      c.font=`800 ${min(W*.052,H*.052)}px Harbor`;
      c.fillText('+'+s.count,pt.x,H*(.52-.11*age));
      if(s.clean) {
        c.font=`bold ${max(12*pixels,min(W,H)*.025)}px Harbor`;
        c.fillText('正中风门',pt.x,H*(.552-.11*age));
      }
      c.restore();
    }
    if(impact) {
      c.fillStyle=radial(c,W*.5,H*.5,W*.67,'#ff3b2b00','#ff382baa');
      c.globalAlpha=impact*.83;c.fillRect(0,0,W,H);
    }
    c.restore();
  }
  function move(at){
    if(at)aim=clamp((at[0]-.5)/widthScale,-1,1);
  }
  return {resize,tick,paint,press:move,move};
}
