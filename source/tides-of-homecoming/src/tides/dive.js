function deepWater(W,H) {
  const backdrop=surface(W,H),b=backdrop.getContext('2d');
  b.drawImage(pictures.abyss,0,0,W,H);
  const rnd=seedRandom(52);
  const bubbles=arrayOf(97,i=>({x:rnd(),y:rnd(),offset:rnd()*TAU,v:.019+rnd()*.042,r:rnd()**3*4+1}));
  return function reef(c,t,scroll=.5,deep=0) {
    c.save();
    c.drawImage(backdrop,0,0);
    const base=min(W,H);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<7;i++) {
      const x=(.22+i*.105+.038*sin(i+t*.33))*W;
      const q=x+(.24*sin(i*2+t*.29))*H;
      const w=H*(.12+.036*cos(i+t*.55));
      const g=linear(c,x,0,q,H*.81,'#9bfff02a','#3ad3f616','#16abee00');
      stroke(c,`M${x} 0 L${x+w*.47} 0 L${q+w} ${H} L${q-w} ${H}Z`,null,0,g);
    }
    c.globalCompositeOperation='source-over';
    const archW=max(W*.94,H*.95),archH=min(archW*.427,H*.5);
    const q=scroll-.5;
    c.save();c.globalAlpha=.67;
    c.drawImage(pictures.arch,(W-archW)*.5-q*W*.36,H*.872-archH,archW,archH);
    c.restore();
    const w=max(H*1.2,W*1.23);
    const h=min(w*.384,H*.61);
    const left=(W-w)*(.5+q*.82);
    c.drawImage(pictures.reef,left,H-h*.992,w,h);
    if(deep>0){
      c.fillStyle='#09132f';c.globalAlpha=deep;c.fillRect(0,0,W,H);c.globalAlpha=1;
    }
    for(const p of bubbles){
      const v=mod(p.y-t*p.v,1.17)-.08;
      const x=W*mod(p.x+sin(p.offset+v*9)*.016-q*.13,1);
      const r=p.r*base*.00161;
      const y=v*H;
      oval(c,x,y,r,r*1.06,'#8affff11','#c9fdff69',max(.55,r*.118));
      oval(c,x-r*.26,y-r*.47,r*.41,r*.22,'#fffce4d1');
    }
    c.restore();
  };
}
function paintChest(c,x,y,size,t,open) {
  c.save();c.translate(x,y);c.scale(size/110,size/110);
  const gold='#ffcf63',wood='#3a1d3f';
  if(!open)glow(c,0,-11,117,'#ffc446',.67);
  oval(c,0,32,61,9,'#060c39ac');
  stroke(c,'M-47 -6 H47 V33 H-47Z',wood,5,'#a64227');
  stroke(c,'M-46 2 H46 M-46 26 H46 M-33 0 V30 M33 0 V30',gold,5);
  if(open)c.translate(0,-19);
  stroke(c,'M-48 -1 V-15 Q-47 -36 -26 -36 H26 Q48 -36 48 -14 V-1Z',wood,5,linear(c,0,-33,0,-2,'#f2a539','#a6351d'));
  stroke(c,'M-46 -3 H46 M-31 -32 L-33 -3 M31 -32 L33 -3',gold,5);
  if(!open) {
    oval(c,0,0,13,14,'#fff582',wood,3);
    stroke(c,'M0 3 V-3',wood,5);
    sparkle(c,32,-32,13+6*sin(t*3),'#fffdca');
  }
  c.restore();
}

function diveCapacity() {return 33+p.gear[3]*6+(hasCharm(2)?14:0);}
function paintKey(c,x,y,r,index) {
  const color=index===1?'#9dfcf1':'#ffb6f2';
  c.save();
  c.translate(x,y);c.scale(r/36,r/36);
  glow(c,0,0,79,color,.7);
  oval(c,0,0,35,35,'#041939af',color,2.8);
  c.rotate(.64);
  stroke(c,'M0 -3 V26 M0 14 H-9 M0 22 H-8',color,6);
  if(index===1)oval(c,0,-13,10,10,null,color,5.8);
  else stroke(c,'M0 -24 L11 -13 L0 -2 L-11 -13Z',color,5.4);
  c.restore();
}
function diveIntro(){
  const name=caches[diveSite]?.name;
  if(!name)return;
  const mark=mailBox(diveSite),found=runes(p.sea.finds,diveSite);
  panel(name, '<img class="review" src="'+cardImage('dive')+'" alt="">'+
    (songAid(diveSite)?desc('<b>鲸蛟回声</b>　现在下潜，全程声呐冷却减至 4 秒。'):'')+
    desc(soundBeds[diveSite][3]+'　氧气 '+diveCapacity()+' 秒。箱子越多，速度越慢、耗氧越快。捞到任一箱，浮出海面就能返航。')+
    desc('按住水面引导潜艇，或用方向键。声呐（空格）能镇住急流、震晕水母，照出珍珠和暗礁。')+
    desc('<b>金环信箱 · 第 '+(mark+1)+' 箱</b>　'+(mark?(mark===1?'先取青玉钥匙。':'先取紫晶钥匙。'):'在右下方，无需钥匙。')+'可以跳过沿途的箱子。')+
    desc(found?'已收到湿信 · 最多带回 '+p.sea.hauls[diveSite]+' 箱。三箱无伤额外奖励 75 金。':'带回金环信箱才有海图、信笺和造景「'+reefGifts[diveSite]+'」。其他箱里有古物和船图。')+
    actions(command('close',0,'返回'),command('start',1,'下潜','confirm')),'narrow');
}
function makeDive() {
  const site=leg?runStop()-14:diveSite;
  const seal=mailBox(site),revealed=runes(p.sea.finds,site);
  const cooldown=songAid(site)?4:6;
  const backdrop=localReef(site);
  const rng=seedRandom(4716+(leg?p.run.seed:p.dives)*338+site*371);
  const span=3520,capacity=diveCapacity();
  const need=leg&&!hasCharm(7)?2:1;
  const hiddenReefs=arrayOf(6,i=>({x:713+441*i,y:366+186*rng(),visible:0}));
  const sub={x:245,y:201,dx:0,dy:0,dir:1};
  let oxygen=capacity,invuln=0,clock=0,background;
  let sx,sy,size,cam=0,desired=null,unloaded=false;
  const pieces=[],trail=[];
  const targets=[.142,.487,.866].map((u,i)=>{
    const x=span*u+(rng()-.5)*174+(i===0?0:sin(site*3.6+i)*82);
    const key=i?{x:x-402-rng()*180,y:(i===1?348:241)+rng()*126,taken:false}:null;
    return {x,y:741+rng()*68,open:false,key,i};
  });
  const pearls=arrayOf(46,()=>({x:rng()*span,y:245+rng()*539,taken:false,hidden:rng()<.52}));
  const air=arrayOf(3,i=>({x:663+i*1110+rng()*238,y:250+rng()*282,used:false}));
  const jellies=arrayOf(14,i=>({x:343+i*224,home:351+rng()*311,phase:rng()*TAU,stun:0}));
  const pulse={x:0,y:0,last:-7};
  const radius=462+upgrade(3)*47;
  let current=[0,0];
  let loot=0,warning=false,remind=0,hits=0;
  const visibleWidth=()=>W/sx;
  const smoothView=()=>{cam=clamp(sub.x-visibleWidth()*.43,0,span-visibleWidth());};
  function resize() {
    sy=H/1000;sx=max(W/span,min(W/924,H/855));size=min(sx,sy);
    background=deepWater(W,H);
    smoothView();
  }
  panelBar(`${icon('bubble')}<span id="o2"></span> ${icon('pack')}<b id="boxes">0/3</b> ${icon('coin')}<span id="loot">0</span>`);
  $('special').innerHTML=`<div class="diveNav">
    <div class="rail"><i id="airBar"></i></div>
    <div class="sonar">${targets.map((item,i)=>`<i id="mark${i}" class="${i===seal?'sealed':''}" style="left:${item.x/span*100}%"></i>`+
      (item.key?`<i class="mapKey" id="key${i}" style="left:${item.key.x/span*100}%"></i>`:'')).join('')}<b id="subMarker"></b></div>
    <div id="diveHint">按住水面移动 · 寻找海床宝箱</div></div>
    <div class="depthRead"><b id="diveDepth"></b><span id="undertow"></span></div>
    <div class="pingWrap">${command('ping',0,icon('target')+'<span id="pingLabel">声呐</span>','glass pulseBtn')}</div>`;
  function distance(o) {return Math.hypot((o.x-sub.x)*min(1.31,sx/size),(o.y-sub.y)*min(1.31,sy/size));}
  const scanned=o=>Math.hypot(o.x-sub.x,o.y-sub.y)<radius;
  function ping() {
    if(unloaded||clock-pulse.last<cooldown)return;
    pulse.x=sub.x;pulse.y=sub.y;pulse.last=clock;
    for(const j of jellies){
      if(Math.hypot(j.x-sub.x,(j.y??j.home)-sub.y)<radius)j.stun=clock+3.2;
    }
    let scans=0;
    for(const reef of hiddenReefs){
      if(scanned(reef))reef.visible=clock+8;
    }
    for(const pearl of pearls) {
      if(pearl.taken||!pearl.hidden||!scanned(pearl))continue;
      pearl.hidden=false;scans++;
    }
    audio.play('sonar');
    notice('声呐 · 洋流暂缓　发现 '+scans+' 颗珍珠',1.16);
  }
  function finish(returned) {
    if(unloaded)return;
    unloaded=true;
    p.dives++;
    const pristine=pieces.length===3&&!hits;
    const reward=returned ? loot+pieces.length*30+(pristine?75:0):floor(loot*.5);
    p.coins+=reward;
    if(returned) {
      p.salvage+=pieces.length;
      for(const id of pieces)p.relics[id]++;
    }
    const sealed=targets[seal].open;
    const salvage=returned?earnSalvage(site,pieces.length,sealed):'';
    if(leg) {
      endLeg(returned&&pieces.length>=need,pieces.length/3,returned?'带回 '+pieces.length+' 件遗物'+(sealed?' · 金环信箱':''):'氧气耗尽');
      return;
    }
    save();audio.play(returned?'rare':'lost',262);
    finishActivity('dive',returned?'顺利返航':'氧气耗尽',returned?`打捞 ${pieces.length} 件遗物`:'救援船已抵达',
      returned?(pristine?'三箱无伤 · 额外奖励 75 枚金币':'收集的遗物已收入航行手记'):'本次只带回一半散落金币，遗物留在海床。',reward,
      returned?pieces.map(id=>relics[id][0]).join(' · ')+'<br>'+salvage:'');
  }
  function tick(dt) {
    if(unloaded)return;
    clock+=dt;
    invuln=max(0,invuln-dt);
    let vx=horizontal(),vy=vertical();
    if(vx||vy)desired=null;
    if(desired) {
      vx=clamp((desired[0]*W/sx+cam-sub.x)/87,-1,1);
      vy=clamp((desired[1]*1000-sub.y)/79,-1,1);
    }
    const magnitude=max(1,Math.hypot(vx,vy));
    const attenuation=1-.84*(1-smooth(clamp((clock-pulse.last-1.55)/.71)))*(1-smooth(clamp(Math.hypot(sub.x-pulse.x,sub.y-pulse.y)/radius)));
    current=deepFlow(site,sub.x,sub.y,clock,highTide()).map(v=>v*attenuation);
    const drag=1+(.14-upgrade(4)*.013)*pieces.length;
    sub.dx=lerp(sub.dx,vx*266/magnitude/drag+current[0],1-Math.exp(-7*dt));
    sub.dy=lerp(sub.dy,vy*268/magnitude/drag+current[1],1-Math.exp(-7*dt));
    if(abs(sub.dx)>21)sub.dir=Math.sign(sub.dx);
    sub.x=clamp(sub.x+sub.dx*dt,77,span-77);
    sub.y=clamp(sub.y+sub.dy*dt,89,857);
    smoothView();
    const surfaced=sub.y<146;
    if(surfaced&&pieces.length>=need){finish(true);return;}
    oxygen=clamp(oxygen+dt*(surfaced?6:-1-.19*pieces.length),0,capacity);
    for(const box of targets) {
      if(box.key&&!box.key.taken) {
        if(distance(box.key)<94) {
          box.key.taken=true;
          audio.play('buy');notice('取得'+(box.i===1?'青玉':'紫晶')+'钥匙 · 沿光线下潜',1.62);
        }else if(distance(box)<128&&clock>remind) {
          remind=clock+3;notice('宝箱锁住了 · 沿光线向左上找钥匙',2.16);
        }
        continue;
      }
      if(box.open||distance(box)>110)continue;
      box.open=true;
      const ids=arrayOf(6,k=>k).filter(i=>!pieces.includes(i));
      const unearned=ids.filter(i=>!p.relics[i]);
      const options=unearned.length?unearned:ids;
      const id=options[floor(rng()*options.length)];
      pieces.push(id);
      audio.play('rare',294);notice((box.i===seal?'金环信箱 · ':'打捞到 ')+relics[id][0],1.89);
    }
    for(const reef of hiddenReefs)if(distance(reef)<90&&!invuln){
      invuln=1.76;hits++;oxygen=max(0,oxygen-4);reef.visible=clock+6;
      audio.play('danger');notice('擦过暗礁 · 氧气 −4 秒',1.2);
    }
    for(const token of pearls)if(!token.taken&&!token.hidden&&distance(token)<78) {
      token.taken=true;loot+=5;audio.play('pearl',430+loot*5);
    }
    for(const orb of air)if(!orb.used&&distance(orb)<84&&oxygen<capacity-1){
      orb.used=true;
      const extra=min(6,capacity-oxygen);
      oxygen+=extra;audio.play('pop');
      notice('补充氧气 · +'+extra.toFixed(1)+' 秒',1);
    }
    for(const item of jellies) {
      if(clock<item.stun)continue;
      item.y=item.home+sin(item.phase+clock*.83)*151;
      if(distance(item)<76&&!invuln) {
        invuln=1.85;hits++;oxygen=max(0,oxygen-5);
        audio.play('danger');notice('触碰水母 · 氧气 −5 秒',1.12);
      }
    }
    if(oxygen<=0){finish(false);return;}
    if(!warning&&oxygen<10){
      audio.play('danger');notice('氧气不足，尽快上浮！',1.34);warning=true;
    }
    if(oxygen>12)warning=false;
    if(!trail.length||clock-trail.at(-1).time>.043)trail.push({
      x:sub.x-sub.dir*69*size/sx,y:sub.y,time:clock,r:rng()*4+2
    });
    while(trail.length&&clock-trail[0].time>1.32)trail.shift();
    $('boxes').textContent=pieces.length+'/3';
    $('loot').textContent=loot;
    $('o2').textContent=Math.ceil(oxygen)+' s';
    $('airBar').style.width=100*oxygen/capacity+'%';
    $('airBar').classList.toggle('low',warning);
    $('subMarker').style.left=100*sub.x/span+'%';
    for(const obj of targets){
      $('mark'+obj.i).classList.toggle('off',obj.open);
      if(obj.key)$('key'+obj.i).hidden=obj.key.taken;
    }
    const remaining=Math.ceil(cooldown-clock+pulse.last);
    $('pingLabel').textContent=remaining>0?remaining+' s':cooldown===4?'回声':'声呐';
    $('pingLabel').parentElement.disabled=remaining>0;
    $('diveDepth').textContent=subDepth(sub.y)+' m';
    $('undertow').textContent=showCurrent(...current);
    const goal=!leg&&!revealed&&!targets[seal].open?targets[seal]:targets.find(box=>!box.open);
    if(!goal){$('diveHint').textContent='满载 · 向上浮出水面返航';return;}
    const locked=goal?.key&&!goal.key.taken;
    const point=locked?goal.key:goal;
    const direction=abs(point.x-sub.x)>117?(point.x>sub.x?'→ ':'← '):(point.y>sub.y?'↓ ':'↑ ');
    const label=locked?(goal.i===1?'青玉钥匙':'紫晶钥匙'):goal.i===seal?'金环信箱':'宝箱';
    const carried=targets[seal].open;
    const help=leg&&pieces.length<need?'远征需 '+need+' 件':carried||revealed?'载重 '+pieces.length+(pieces.length?' · 可上浮':' · 声呐探路'):'信箱在第 '+(seal+1)+' 处';
    $('diveHint').textContent=direction+label+' '+subDepth(point.y)+' m · '+(clock<2.2?'按住水面移动':help);
  }
  function paint(c) {
    const screen=x=>(x-cam)*sx;
    background(c,anim,(cam+visibleWidth()*.5)/span,.13+sub.y/3000);
    backdrop(c,anim,cam,sx,sy,targets[seal].x,current);
    c.save();
    c.globalAlpha=.64;
    for(let i=0;i<11;i++) {
      const x=mod(clock*61*(i%2?1:-1)+i*311,span);
      swim(c,(i+site*3)%24,screen(x),H*(.29+.22*sin(i*3+1.44)+.042*cos(i+clock*.67)),size*(67+16*(i%3)),anim+i,i%2?1:-1);
    }
    c.restore();
    for(const item of targets) {
      const x=screen(item.x),y=item.y*sy;
      const key=item.key;
      const locked=key&&!key.taken;
      if(locked){
        const kx=screen(key.x),ky=key.y*sy;
        c.save();
        c.setLineDash([7*size,11*size]);c.lineDashOffset=anim*31*size;
        curve(c,[kx,ky,kx+(x-kx)*.8,ky+29*size,x,y],item.i===1?'#acfff7bc':'#ffb5f5cf',max(1.4,3.5*size));
        c.restore();
        paintKey(c,kx,ky+sin(anim*2)*size*5,max(13*pixels,size*40),item.i);
      }
      if(item.i===seal&&!item.open)sealedChest(c,x,y,size,anim);
      paintChest(c,x,y,size*112,anim,item.open);
      if(item.open)continue;
      if(locked) {
        paintKey(c,x,y-4*size,max(9*pixels,size*24),item.i);
        continue;
      }
      c.save();c.translate(x,y-(64+8*sin(anim*3))*size);
      c.scale(size,size);stroke(c,'M-13 -9 L0 1 L13 -9','#ffe695',6);
      c.restore();
    }
    for(const reef of hiddenReefs){
      const x=screen(reef.x),y=sy*reef.y;
      const exposed=reef.visible>clock||distance(reef)<230;
      c.save();c.translate(x,y);c.scale(size,size);
      c.globalAlpha=exposed?.93:.26;
      stroke(c,'M-63 12 L-45 -22 L-21 -13 L-8 -50 L18 -18 L36 -26 L62 18 L21 35 L-40 33Z',exposed?'#ffa5ad':'#7dede5',3,'#231743');
      stroke(c,'M-47 12 L-8 -50 L-2 20 L33 -26 L22 12 L53 22 L0 32Z',null,0,'#55316f');
      c.restore();
    }
    for(const o of pearls)if(!o.taken&&!o.hidden){
      const x=screen(o.x),y=o.y*sy,r=size*13;
      if(x<-r||x>W+r)continue;
      glow(c,x,y,r*2.84,'#ffc526',.66);
      oval(c,x,y,r*.82,r,'#f8ac34','#fff1a6',size*2.3);
      sparkle(c,x,y,10*size,'#fff9b2');
    }
    for(const o of air)if(!o.used){
      const x=screen(o.x),y=o.y*sy+sin(anim*2+o.x)*4,r=26*size;
      glow(c,x,y,2*r,'#38eeff',.76);
      oval(c,x,y,r,r,'#39c2dd66','#b1ffff',2.5*size);
      curve(c,[x,y-.46*r,x,y+.46*r],'#fff',5*size);
      curve(c,[x-r*.46,y,x+r*.46,y],'#fff',5*size);
    }
    const waveAge=clock-pulse.last;
    if(waveAge<1.24) {
      c.save();
      for(let i=0;i<3;i++){
        const k=clamp((waveAge-i*.129)*1.24);
        const radius=(1-(1-k)**2)*(462+upgrade(3)*47);
        c.globalAlpha=(1-k)*.82;
        oval(c,screen(pulse.x),pulse.y*sy,radius*sx,radius*sy,'#67f6fa17','#beffff',max(1,size*5));
      }
      c.restore();
    }
    for(const j of jellies){
      const x=screen(j.x),y=(j.y??j.home)*sy;
      if(x< -112||x>W+112)continue;
      const stunned=j.stun>clock;
      glow(c,x,y,76*size,stunned?'#3afbff':'#ff276c',.91);
      c.save();c.translate(x,y);
      c.scale(size,size);
      if(stunned) {
        oval(c,0,-4,54,54,'#70fcffc4','#c9ffff',2.8);
        sparkle(c,32,-48,18,'#fffde1',anim);
        c.globalAlpha=.42;
      }
      for(let i=-2;i<=2;i++) {
        const x0=11*i;
        curve(c,[x0,-8,x0+26*cos(anim*4+i),22,x0-17*sin(anim*3),44],'#ff9fe5',4);
      }
      stroke(c,'M-40 0 C-37 -64 37 -64 40 0 Q30 14 18 3 Q0 18 -18 3 Q-30 14 -40 0Z','#ff9fc6',2.25,linear(c,0,-45,0,6,'#ffb1ec','#ed3e97','#982369'));
      oval(c,-11,-18,3,4,'#241236');oval(c,11,-18,3,4,'#241236');
      curve(c,[-5,-8,0,-14,5,-8],'#521647',2);
      c.restore();
    }
    for(const v of trail){
      const age=clock-v.time;
      oval(c,screen(v.x)+sin(age*6)*5,(v.y-age*104)*sy,v.r*size,v.r*size,null,'#c5fff99f',1.5*size);
    }
    c.save();
    c.translate(screen(sub.x),sub.y*sy+sin(clock*2)*3);
    c.scale(sub.dir*size,size);
    c.rotate(.24*sub.dy/290);
    if(invuln)c.globalAlpha=.53+.43*sin(clock*32);
    c.globalCompositeOperation='lighter';
    const beam=linear(c,65,0,345,0,'#ffec89aa','#ffea8936','#ddefce00');
    stroke(c,'M66 14 L345 -74 L345 136 L66 21Z',null,0,beam);
    c.globalCompositeOperation='source-over';
    c.drawImage(pictures.sub,-82,-54,164,108);
    c.restore();
    if(pieces.length>=need) {
      c.fillStyle=linear(c,0,0,0,H*.146,'#bfffffa5','#bfffff00');
      c.fillRect(0,0,W,H*.146);
      c.fillStyle='#f3fff3';c.textAlign='center';c.font=`bold ${max(12*pixels,min(H*.032,W*.04))}px Harbor`;
      c.fillText(!leg&&!revealed&&!targets[seal].open?'↑  可返航 · 尚未取信':'↑   上浮返航',W*.5,H*.134);
    }
  }
  function move(pos) {desired=pos;}
  function press(pos){if(pos)move(pos);else ping();}
  function button(name){if(name==='ping')ping();}
  return {resize,tick,paint,move,press,button,release(){desired=null;}};
}
